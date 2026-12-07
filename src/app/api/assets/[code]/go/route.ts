import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { safeHttpUrl } from "@/lib/card-credentials";

export async function GET(request: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const asset = await db.asset.findUnique({
    where: { publicCode: code },
    select: { id: true, status: true, destinationUrl: true },
  });
  const destination = safeHttpUrl(asset?.destinationUrl);
  if (!asset || asset.status !== "ACTIVE" || !destination) return jsonError("Review link not found.", 404);

  void db.scanEvent.create({ data: { assetId: asset.id, source: "review-redirect", userAgent: request.headers.get("user-agent")?.slice(0, 500) || null } })
    .catch(error => console.error("Review click record failed", error));
  return NextResponse.redirect(destination, {
    status: 302,
    headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}
