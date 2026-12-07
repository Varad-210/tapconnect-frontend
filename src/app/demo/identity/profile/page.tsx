import PublicBusinessProfile from "@/components/PublicBusinessProfile";

export default function IdentityDemoProfile() {
  return <PublicBusinessProfile code="demo" name="Vistar Studio" category="CREATIVE STUDIO" tagline="Thoughtful design, warm people and ideas made to connect." description="A sample digital business card. Tap a link to explore the public profile experience." logoUrl={null} destinationUrl="https://example.com/review" reviewKeywords={["friendly service","great experience"]} reviewTone="warm" links={[
    { label: "Leave a Google review", kind: "review", url: "https://search.google.com/local/writereview?placeid=ChIJycOB2IIX0DsRI2tasb6vI3M" },
    { label: "Chat on WhatsApp", kind: "whatsapp", url: "https://wa.me/9049671938" },
    { label: "Follow on Instagram", kind: "instagram", url: "https://www.instagram.com/varadbuilds/" },
    { label: "Visit our website", kind: "website", url: "https://vistarai.vercel.app" },
  ]} />;
}
