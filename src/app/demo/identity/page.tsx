"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Heart, Radio } from "lucide-react";
import { PublicFooter, PublicHeader } from "@/components/PublicChrome";

export default function IdentityDemo() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  function simulate() {
    setLoading(true);
    router.push("/demo/identity/profile");
  }

  return (
    <>
      <PublicHeader />
      <main className="identity-demo identity-demo-page">
        <div className="identity-demo-shell">
          <section className="identity-demo-intro">
            <span className="eyebrow">VISTAR CONNECT · LIVE DEMO</span>
            <h1>One tap opens<br />your whole profile.</h1>
            <p>A sample Google review card and public profile. No customer data or app required.</p>
          </section>

          <section className="identity-demo-stage" aria-label="Interactive Vistar card demo">
            <div className="identity-tap-column">
              <div className="demo-review-visual">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/vistar-hero-google.png" alt="Vistar Google review card with NFC tap symbol and QR code" />
                <span className="demo-review-caption"><Heart size={14} fill="currentColor" /> One tap to a public profile</span>
              </div>
              <button className="simulate-button" type="button" onClick={simulate} disabled={loading}>
                {loading ? "Opening profile…" : "Simulate NFC tap"}
                <ArrowRight size={17} aria-hidden="true" />
              </button>
              <p className="demo-hint">Tap to open the hard-coded sample profile.</p>
            </div>

            <div className="demo-phone" aria-label="Sample profile preview">
              <div className="demo-phone-island" />
              <div className="demo-phone-screen">
                <span className="eyebrow">VISTAR CONNECT</span>
                <div className="demo-phone-avatar">VS</div>
                <h2>Vistar Studio</h2>
                <p>Creative studio · Thoughtful design, warm people, and ideas made to connect.</p>
                <div className="demo-phone-links">
                  <span>Leave a Google review</span>
                  <span>Chat on WhatsApp</span>
                  <span>Follow on Instagram</span>
                  <span>Visit our website</span>
                </div>
                <small>Sample public profile · No app needed</small>
              </div>
            </div>
          </section>
        </div>
      </main>
      <PublicFooter />
    </>
  );
}
