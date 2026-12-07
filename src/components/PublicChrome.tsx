"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Instagram, Menu, MessageCircle, ShoppingBag, X } from "lucide-react";
import BrandLogo from "./BrandLogo";

const navigation = [
  ["How it works", "/how-it-works"],
  ["Our collection", "/#products"],
  ["AI reviews", "/#ai-review-generator"],
  ["Track order", "/track-order"],
];

export function PublicHeader() {
  const pathname = usePathname();
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const update = () => {
      try {
        const cart = JSON.parse(localStorage.getItem("Tapconnect_cart_v1") || "[]");
        setCount(cart.reduce((sum: number, item: { quantity: number }) => sum + item.quantity, 0));
      } catch {
        setCount(0);
      }
    };

    update();
    window.addEventListener("storage", update);
    window.addEventListener("Tapconnect:cart", update);
    return () => {
      window.removeEventListener("storage", update);
      window.removeEventListener("Tapconnect:cart", update);
    };
  }, []);

  return (
    <>
      <header className="site-header standard-site-header">
        <Link className="site-logo" href="/" aria-label="Vistar home">
          <BrandLogo />
        </Link>
        <nav className={`site-nav ${open ? "open" : ""}`} aria-label="Main navigation">
          {navigation.map(([label, href]) => {
            const targetPath = href.split("#")[0] || "/";
            const isActive = !href.includes("#") && pathname === targetPath;
            return (
              <Link
                key={label}
                href={href}
                aria-current={isActive ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {label}
              </Link>
            );
          })}
          <Link className="mobile-shop-link" href="/#products" onClick={() => setOpen(false)}>
            Shop cards <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </nav>
        <Link className="header-cta" href="/#products">
          Shop cards <ArrowRight size={15} aria-hidden="true" />
        </Link>
        <div className="header-tools">
          <Link className="cart-link" href="/cart" aria-label={`Shopping bag, ${count} items`}>
            <ShoppingBag size={19} aria-hidden="true" />
            {count > 0 && <span>{count}</span>}
          </Link>
          <button
            className="hamburger"
            type="button"
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
            onClick={() => setOpen(value => !value)}
          >
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
      </header>
    </>
  );
}

export function PublicFooter() {
  const whatsappNumber = "919049671938";
  const whatsappHref = `https://wa.me/${whatsappNumber}?text=Hi%20Vistar%2C%20I%27d%20like%20to%20know%20more%20about%20your%20cards`;
  return (
    <footer className="site-footer">
      <div className="footer__inner">
        <div className="footer__brand">
          <Link className="footer__logo" href="/" aria-label="Vistar home"><BrandLogo /></Link>
          <p className="footer__tagline">Expand your business, one tap at a time.</p>
        </div>
        <nav className="footer__col" aria-label="Explore"><h4>Explore</h4><ul>
          <li><Link href="/#products">Shop cards</Link></li>
          <li><Link href="/how-it-works">How it works &amp; card setup</Link></li>
        </ul></nav>
        <nav className="footer__col" aria-label="Resources"><h4>Resources</h4><ul>
          <li><Link href="/#products">Our collection</Link></li>
          <li><Link href="/#faqs">FAQs</Link></li>
        </ul></nav>
        <nav className="footer__col" aria-label="Account"><h4>Account</h4><ul>
          <li><Link href="/#contact">Contact us</Link></li>
          <li><Link href="/track-order">Track an order</Link></li>
          <li><Link href="/cart">Shopping bag</Link></li>
          <li><Link href="/admin">Platform sign in</Link></li>
        </ul></nav>
        <div className="footer__col"><h4>Connect</h4><ul>
          <li><a className="footer__social" href={whatsappHref} target="_blank" rel="noopener noreferrer"><MessageCircle size={19} aria-hidden="true"/>WhatsApp · +91 90496 71938</a></li>
          <li><a className="footer__social" href="https://www.instagram.com/explorewithvarad/" target="_blank" rel="noopener noreferrer"><Instagram size={19} aria-hidden="true"/>Instagram · @explorewithvarad</a></li>
        </ul></div>
      </div>
      <div className="footer__bottom">
        <span>© {new Date().getFullYear()} Vistar. All rights reserved.</span>
        <span>Built to help your business grow.</span>
      </div>
    </footer>
  );
}
