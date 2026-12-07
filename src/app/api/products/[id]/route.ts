import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { jsonError } from "@/lib/http";

const updateSchema = z.object({
  name: z.string().trim().min(3).max(120),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(140),
  category: z.string().trim().min(1).max(80),
  description: z.string().trim().min(10).max(5000),
  imageUrl: z.union([z.string().url(), z.literal("")]).nullable().optional(),
  published: z.boolean(),
  variants: z.array(z.object({
    id: z.string().optional(),
    name: z.string().trim().min(1).max(80),
    pricePaise: z.number().int().positive(),
    stock: z.number().int().min(0),
    active: z.boolean().default(true),
  })),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, context: RouteContext) {
  const user = await requireUser(["ADMIN"]);
  if (!user) return jsonError("Administrator access is required.", 401);

  let input;
  try {
    input = updateSchema.safeParse(await request.json());
  } catch {
    return jsonError("A valid JSON product is required.");
  }
  if (!input.success) return NextResponse.json({ error: "Check the product details and try again.", details: input.error.flatten() }, { status: 400 });

  const { id } = await context.params;
  try {
    const existing = await db.product.findUnique({ where: { id }, include: { variants: true } });
    if (!existing) return jsonError("Product not found.", 404);

    const product = await db.$transaction(async tx => {
      const saved = await tx.product.update({
        where: { id },
        data: {
          name: input.data.name,
          slug: input.data.slug,
          category: input.data.category,
          description: input.data.description,
          imageUrl: input.data.imageUrl || null,
          published: input.data.published,
        },
      });
      const submittedIds = new Set(input.data.variants.flatMap(variant => variant.id ? [variant.id] : []));
      await tx.productVariant.updateMany({ where: { productId: id, id: { notIn: [...submittedIds] } }, data: { active: false } });

      for (const variant of input.data.variants) {
        const { id: variantId, ...data } = variant;
        if (variantId) {
          const ownedVariant = existing.variants.some(item => item.id === variantId);
          if (!ownedVariant) throw new Error("A pack option does not belong to this product.");
          await tx.productVariant.update({ where: { id: variantId }, data });
        } else {
          await tx.productVariant.create({ data: { ...data, productId: id } });
        }
      }

      return tx.product.findUniqueOrThrow({ where: { id: saved.id }, include: { variants: { orderBy: { createdAt: "asc" } } } });
    });
    return NextResponse.json({ product });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return jsonError("That product URL is already in use.", 409);
    }
    if (error instanceof Error && error.message === "A pack option does not belong to this product.") return jsonError(error.message, 400);
    console.error("Product update failed", error);
    return jsonError("The product could not be updated.", 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const user = await requireUser(["ADMIN"]);
  if (!user) return jsonError("Administrator access is required.", 401);

  const { id } = await context.params;
  try {
    const result = await db.product.updateMany({ where: { id }, data: { published: false } });
    if (!result.count) return jsonError("Product not found.", 404);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Product unpublish failed", error);
    return jsonError("The product could not be unpublished.", 500);
  }
}
