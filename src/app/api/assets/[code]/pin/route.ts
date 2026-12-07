import { NextResponse } from "next/server";
import { createPinSession, hasPinSession } from "@/lib/auth";
import { editingPinMatches } from "@/lib/card-credentials";
import { db } from "@/lib/db";
import { jsonError, rateLimited } from "@/lib/http";

export async function GET(_request: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const asset = await db.asset.findUnique({ where: { publicCode: code }, select: { id: true, status: true } });
  if (!asset || asset.status !== "ACTIVE") return jsonError("Card not found.", 404);
  if (!await hasPinSession(asset.id)) return jsonError("Enter the editing PIN.", 401);
  return NextResponse.json({ authenticated: true });
}

export async function POST(request: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(`pin:${code}:${address}`, 8, 15 * 60_000)) return jsonError("Too many PIN attempts. Try again later.", 429);
  let body: unknown;
  try { body = await request.json(); } catch { return jsonError("Enter your four-digit PIN."); }
  const pin = typeof body === "object" && body !== null && "pin" in body ? String(body.pin) : "";
  if (!/^\d{4}$/.test(pin)) return jsonError("Enter your four-digit PIN.");
  const asset = await db.asset.findUnique({ where: { publicCode: code } });
  if (!asset || asset.status !== "ACTIVE" || !asset.pinHash) return jsonError("Card not found.", 404);
  if (asset.pinLockedUntil && asset.pinLockedUntil > new Date()) return jsonError("PIN access is temporarily locked. Try again later.", 423);

  if (!await editingPinMatches(pin, asset.pinHash)) {
    const failed = asset.pinLockedUntil && asset.pinLockedUntil <= new Date() ? 1 : asset.pinFailedAttempts + 1;
    const lockedUntil = failed >= 5 ? new Date(Date.now() + 15 * 60_000) : null;
    await db.asset.update({ where: { id: asset.id }, data: { pinFailedAttempts: failed, pinLockedUntil: lockedUntil } });
    return jsonError(lockedUntil ? "Too many incorrect PINs. Access is locked for 15 minutes." : "That PIN is incorrect.", lockedUntil ? 423 : 401);
  }

  await db.asset.update({ where: { id: asset.id }, data: { pinFailedAttempts: 0, pinLockedUntil: null } });
  await createPinSession(asset.id);
  return NextResponse.json({ authenticated: true });
}
