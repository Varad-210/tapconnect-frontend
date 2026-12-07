import QRCode from "qrcode";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { jsonError } from "@/lib/http";

export async function GET(request: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const asset = await db.asset.findUnique({ where: { publicCode: code }, select: { id: true, status: true, publicCode: true } });
  if (!asset || asset.status === "BLOCKED") return jsonError("Card not found.", 404);
  const origin = new URL(request.url).origin;
  const url = new URL(`/${encodeURIComponent(asset.publicCode)}`, origin).toString();
  try {
    const params = new URL(request.url).searchParams;
    const format = params.get("format") === "svg" ? "svg" : "png";
    const download = params.has("download");
    const image = format === "svg"
      ? await QRCode.toString(url, { type: "svg", width: 512, margin: 2, errorCorrectionLevel: "M" })
      : new Uint8Array(await QRCode.toBuffer(url, { type: "png", width: 512, margin: 2, errorCorrectionLevel: "M" }));
    const extension = format;
    return new Response(image, {
      headers: {
        "Content-Type": format === "svg" ? "image/svg+xml; charset=utf-8" : "image/png",
        "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="vistar-${asset.publicCode}.${extension}"`,
      },
    });
  } catch (error) {
    console.error("Card QR generation failed", error);
    return jsonError("The card QR code could not be generated.", 500);
  }
}
