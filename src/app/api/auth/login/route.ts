import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { createSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { jsonError, rateLimited } from "@/lib/http";

const loginSchema = z.object({ email: z.string().trim().email().max(254), password: z.string().min(1).max(200) });

export async function POST(request: Request) {
  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(`login:${address}`, 8, 15 * 60_000)) return jsonError("Too many sign-in attempts. Try again later.", 429);
  let body: unknown;
  try { body = await request.json(); } catch { return jsonError("Enter a valid email and password."); }
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return jsonError("Enter a valid email and password.");

  const user = await db.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  const valid = user?.active ? await bcrypt.compare(parsed.data.password, user.passwordHash) : false;
  if (!user || !valid) return jsonError("Email or password is incorrect.", 401);
  try {
    await createSession({ sub: user.id, role: user.role, email: user.email });
    return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    console.error("Session creation failed", error);
    return jsonError("Sign-in is temporarily unavailable.", 500);
  }
}
