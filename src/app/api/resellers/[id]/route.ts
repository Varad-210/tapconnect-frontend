import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { jsonError } from "@/lib/http";

const updateSchema = z.object({ active: z.boolean().optional(), bulkGenerationAllowed: z.boolean().optional() }).refine(value => Object.keys(value).length > 0);

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const admin = await requireUser(["ADMIN"]);
  if (!admin) return jsonError("Administrator access is required.", 401);
  let body: unknown;
  try { body = await request.json(); } catch { return jsonError("Choose a valid account setting."); }
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return jsonError("Choose a valid account setting.");
  const { id } = await context.params;
  try {
    const result = await db.user.updateMany({ where: { id, role: "RESELLER" }, data: parsed.data });
    if (!result.count) return jsonError("Reseller not found.", 404);
    await db.auditLog.create({ data: { actorId: admin.sub, action: "RESELLER_UPDATED", targetType: "User", targetId: id, details: parsed.data } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Reseller update failed", error);
    return jsonError("The reseller could not be updated.", 500);
  }
}
