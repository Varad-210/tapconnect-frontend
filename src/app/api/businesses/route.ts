import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { jsonError } from "@/lib/http";

export async function GET() {
  const user = await requireUser();
  if (!user) return jsonError("Sign in to view businesses.", 401);
  try {
    const businesses = await db.business.findMany({
      where: user.role === "ADMIN" ? undefined : { assets: { some: { assignedToId: user.sub } } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
      take: 500,
    });
    return NextResponse.json({ businesses }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Business list failed", error);
    return jsonError("Businesses could not be loaded.", 503);
  }
}
