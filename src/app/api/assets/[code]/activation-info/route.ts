import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { jsonError } from "@/lib/http";

export async function GET(_request: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const asset = await db.asset.findUnique({ where: { publicCode: code }, select: { status: true, pinHash: true, pinMustChange: true } });
  if (!asset || asset.status === "BLOCKED") return jsonError("Card not found.", 404);
  if (asset.status !== "PENDING") return jsonError("This card is already activated.", 409);
  return NextResponse.json({ requiresPinSetup: !asset.pinHash, requiresPinChange: asset.pinMustChange }, { headers: { "Cache-Control": "no-store" } });
}
