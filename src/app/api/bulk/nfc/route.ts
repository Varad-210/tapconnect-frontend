import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createActivationCode, createEditingPin, createPublicCode, hashActivationCode, hashEditingPin, safeHttpUrl } from "@/lib/card-credentials";
import { db } from "@/lib/db";
import { jsonError } from "@/lib/http";

const rowSchema = z.object({ businessName: z.string().trim().max(120).optional(), cardName: z.string().trim().max(120).optional(), destinationUrl: z.string().trim().max(2048).optional() });
type GenerationRow = z.infer<typeof rowSchema>;
const designSchema = z.object({ primary: z.string().max(20).optional(), secondary: z.string().max(20).optional(), text: z.string().max(20).optional(), brand: z.string().max(80).optional(), html: z.string().max(30_000).optional(), react: z.string().max(30_000).optional(), css: z.string().max(30_000).optional() }).optional();
const generationSchema = z.object({
  quantity: z.number().int().min(1).max(100),
  start: z.number().int().min(1).max(100_000),
  prefix: z.string().trim().min(1).max(24).regex(/^[a-z\d_-]+$/i),
  template: z.string().trim().min(1).max(100),
  templateId: z.string().optional(),
  businessId: z.string().optional(),
  assignedToId: z.string().optional(),
  rows: z.array(rowSchema).max(100).optional(),
  design: designSchema,
});

async function generationAllowed(user: { sub: string; role: "ADMIN" | "RESELLER" }) {
  if (user.role === "ADMIN") return true;
  const account = await db.user.findUnique({ where: { id: user.sub }, select: { active: true, bulkGenerationAllowed: true } });
  return Boolean(account?.active && account.bulkGenerationAllowed);
}

export async function GET() {
  const user = await requireUser();
  if (!user) return jsonError("Sign in to view card generation history.", 401);
  if (!await generationAllowed(user)) return jsonError("Bulk card generation is not enabled for this account.", 403);
  try {
    const batches = await db.generationBatch.findMany({
      where: user.role === "ADMIN" ? undefined : { createdById: user.sub },
      select: { id: true, quantity: true, prefix: true, template: true, createdAt: true, _count: { select: { items: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return NextResponse.json({ batches });
  } catch (error) {
    console.error("Card generation history failed", error);
    return jsonError("Generation history could not be loaded.", 503);
  }
}

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return jsonError("Sign in to generate cards.", 401);
  if (!await generationAllowed(user)) return jsonError("Ask an admin to enable bulk card generation for your account.", 403);

  let body: unknown;
  try { body = await request.json(); } catch { return jsonError("Enter valid card generation details."); }
  const parsed = generationSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Check the card quantity, serial range, and design.", details: parsed.error.flatten() }, { status: 400 });
  const input = parsed.data;
  if (input.start + input.quantity - 1 > 100_000) return jsonError("The serial range must fit within 1–100000.");
  if (input.rows && input.rows.length !== input.quantity) return jsonError("CSV row count does not match the quantity.");

  const rows: GenerationRow[] = input.rows ?? Array.from({ length: input.quantity }, () => ({}));
  for (const row of rows) {
    if (row.destinationUrl && !safeHttpUrl(row.destinationUrl)) return jsonError("Every destination URL must use http:// or https://.");
  }
  if (input.businessId) {
    const business = await db.business.findFirst({
      where: user.role === "ADMIN" ? { id: input.businessId } : { id: input.businessId, assets: { some: { assignedToId: user.sub } } },
      select: { id: true },
    });
    if (!business) return jsonError("That business is not available to this account.", 403);
  }

  let assignedToId: string | null = user.role === "RESELLER" ? user.sub : input.assignedToId || null;
  if (user.role !== "ADMIN" && input.assignedToId) return jsonError("Resellers cannot assign cards to another account.", 403);
  if (assignedToId) {
    const reseller = await db.user.findFirst({ where: { id: assignedToId, role: "RESELLER", active: true }, select: { id: true } });
    if (!reseller) return jsonError("Choose an active reseller.");
  }

  let templateId = input.templateId;
  if (templateId) {
    const template = await db.designTemplate.findFirst({ where: { id: templateId, ...(user.role === "ADMIN" ? {} : { published: true }) }, select: { id: true, name: true } });
    if (!template) return jsonError("The selected design is unavailable.", 404);
  }

  const credentials = rows.map((row, index) => ({
    serial: `${input.prefix}-${String(input.start + index).padStart(4, "0")}`,
    publicCode: createPublicCode(),
    activationCode: createActivationCode(),
    pin: createEditingPin(),
    businessName: row.businessName?.trim() || undefined,
    cardName: row.cardName?.trim() || undefined,
    destinationUrl: row.destinationUrl ? safeHttpUrl(row.destinationUrl) : null,
  }));
  const usedPins = new Set<string>();
  for (const item of credentials) {
    while (usedPins.has(item.pin)) item.pin = createEditingPin();
    usedPins.add(item.pin);
  }
  const hashed = await Promise.all(credentials.map(async item => ({
    activationHash: hashActivationCode(item.activationCode),
    pinHash: await hashEditingPin(item.pin),
  })));
  const serials = credentials.map(item => item.serial);
  const collision = await db.asset.findFirst({ where: { serialNumber: { in: serials } }, select: { serialNumber: true } });
  if (collision) return jsonError(`Serial ${collision.serialNumber} is already in use. Choose a different starting number.`, 409);

  try {
    const batch = await db.$transaction(async tx => {
      const createdBatch = await tx.generationBatch.create({
        data: {
          createdById: user.sub,
          quantity: input.quantity,
          prefix: input.prefix,
          template: input.template,
          design: input.design ? input.design as Prisma.InputJsonValue : Prisma.JsonNull,
        },
      });
      const businessCache = new Map<string, string>();
      for (let index = 0; index < credentials.length; index += 1) {
        const item = credentials[index];
        let businessId = input.businessId ?? null;
        if (!businessId && item.businessName) {
          const normalized = item.businessName.toLocaleLowerCase();
          businessId = businessCache.get(normalized) ?? null;
          if (!businessId) {
            const existing = await tx.business.findFirst({ where: { name: { equals: item.businessName, mode: "insensitive" } }, select: { id: true } });
            const business = existing ?? await tx.business.create({ data: { name: item.businessName } });
            businessId = business.id;
            businessCache.set(normalized, businessId);
          }
        }
        const asset = await tx.asset.create({
          data: {
            publicCode: item.publicCode,
            type: "NFC",
            status: "PENDING",
            serialNumber: item.serial,
            cardName: item.cardName || null,
            destinationUrl: item.destinationUrl,
            activationHash: hashed[index].activationHash,
            pinHash: hashed[index].pinHash,
            pinMustChange: true,
            assignedToId,
            businessId,
          },
        });
        await tx.generationBatchItem.create({ data: { batchId: createdBatch.id, assetId: asset.id, serial: item.serial } });
        await tx.inventoryMovement.create({ data: { assetId: asset.id, actorId: user.sub, action: "GENERATED", details: { batchId: createdBatch.id, type: "NFC" } } });
      }
      await tx.auditLog.create({ data: { actorId: user.sub, action: "NFC_BATCH_GENERATED", targetType: "GenerationBatch", targetId: createdBatch.id, details: { quantity: input.quantity, prefix: input.prefix } } });
      return createdBatch;
    }, { maxWait: 10_000, timeout: 30_000 });

    return NextResponse.json({ batch: { id: batch.id, quantity: batch.quantity }, credentials }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return jsonError("A serial number or public code already exists. Choose a new serial range and retry.", 409);
    console.error("NFC batch generation failed", error);
    return jsonError("Cards could not be generated. No credentials were saved.", 500);
  }
}
