import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createActivationCode, createPublicCode, hashActivationCode } from "@/lib/card-credentials";
import { db } from "@/lib/db";
import { jsonError } from "@/lib/http";

const createSchema = z.object({ type: z.enum(["QR", "NFC"]), serialNumber: z.string().trim().min(1).max(100).optional(), assignedToId: z.string().optional() });

export async function GET() {
  const user = await requireUser();
  if (!user) return jsonError("Sign in to view inventory.", 401);
  try {
    const assets = await db.asset.findMany({
      where: user.role === "ADMIN" ? undefined : { assignedToId: user.sub },
      include: { business: { select: { name: true } }, assignedTo: { select: { name: true } }, _count: { select: { scans: true } } },
      orderBy: { createdAt: "desc" },
      take: 1000,
    });
    return NextResponse.json({ assets });
  } catch (error) {
    console.error("Asset inventory read failed", error);
    return jsonError("Inventory could not be loaded.", 503);
  }
}

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return jsonError("Sign in to create a card.", 401);
  let body: unknown;
  try { body = await request.json(); } catch { return jsonError("Choose a card type."); }
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return jsonError("Choose a valid card type and serial number.");
  if (user.role !== "ADMIN" && parsed.data.assignedToId) return jsonError("Resellers cannot assign cards to another account.", 403);
  const assignedToId = user.role === "ADMIN" ? parsed.data.assignedToId || null : user.sub;
  if (assignedToId) {
    const assignee = await db.user.findFirst({ where: { id: assignedToId, role: "RESELLER", active: true }, select: { id: true } });
    if (!assignee) return jsonError("Choose an active reseller.");
  }
  const activationCode = createActivationCode();
  try {
    const asset = await db.asset.create({
      data: { publicCode: createPublicCode(), type: parsed.data.type, serialNumber: parsed.data.serialNumber || null, activationHash: hashActivationCode(activationCode), assignedToId },
      select: { id: true, publicCode: true, type: true, status: true, serialNumber: true },
    });
    await db.auditLog.create({ data: { actorId: user.sub, action: "ASSET_CREATED", targetType: "Asset", targetId: asset.id, details: { type: asset.type } } });
    return NextResponse.json({ asset, activationCode }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return jsonError("That serial number is already in use.", 409);
    console.error("Asset create failed", error);
    return jsonError("The card could not be created.", 500);
  }
}
