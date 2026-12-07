import { NextResponse } from "next/server";
import { z } from "zod";
import { hasPinSession } from "@/lib/auth";
import { hashEditingPin, safeHttpUrl } from "@/lib/card-credentials";
import { db } from "@/lib/db";
import { jsonError } from "@/lib/http";

const profileSchema = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  tagline: z.string().trim().max(180).optional(),
  description: z.string().trim().max(1200).optional(),
  logoUrl: z.union([z.string().trim().max(2048), z.literal("")]).optional(),
  destinationUrl: z.union([z.string().trim().max(2048), z.literal("")]).optional(),
  keywords: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
  tone: z.string().trim().max(40).optional(),
  links: z.array(z.object({ label: z.string().trim().min(1).max(80), url: z.string().trim().max(2048), kind: z.string().trim().max(40) })).max(30).optional(),
  newPin: z.string().regex(/^\d{4}$/).optional(),
});

export async function GET(_request: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const asset = await db.asset.findUnique({ where: { publicCode: code }, include: { business: { include: { links: { orderBy: { sortOrder: "asc" } } } } } });
  if (!asset || asset.status !== "ACTIVE" || !asset.business) return jsonError("Card not found.", 404);
  if (!await hasPinSession(asset.id)) return jsonError("Enter the editing PIN.", 401);
  return NextResponse.json({ profile: { ...asset.business, destinationUrl: asset.destinationUrl } }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const asset = await db.asset.findUnique({ where: { publicCode: code }, select: { id: true, status: true, businessId: true } });
  if (!asset || asset.status !== "ACTIVE" || !asset.businessId) return jsonError("Card not found.", 404);
  if (!await hasPinSession(asset.id)) return jsonError("Your editing session expired. Enter your PIN again.", 401);
  let body: unknown;
  try { body = await request.json(); } catch { return jsonError("Enter valid profile details."); }
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Check your profile details and try again.", details: parsed.error.flatten() }, { status: 400 });

  const destinationUrl = parsed.data.destinationUrl ? safeHttpUrl(parsed.data.destinationUrl) : null;
  if (parsed.data.destinationUrl && !destinationUrl) return jsonError("The review link must use http:// or https://.");
  const links = (parsed.data.links ?? []).filter(link => link.label && link.url).map(link => {
    const url = safeHttpUrl(link.url);
    return url ? { label: link.label, url, kind: link.kind || "custom" } : null;
  });
  if (links.some(link => link === null)) return jsonError("Every profile link must be a valid http:// or https:// URL.");
  const cleanLinks = links.filter((link): link is Exclude<typeof link, null> => link !== null);
  const logoUrl = parsed.data.logoUrl ? safeHttpUrl(parsed.data.logoUrl) : null;
  if (parsed.data.logoUrl && !logoUrl) return jsonError("The logo must be an http:// or https:// image URL.");

  try {
    await db.$transaction(async tx => {
      await tx.business.update({
        where: { id: asset.businessId! },
        data: {
          name: parsed.data.name,
          category: parsed.data.category,
          tagline: parsed.data.tagline || null,
          description: parsed.data.description || null,
          logoUrl,
          keywords: parsed.data.keywords ?? [],
          tone: parsed.data.tone || "casual",
          links: { deleteMany: {}, create: cleanLinks.map((link, sortOrder) => ({ ...link, sortOrder })) },
        },
      });
      await tx.asset.update({ where: { id: asset.id }, data: { destinationUrl } });
      if (parsed.data.newPin) await tx.asset.update({ where: { id: asset.id }, data: { pinHash: await hashEditingPin(parsed.data.newPin), pinMustChange: false, pinFailedAttempts: 0, pinLockedUntil: null } });
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Business profile update failed", error);
    return jsonError("The profile could not be saved.", 500);
  }
}
