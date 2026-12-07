"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Heart, Nfc } from "lucide-react";

const cards = [
  { name: "Smart Review", image: "/vistar-hero-google.png", caption: "Google reviews, one tap away.", color: "hero-slide-review", emoji: "💛" },
  { name: "Smart Connect", image: "/vistar-hero-instagram.png", caption: "Every connection, together.", color: "hero-slide-connect", emoji: "✨" },
];

export default function HeroCardSlider() {
  const [active,setActive]=useState(0);
  const move=(step:number)=>setActive(index=>(index+step+cards.length)%cards.length);
  useEffect(()=>{const timer=window.setInterval(()=>move(1),6000);return()=>window.clearInterval(timer)},[]);
  const card=cards[active];
  return <div className={`hero-art vistar-hero-art ${card.color}`} aria-label="Explore our NFC cards">
    <div className="hero-art-glow" aria-hidden="true"/><span className="hero-float-emoji hero-float-one" aria-hidden="true">{card.emoji}</span><span className="hero-float-emoji hero-float-two" aria-hidden="true"><Heart size={25}/></span>
    <div className="podium" aria-label={`${card.name} displayed on a premium podium`}><div className="podium__gold"/><div className="podium__band"/><div className="podium__marble"/><figure className="hero-photo-card hero-card-slide podium__card" key={card.name}><img src={card.image} alt={`${card.name} NFC and QR card design`} /><figcaption><Nfc size={13}/>{card.name}</figcaption></figure></div>
    <div className="hero-slide-caption"><b>{card.name}</b><span>{card.caption}</span></div>
    <div className="hero-slide-controls"><button type="button" onClick={()=>move(-1)} aria-label="Previous card"><ArrowLeft/></button><span>{active+1} / {cards.length}</span><button type="button" onClick={()=>move(1)} aria-label="Next card"><ArrowRight/></button><Link href="/demo/identity">Try demo <ArrowRight size={14}/></Link></div>
  </div>;
}
