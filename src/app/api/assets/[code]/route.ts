import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { jsonError } from "@/lib/http";

export async function GET(request: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const asset = await db.asset.findUnique({
    where: { publicCode: code },
    include: { business: { include: { links: { orderBy: { sortOrder: "asc" } } } } },
  });
  if (!asset || asset.status === "BLOCKED") return jsonError("Card not found.", 404);
  if (asset.status !== "ACTIVE" || !asset.business) return NextResponse.json({ status: asset.status });

  const userAgent = request.headers.get("user-agent")?.slice(0, 500) || null;
  const source = new URL(request.url).searchParams.get("source")?.slice(0, 80) || null;
  void db.scanEvent.create({ data: { assetId: asset.id, source, userAgent } }).catch(error => console.error("Card scan record failed", error));
  return NextResponse.json({
    status: asset.status,
    profile: {
      name: asset.business.name,
      category: asset.business.category,
      tagline: asset.business.tagline,
      description: asset.business.description,
      logoUrl: asset.business.logoUrl,
      links: asset.business.links.map(({ label, url, kind }) => ({ label, url, kind })),
      destinationUrl: asset.destinationUrl,
      keywords: asset.business.keywords,
      tone: asset.business.tone,
    },
  }, { headers: { "Cache-Control": "no-store" } });
}
