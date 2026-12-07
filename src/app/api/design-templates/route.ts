import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { jsonError } from "@/lib/http";

const templateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  category: z.string().trim().min(2).max(40),
  description: z.string().trim().max(500).optional(),
  preview: z.object({ primary: z.string().regex(/^#[\da-f]{6}$/i), secondary: z.string().regex(/^#[\da-f]{6}$/i), text: z.string().regex(/^#[\da-f]{6}$/i), brand: z.string().trim().max(60) }),
  html: z.string().max(30_000).optional(),
  react: z.string().max(30_000).optional(),
  css: z.string().max(30_000).optional(),
  published: z.boolean().default(false),
});

export async function GET() {
  const user = await requireUser();
  if (!user) return jsonError("Sign in to view card designs.", 401);
  try {
    const templates = await db.designTemplate.findMany({
      where: user.role === "ADMIN" ? undefined : { published: true },
      orderBy: [{ category: "asc" }, { name: "asc" }],
    });
    return NextResponse.json({ templates });
  } catch (error) {
    console.error("Card template list failed", error);
    return jsonError("Card designs could not be loaded.", 503);
  }
}

export async function POST(request: Request) {
  const user = await requireUser(["ADMIN"]);
  if (!user) return jsonError("Administrator access is required.", 401);
  let body: unknown;
  try { body = await request.json(); } catch { return jsonError("A valid card design is required."); }
  const parsed = templateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Check the card design and try again.", details: parsed.error.flatten() }, { status: 400 });
  try {
    const data = parsed.data;
    const source = { preview: data.preview, html: data.html ?? null, react: data.react ?? null, css: data.css ?? null } as Prisma.InputJsonValue;
    const template = await db.designTemplate.create({
      data: {
        name: data.name,
        category: data.category.toUpperCase(),
        description: data.description || null,
        preview: data.preview,
        html: data.html || null,
        react: data.react || null,
        css: data.css || null,
        published: data.published,
        versions: { create: { version: 1, source } },
      },
    });
    return NextResponse.json({ template }, { status: 201 });
  } catch (error) {
    console.error("Card template create failed", error);
    return jsonError("The card design could not be saved.", 500);
  }
}
