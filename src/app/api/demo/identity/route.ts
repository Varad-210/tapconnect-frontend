import { NextResponse } from "next/server";

// The public identity demo is intentionally database independent. It remains
// available while catalog services are starting or experiencing an outage.
export async function GET() {
  return NextResponse.json({ demo: { name: "ISHARQ Studio", category: "CREATIVE STUDIO", tagline: "Thoughtful design, warm people and ideas made to connect.", links: [ { label: "Leave a Google review", kind: "review" }, { label: "Chat on WhatsApp", kind: "whatsapp" }, { label: "Follow on Instagram", kind: "instagram" }, { label: "Call the studio", kind: "call" }, { label: "Find us on the map", kind: "map" }, { label: "Visit our website", kind: "website" } ] } }, { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=600" } });
}
