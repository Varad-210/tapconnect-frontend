import type { Metadata } from "next";
import "./globals.css";
import "./commerce.css";
import "./manage-pp.css";
import "./brand-system.css";
import "./luxury-system.css";
export const metadata: Metadata = { title: "Vistar · Tap. Share. Connect.", description: "Share your business, reviews and links in one tap with Vistar NFC and QR cards. No app needed for your customers.", icons: { icon: [{ url: "https://res.cloudinary.com/dclr2ihxn/image/upload/v1794885338/VISTAR_Gradient_Orbit_Logo_kjolcb.png", type: "image/png" }] } };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
