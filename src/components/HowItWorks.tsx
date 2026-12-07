import Link from "next/link";
import { ArrowRight, Check, CirclePlay, Nfc, QrCode } from "lucide-react";
import { PublicFooter, PublicHeader } from "@/components/PublicChrome";

function Support() {
  const number = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;

  return number ? (
    <a className="button outline" href={`https://wa.me/${number}`} target="_blank" rel="noreferrer">
      WhatsApp support <ArrowRight size={15} />
    </a>
  ) : (
    <a className="button outline" href="/#contact">
      Contact support <ArrowRight size={15} />
    </a>
  );
}

function Guide({
  title,
  description,
  video,
  kind,
}: {
  title: string;
  description: string;
  video?: string;
  kind: "nfc" | "qr";
}) {
  const qrSteps = [
    "Scan the QR code on your card and tap the Vistar logo.",
    "Enter the activation code and default PIN from your credential sheet.",
    "Replace the default PIN with your own private PIN.",
    "Add your business name, review link, website, WhatsApp, and socials.",
    "Save, then scan again to test your live profile. Change your PIN anytime.",
  ];

  const nfcSteps = [
    "Choose the page customers should open.",
    "Connect your NFC card to that destination.",
    "Tap or scan the card to test the customer journey.",
  ];

  return (
    <section className="guide-section" id={kind === "qr" ? "qr-setup" : undefined}>
      <div className="guide-copy">
        <span className="eyebrow">{kind === "nfc" ? "NFC SETUP" : "QR CARD ACTIVATION"}</span>
        <h2>{title}</h2>
        <p>{description}</p>
        <ul>
          {(kind === "qr" ? qrSteps : nfcSteps).map(step => (
            <li key={step}><Check />{step}</li>
          ))}
        </ul>
        <div className="hero-actions">
          {kind === "nfc" && (
            <Link className="button primary" href="/nfc-setup">
              Open NFC setup <ArrowRight size={15} />
            </Link>
          )}
          <Support />
        </div>
      </div>
      <div className="video-frame">
        {video ? (
          <video controls playsInline preload="metadata" aria-label={title}>
            <source src={video} />
            Your browser does not support video playback.
          </video>
        ) : (
          <div className="video-placeholder">
            <span><CirclePlay size={43} /></span>
            <b>Setup video coming soon</b>
            <p>Connect a video URL in the site settings to show the guide here.</p>
          </div>
        )}
      </div>
    </section>
  );
}

export function HowItWorks() {
  return (
    <>
      <PublicHeader />
      <main className="public-site">
        <section className="page-hero">
          <span className="eyebrow">TAP. SCAN. CONNECT.</span>
          <h1>Your business, <em>one tap away.</em></h1>
          <p>Share contacts, reviews and links with a tap or QR scan. No app for your customer.</p>
        </section>
        <section className="section">
          <div className="section-heading">
            <h2>Three steps. <em>That is it.</em></h2>
            <p>No app. Works in your phone browser.</p>
          </div>
          <div className="steps">
            <article><b>01</b><span className="step-icon"><Nfc /></span><h2>Tap</h2><p>Hold your Vistar card near an NFC-enabled phone.</p></article>
            <article><b>02</b><span className="step-icon"><QrCode /></span><h2>Scan</h2><p>Or scan the QR code with the phone camera.</p></article>
            <article><b>03</b><span className="step-icon"><ArrowRight /></span><h2>Connect</h2><p>Your profile and links open in the browser.</p></article>
          </div>
        </section>
        <Guide
          title="Set up your QR card in minutes."
          description="Scan the QR code on your card, then use the activation code and default PIN from your seller’s credential sheet. First, replace the default PIN with your own."
          video={process.env.NEXT_PUBLIC_QR_SETUP_VIDEO_URL}
          kind="qr"
        />
        <section className="security-band">
          <span className="eyebrow">SECURITY</span>
          <h2>Your card, your control.</h2>
          <p>Locked until activated. PIN-protected editing. Change your PIN anytime.</p>
          <Link className="button outline" href="#qr-setup">Review QR setup steps <ArrowRight size={16} /></Link>
        </section>
        <section className="contact-band">
          <h2>Make every connection count.</h2>
          <p>No app for your customer. Live in minutes.</p>
          <Link className="button primary" href="/#products">Explore cards <ArrowRight size={16} /></Link>
        </section>
      </main>
      <PublicFooter />
    </>
  );
}

export function SetupPage({ kind }: { kind: "nfc" }) {
  return (
    <>
      <PublicHeader />
      <main className="public-site">
        <section className="page-hero compact">
          <span className="eyebrow">SET UP YOUR CUSTOMER SHORTCUT</span>
          <h1>NFC setup, made simple.</h1>
          <p>Choose the page you want customers to reach, connect your NFC card, and test the tap before putting it on your counter.</p>
        </section>
        <Guide
          title="Set up your Vistar NFC card in minutes."
          description="Hold your phone near the card to open setup. Add your destination, save the change and test the tap."
          video={process.env.NEXT_PUBLIC_NFC_SETUP_VIDEO_URL}
          kind={kind}
        />
        <section className="guide-tip">
          <span className="step-icon"><Nfc /></span>
          <div>
            <h2>Before your first customer taps</h2>
            <p>Keep NFC enabled and place the card where customers naturally pause. The printed QR code is there for phones that can’t tap.</p>
          </div>
          <Support />
        </section>
      </main>
      <PublicFooter />
    </>
  );
}
