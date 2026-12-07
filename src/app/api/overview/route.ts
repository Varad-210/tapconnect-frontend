import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { jsonError } from "@/lib/http";

export async function GET() {
  const user = await requireUser();
  if (!user) return jsonError("Sign in to view the dashboard.", 401);
  const assetScope = user.role === "ADMIN" ? {} : { assignedToId: user.sub };
  try {
    const [assets, businesses, scans, resellers] = await Promise.all([
      db.asset.groupBy({ by: ["type", "status"], where: assetScope, _count: { _all: true } }),
      db.business.count({ where: user.role === "ADMIN" ? undefined : { assets: { some: { assignedToId: user.sub } } } }),
      db.scanEvent.count({ where: user.role === "ADMIN" ? undefined : { asset: { assignedToId: user.sub } } }),
      user.role === "ADMIN" ? db.user.count({ where: { role: "RESELLER" } }) : Promise.resolve(undefined),
    ]);
    return NextResponse.json({ role: user.role, assets, businesses, scans, ...(resellers === undefined ? {} : { resellers }) });
  } catch (error) {
    console.error("Dashboard overview failed", error);
    return jsonError("Dashboard totals could not be loaded.", 503);
  }
}
