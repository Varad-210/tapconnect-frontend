import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { jsonError } from "@/lib/http";

const resellerSchema = z.object({ name: z.string().trim().min(2).max(100), email: z.string().trim().email().max(254), password: z.string().min(12).max(200) });

export async function GET() {
  const user = await requireUser(["ADMIN"]);
  if (!user) return jsonError("Administrator access is required.", 401);
  try {
    const resellers = await db.user.findMany({
      where: { role: "RESELLER" },
      select: { id: true, name: true, email: true, active: true, bulkGenerationAllowed: true, _count: { select: { assets: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ resellers });
  } catch (error) {
    console.error("Reseller list failed", error);
    return jsonError("Resellers could not be loaded.", 503);
  }
}

export async function POST(request: Request) {
  const admin = await requireUser(["ADMIN"]);
  if (!admin) return jsonError("Administrator access is required.", 401);
  let body: unknown;
  try { body = await request.json(); } catch { return jsonError("Enter reseller details."); }
  const parsed = resellerSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Enter a name, valid email, and password with at least 12 characters.", details: parsed.error.flatten() }, { status: 400 });
  try {
    const reseller = await db.user.create({
      data: { name: parsed.data.name, email: parsed.data.email.toLowerCase(), passwordHash: await bcrypt.hash(parsed.data.password, 12), role: "RESELLER" },
      select: { id: true, name: true, email: true, role: true, active: true, bulkGenerationAllowed: true },
    });
    await db.auditLog.create({ data: { actorId: admin.sub, action: "RESELLER_CREATED", targetType: "User", targetId: reseller.id } });
    return NextResponse.json({ reseller }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return jsonError("An account with that email already exists.", 409);
    console.error("Reseller create failed", error);
    return jsonError("The reseller account could not be created.", 500);
  }
}
