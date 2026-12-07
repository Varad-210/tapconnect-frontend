import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { jsonError } from "@/lib/http";

const variantSchema = z.object({
  name: z.string().trim().min(1).max(80),
  pricePaise: z.number().int().positive(),
  stock: z.number().int().min(0),
  active: z.boolean().default(true),
});

const productSchema = z.object({
  name: z.string().trim().min(3).max(120),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(140),
  category: z.string().trim().min(1).max(80),
  description: z.string().trim().min(10).max(5000),
  imageUrl: z.union([z.string().url(), z.literal("")]).nullable().optional(),
  published: z.boolean().default(false),
  variants: z.array(variantSchema).default([]),
});

export async function GET(request: Request) {
  const includeDrafts = new URL(request.url).searchParams.get("all") === "1";
  if (includeDrafts) {
    const user = await requireUser(["ADMIN"]);
    if (!user) return jsonError("Administrator access is required.", 401);
  }

  try {
    const products = await db.product.findMany({
      where: includeDrafts ? undefined : { published: true },
      include: {
        variants: {
          where: includeDrafts ? undefined : { active: true },
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ products }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Product catalog read failed", error);
    return jsonError("The product catalog is temporarily unavailable.", 503);
  }
}

export async function POST(request: Request) {
  const user = await requireUser(["ADMIN"]);
  if (!user) return jsonError("Administrator access is required.", 401);

  let parsed;
  try {
    parsed = productSchema.safeParse(await request.json());
  } catch {
    return jsonError("A valid JSON product is required.");
  }
  if (!parsed.success) return NextResponse.json({ error: "Check the product details and try again.", details: parsed.error.flatten() }, { status: 400 });

  try {
    const product = await db.product.create({
      data: {
        ...parsed.data,
        imageUrl: parsed.data.imageUrl || null,
        variants: { create: parsed.data.variants },
      },
      include: { variants: true },
    });
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return jsonError("That product URL is already in use.", 409);
    }
    console.error("Product create failed", error);
    return jsonError("The product could not be saved.", 500);
  }
}
