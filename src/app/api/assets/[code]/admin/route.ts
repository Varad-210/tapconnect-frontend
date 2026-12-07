import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createEditingPin, hashEditingPin } from "@/lib/card-credentials";
import { db } from "@/lib/db";
import { jsonError } from "@/lib/http";

const adminSchema = z.object({ resetPin: z.boolean().optional(), status: z.enum(["PENDING", "ACTIVE", "BLOCKED"]).optional() }).refine(value => Boolean(value.resetPin || value.status));

export async function PATCH(request: Request, context: { params: Promise<{ code: string }> }) {
  const admin = await requireUser(["ADMIN"]);
  if (!admin) return jsonError("Administrator access is required.", 401);
  const { code } = await context.params;
  let body: unknown;
  try { body = await request.json(); } catch { return jsonError("Choose a card action."); }
  const parsed = adminSchema.safeParse(body);
  if (!parsed.success) return jsonError("Choose a valid card action.");
  const asset = await db.asset.findUnique({ where: { publicCode: code }, select: { id: true, status: true, businessId: true } });
  if (!asset) return jsonError("Card not found.", 404);

  let resetPin: string | undefined;
  const data: { status?: "PENDING" | "ACTIVE" | "BLOCKED"; pinHash?: string; pinFailedAttempts?: number; pinLockedUntil?: Date | null } = {};
  if (parsed.data.status) data.status = parsed.data.status;
  if (parsed.data.resetPin) {
    if (asset.status !== "ACTIVE") return jsonError("Activate this card before resetting its PIN.", 409);
    resetPin = createEditingPin();
    data.pinHash = await hashEditingPin(resetPin);
    data.pinFailedAttempts = 0;
    data.pinLockedUntil = null;
  }
  try {
    await db.asset.update({ where: { id: asset.id }, data });
    await db.auditLog.create({ data: { actorId: admin.sub, action: parsed.data.resetPin ? "ASSET_PIN_RESET" : "ASSET_STATUS_UPDATED", targetType: "Asset", targetId: asset.id, details: parsed.data.status ? { status: parsed.data.status } : undefined } });
    return NextResponse.json({ ok: true, ...(resetPin ? { resetPin } : {}) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Admin asset action failed", error);
    return jsonError("The card could not be updated.", 500);
  }
}
