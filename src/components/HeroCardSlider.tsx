"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Heart, Nfc } from "lucide-react";

const cards = [
  { name: "Smart Review", image: "/vistar-google-review-card.jpeg", emoji: "💛" },
  { name: "Smart Connect", image: "/vistar-instagram-card.jpeg", emoji: "✨" },
];

export default function HeroCardSlider() {
  const [active, setActive] = useState(0);
  const move = (step: number) => setActive(index => (index + step + cards.length) % cards.length);

  useEffect(() => {
    const timer = window.setInterval(() => move(1), 6000);
    return () => window.clearInterval(timer);
  }, []);

  const card = cards[active];
  return (
    <div className="hero-art vistar-hero-art" aria-label="Explore Vistar cards">
      <div className="hero-art-glow" aria-hidden="true" />
      <span className="hero-float-emoji hero-float-one" aria-hidden="true">{card.emoji}</span>
      <span className="hero-float-emoji hero-float-two" aria-hidden="true"><Heart size={25} /></span>
      <div className="podium" aria-label={card.name + " card displayed on a premium podium"}>
        <div className="podium__gold" />
        <div className="podium__band" />
        <div className="podium__marble" />
        <figure className="hero-photo-card hero-card-slide podium__card" key={card.name}>
          <img src={card.image} alt={card.name + " NFC and QR card"} />
          <figcaption><Nfc size={13} />{card.name}</figcaption>
        </figure>
      </div>
      <div className="hero-slide-controls" role="group" aria-label="Choose a card">
        <button type="button" onClick={() => move(-1)} aria-label="Previous card"><ArrowLeft /></button>
        <span aria-live="polite">{active + 1} / {cards.length}</span>
        <button type="button" onClick={() => move(1)} aria-label="Next card"><ArrowRight /></button>
        <Link href="/how-it-works">How it works <ArrowRight size={13} /></Link>
      </div>
    </div>
  );
}
