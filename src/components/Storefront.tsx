"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight, BarChart3, ChevronDown, Headphones, Nfc, PackageCheck, Play, QrCode, ShoppingBag, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { PublicFooter, PublicHeader } from "@/components/PublicChrome";
import ContactForm from "@/components/ContactForm";
import HeroCardSlider from "@/components/HeroCardSlider";
import ProductShowcase from "@/components/ProductShowcase";
type Variant = { id: string; name: string; pricePaise: number; stock: number; active: boolean }; type Product = { id: string; slug: string; name: string; category: string; description: string; imageUrl: string | null; variants: Variant[] }; type CartLine = { productId: string; variantId: string; productName: string; variantName: string; pricePaise: number; quantity: number; stock: number; imageUrl?: string | null };
const CART_KEY = "Tapconnect_cart_v1"; const inr = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(paise / 100);
export default function Storefront({ category }: { category?: string }) {
    const [products, setProducts] = useState<Product[]>([]), [loadingProducts, setLoadingProducts] = useState(true), [cart, setCart] = useState<CartLine[]>([]), [catalogError, setCatalogError] = useState(""), [cartMessage, setCartMessage] = useState(""), [retryKey, setRetryKey] = useState(0);
    useEffect(() => {
        let cancelled = false;
        const controller = new AbortController();
        setLoadingProducts(true);
        setCatalogError("");
        const loadProducts = async () => {
            let lastError: unknown;
            for (let attempt = 0; attempt < 3; attempt += 1) {
                if (controller.signal.aborted) return;
                try {
                    const response = await fetch("/api/products", { signal: controller.signal });
                    const data = await response.json().catch(() => null);
                    if (!response.ok || !Array.isArray(data?.products)) {
                        const error = new Error("Catalog request failed") as Error & { retryAfterMs?: number; status?: number };
                        error.status = response.status;
                        const retryAfter = Number(response.headers.get("Retry-After"));
                        if (Number.isFinite(retryAfter) && retryAfter > 0) error.retryAfterMs = retryAfter * 1000;
                        throw error;
                    }
                    if (!cancelled) setProducts(data.products);
                    return;
                } catch (error) {
                    if (controller.signal.aborted) return;
                    lastError = error;
                    // Respect the server's rate-limit window instead of immediately
                    // adding more traffic while the catalog is already throttled.
                    const requestError = error as Error & { retryAfterMs?: number; status?: number };
                    if (requestError.status === 429 && !requestError.retryAfterMs) break;
                    // A 500 indicates a backend failure. Repeating the same request
                    // immediately cannot repair it and only floods the API logs.
                    if (requestError.status === 500) break;
                    if (attempt < 2) await new Promise(resolve => setTimeout(resolve, requestError.retryAfterMs ?? 1000 * (attempt + 1)));
                }
            }
            if (!cancelled && lastError) setCatalogError("The shop could not load right now. Please try again.");
        };
        void loadProducts()
            .catch(() => {
                if (!cancelled && !controller.signal.aborted) setCatalogError("The shop could not load right now. Please try again.");
            })
            .finally(() => {
                if (!cancelled) setLoadingProducts(false);
            });
        try { setCart(JSON.parse(localStorage.getItem(CART_KEY) || "[]")) } catch { setCart([]) }
        return () => { cancelled = true; controller.abort() };
    }, [retryKey]);
    const visible = useMemo(() => category ? products.filter(p => p.category.toLowerCase().includes(category.toLowerCase()) || p.name.toLowerCase().includes(category.toLowerCase())) : products, [products, category]);
    function add(product: Product, variant: Variant) { if (variant.stock < 1) { setCartMessage("That option is currently out of stock."); return } const next = [...cart]; const line = next.find(x => x.variantId === variant.id); if (line) { if (line.quantity >= variant.stock) { setCartMessage("You have reached the available stock for this option."); return } line.quantity += 1; line.stock = variant.stock } else next.push({ productId: product.id, variantId: variant.id, productName: product.name, variantName: variant.name, pricePaise: variant.pricePaise, quantity: 1, stock: variant.stock, imageUrl: product.imageUrl }); setCart(next); localStorage.setItem(CART_KEY, JSON.stringify(next)); window.dispatchEvent(new Event("Tapconnect:cart")); setCartMessage("") }
    return <div className={category ? "public-site collection-site" : "public-site home-site"}>{category && <PublicHeader />}
        {category && <div className="collection-hero"><span>{category === "google" ? "GOOGLE REVIEWS, MADE EASIER" : "HELP MORE PEOPLE FIND YOU"}</span><h1>{category === "google" ? "Google Review Cards" : category === "instagram" ? "Instagram NFC Cards" : category}</h1><p>{category === "google" ? "Turn great service into honest Google reviews. One tap or scan takes customers straight to your review link." : "Make it simple for customers to find and follow your Instagram, with one tap or a quick QR scan."}</p><Link className="button primary" href="/#products">Explore the collection <ArrowDown size={16} /></Link></div>}
        {!category && <><section className="hero"><PublicHeader /><div className="hero-copy"><span className="eyebrow"><Sparkles size={14} />TAP. SCAN. CONNECT.</span>
            <h1>Your business,<br /><em>one tap away.</em></h1><p>Share contacts, reviews and links with a tap or QR scan. No app for your customer.</p><div className="hero-actions"><Link href="#products" className="button primary">Explore cards <ArrowRight size={16} /></Link><Link href="/how-it-works" className="button outline"><Play size={15} fill="currentColor" /> How it works</Link></div></div><HeroCardSlider/><div className="trust-strip"><article><Zap /><span><b>No App Needed</b><small>Tap or scan</small></span></article><article><ShieldCheck /><span><b>Always Up-to-Date</b><small>Edit your links anytime</small></span></article><article><BarChart3 /><span><b>Built for Business</b><small>Reviews, socials and more</small></span></article><article><Headphones /><span><b>Premium by Design</b><small>Made for everyday use</small></span></article></div></section><section className="why section" id="how"><div className="section-heading"><span className="eyebrow">WHY VISTAR</span><h2>Tap once. <em>Stay connected.</em></h2><p>One card brings your business links, review page and useful details together. Customers tap or scan and open your profile in their browser—no app needed.</p></div><div className="feature-grid"><article className="feature-card"><span className="feature-icon"><Zap /></span><h3>No app needed</h3><p>Tap with NFC or scan the QR code. Your profile opens in any browser, ready to share.</p></article><article className="feature-card"><span className="feature-icon"><Sparkles /></span><h3>Always up-to-date</h3><p>Change your links whenever you need to. Your card keeps pointing customers to the latest information.</p></article><article className="feature-card"><span className="feature-icon"><PackageCheck /></span><h3>Built for business</h3><p>Share reviews, contact details, social pages and other important links from one card.</p></article></div></section><section className="ai-review-callout" id="ai-review-generator">
  <div className="ai-review-copy">
    <span className="eyebrow"><Sparkles size={14} /> VISTAR’S UNIQUE REVIEW TOOL</span>
    <h2>Smarter reviews, <em>not just</em> reviews.</h2>
    <p>Leaving a review can feel like a chore, or it can be hard to know what to say. Vistar gives customers editable starting points based on the business category, selected experience themes, tone, and details they choose to share.</p>
    <ul>
      <li><b>Relevant starting points:</b> Suggestions use the business type and experience themes selected for the review.</li>
      <li><b>Customers add their details:</b> They can include the moments and details that made their visit personal.</li>
      <li><b>Edited in their own voice:</b> Customers choose and edit a draft before copying it to Google.</li>
      <li><b>Less blank-page hesitation:</b> A clear starting point can make it easier to begin, while the customer stays in control.</li>
    </ul>
    <Link className="button primary" href="#products">Explore cards <ArrowRight size={16} /></Link>
  </div>
  <div className="ai-review-preview">
    <span>THREE STARTING POINTS</span>
    <blockquote>“The team made everything easy. I especially appreciated the friendly service and attention to detail.”</blockquote>
    <ul className="ai-review-preview-points">
      <li>Starting points can reflect the business and chosen experience themes.</li>
      <li>Customers add details from their own visit and edit the draft.</li>
      <li>They copy the final text and submit it to Google themselves.</li>
    </ul>
    <small>Example only. Customers write, edit, and submit their own reviews.</small>
  </div>
</section><ProductShowcase products={products} loading={loadingProducts} error={catalogError} onRetry={()=>setRetryKey(value=>value+1)} onAdd={add} cartMessage={cartMessage}/><section className="dark-promo"><div><span className="eyebrow">TAP. SCAN. CONNECT.</span><h2>Make every connection count.</h2><p>Locked, private, and ready in minutes. No app for your customer.</p><div className="hero-actions"><Link href="#products" className="button white">Explore cards <ArrowRight size={16} /></Link><Link href="/how-it-works" className="button outline">See how it works</Link></div></div><div className="promo-graphic"><div><Nfc size={48} /><span>Tap</span></div><ArrowRight /><div><QrCode size={48} /><span>Scan</span></div></div></section><section className="faq-section section" id="faqs"><div className="section-heading"><span className="eyebrow">GOOD TO KNOW</span><h2>Questions, <em>answered.</em></h2></div><div className="faq-list"><details><summary>How does the review AI help?<ChevronDown size={17} /></summary><p>It creates editable review suggestions from details the customer chooses to share. They decide what to use and submit it themselves.</p></details><details><summary>Can I update my card links later?<ChevronDown size={17} /></summary><p>Yes. Update your profile links when your details change; your card still points customers to the current information.</p></details><details><summary>Will it post reviews automatically?<ChevronDown size={17} /></summary><p>No. Customers review, edit and submit their own words. The generator is a writing aid, not a review poster.</p></details><details><summary>Can customers find my contact and social links too?<ChevronDown size={17} /></summary><p>Yes. Your public profile can bring your review link and selected business links together in one place.</p></details><details><summary>Where are my activation code and card PIN?</summary><p>Your seller provides the unique credentials with your card. Keep that credential sheet private; use the code to activate and the PIN to manage your profile.</p></details><details><summary>How do I change my card PIN?</summary><p>Open your card management page with your current PIN, set a new four-digit PIN in settings, and save.</p></details><details><summary>What if I forget my PIN?</summary><p>Contact the seller or reseller who supplied your card to request a PIN reset.</p></details><details><summary>Do customers need an app to use Vistar?<ChevronDown size={17} /></summary><p>No. Customers tap with an NFC-enabled phone or scan the QR code with their camera. Your page opens in their browser.</p></details></div></section><ContactForm /></>}
        {!category && <PublicFooter />}
        {category && <section className="product-section section" id="products">{cartMessage && <p className="inline-error" role="status">{cartMessage}</p>}{catalogError ? <div className="catalog-empty catalog-load-error" role="alert"><span className="feature-icon"><ShoppingBag /></span><h3>We couldn’t load the cards</h3><p>{catalogError}</p><button className="button primary" type="button" onClick={() => setRetryKey(value => value + 1)}>Try again</button></div> : loadingProducts ? <div className="catalog-empty" aria-live="polite"><span className="feature-icon"><ShoppingBag /></span><h3>Loading cards</h3><p>Connecting to the Vistar catalog.</p></div> : visible.length ? <div className="product-grid">{visible.map(p => <ProductCard key={p.id} product={p} onAdd={add} />)}</div> : <div className="catalog-empty"><span className="feature-icon"><ShoppingBag /></span><h3>More designs are coming soon</h3><p>There are no published products in this collection yet.</p><Link className="button outline" href="/">Back to Vistar</Link></div>}</section>}
        {category && <PublicFooter />}</div>
}
function ProductCard({ product, onAdd }: { product: Product; onAdd: (p: Product, v: Variant) => void }) { const available = product.variants.filter(v => v.active && v.stock > 0); const [variantId, setVariantId] = useState(available[0]?.id || ""); const selected = available.find(v => v.id === variantId) || available[0]; return <article className="product-card"><Link href={`/products/${product.slug}`} className="product-visual">{product.imageUrl ? <img src={product.imageUrl} alt={product.name} /> : <div className={`product-mock ${product.category.toLowerCase().includes("instagram") ? "insta" : ""}`}><div className="mock-brand"><span>{product.name.slice(0, 1)}</span> {product.name}</div><div className="mock-stars">★★★★★</div><p>Tap to leave<br />a little love.</p><QrCode size={46} /></div>}<span className="product-tag">NFC + QR</span></Link><div className="product-info"><span className="eyebrow">{product.category}</span><Link href={`/products/${product.slug}`}><h3>{product.name}</h3></Link><p>{product.description}</p>{available.length ? <><select aria-label="Choose pack size" value={selected?.id || ""} onChange={e => setVariantId(e.target.value)}>{available.map(v => <option key={v.id} value={v.id}>{v.name} · {inr(v.pricePaise)}</option>)}</select><div className="product-actions"><b>{selected ? inr(selected.pricePaise) : ""}</b><button className="button primary small" onClick={() => selected && onAdd(product, selected)}>Add to bag <ShoppingBag size={14} /></button></div></> : <div className="sold-out">Currently unavailable</div>}</div></article> }
