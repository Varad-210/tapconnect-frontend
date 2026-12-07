import { NextResponse } from "next/server";
import { z } from "zod";
import { activationCodeMatches, editingPinMatches, hashEditingPin, safeHttpUrl } from "@/lib/card-credentials";
import { db } from "@/lib/db";
import { jsonError, rateLimited } from "@/lib/http";

const activationSchema = z.object({
  activationCode: z.string().trim().min(10).max(200),
  currentPin: z.string().regex(/^\d{4}$/).optional(),
  pin: z.string().regex(/^\d{4}$/).optional(),
  businessName: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  tagline: z.string().trim().max(180).optional(),
  destinationUrl: z.string().trim().max(2048).optional(),
  keywords: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
});

export async function POST(request: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(`activate:${code}:${address}`, 8, 15 * 60_000)) return jsonError("Too many activation attempts. Try again later.", 429);
  let body: unknown;
  try { body = await request.json(); } catch { return jsonError("Enter valid activation details."); }
  const parsed = activationSchema.safeParse(body);
  if (!parsed.success) return jsonError("Check the activation code and profile details.");
  const destinationUrl = parsed.data.destinationUrl ? safeHttpUrl(parsed.data.destinationUrl) : null;
  if (parsed.data.destinationUrl && !destinationUrl) return jsonError("The review link must use http:// or https://.");
  const asset = await db.asset.findUnique({ where: { publicCode: code } });
  if (!asset || asset.status === "BLOCKED") return jsonError("Card not found.", 404);
  if (asset.status !== "PENDING" || !asset.activationHash) return jsonError("This card is already activated or unavailable.", 409);
  if (!activationCodeMatches(parsed.data.activationCode, asset.activationHash)) return jsonError("The activation code is incorrect.", 401);
  if ((!asset.pinHash || asset.pinMustChange) && !parsed.data.pin) return jsonError("Set a new four-digit editing PIN to continue.");
  if (asset.pinMustChange) {
    if (!parsed.data.currentPin || !asset.pinHash || !await editingPinMatches(parsed.data.currentPin, asset.pinHash)) return jsonError("The default PIN is incorrect.", 401);
  }

  try {
    const pinHash = asset.pinMustChange || !asset.pinHash ? await hashEditingPin(parsed.data.pin!) : asset.pinHash;
    await db.$transaction(async tx => {
      const profileData = {
        name: parsed.data.businessName,
        category: parsed.data.category,
        tagline: parsed.data.tagline || null,
        keywords: parsed.data.keywords ?? [],
      };
      const business = asset.businessId
        ? await tx.business.update({ where: { id: asset.businessId }, data: { ...profileData, links: { deleteMany: {}, ...(destinationUrl ? { create: [{ label: "Google Review", url: destinationUrl, kind: "review", sortOrder: 0 }] } : {}) } } })
        : await tx.business.create({ data: { ...profileData, assets: { connect: { id: asset.id } }, ...(destinationUrl ? { links: { create: [{ label: "Google Review", url: destinationUrl, kind: "review", sortOrder: 0 }] } } : {}) } });
      const activated = await tx.asset.updateMany({
        where: { id: asset.id, status: "PENDING", activationHash: asset.activationHash },
        data: { status: "ACTIVE", activatedAt: new Date(), activationHash: null, pinHash, pinMustChange: false, businessId: business.id, destinationUrl },
      });
      if (!activated.count) throw new Error("CARD_ALREADY_ACTIVATED");
      await tx.inventoryMovement.create({ data: { assetId: asset.id, actorId: asset.assignedToId, action: "ACTIVATED", details: { businessId: business.id } } });
    });
    return NextResponse.json({ ok: true, publicUrl: new URL(`/${encodeURIComponent(asset.publicCode)}`, new URL(request.url).origin).toString() });
  } catch (error) {
    if (error instanceof Error && error.message === "CARD_ALREADY_ACTIVATED") return jsonError("This card has already been activated.", 409);
    console.error("Card activation failed", error);
    return jsonError("The card could not be activated.", 500);
  }
}
