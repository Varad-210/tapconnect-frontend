"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Check, Minus, Plus, ShoppingBag, Zap } from "lucide-react";
import { PublicFooter, PublicHeader } from "@/components/PublicChrome";

type Variant = { id: string; name: string; pricePaise: number; stock: number };
type Product = {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  imageUrl: string | null;
  variants: Variant[];
};
type CartLine = {
  productId: string;
  variantId: string;
  productName: string;
  variantName: string;
  pricePaise: number;
  quantity: number;
  stock: number;
  imageUrl?: string | null;
};

const money = (paise: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(paise / 100);

export default function ProductDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [variantId, setVariantId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError("");

    fetch("/api/products", { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("We couldn’t load this product. Please try again.");
        return response.json();
      })
      .then(data => {
        const match = data.products?.find((item: Product) => item.slug === slug) ?? null;
        setProduct(match);
        setVariantId(match?.variants?.[0]?.id ?? "");
      })
      .catch(error => {
        if (!(error instanceof Error && error.name === "AbortError")) {
          setProduct(null);
          setLoadError(error instanceof Error ? error.message : "We couldn’t load this product. Please try again.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [slug]);

  const variant = product?.variants.find(item => item.id === variantId);
  const isGoogleReviewCard = Boolean(product && (
    product.slug === "nfc-google-review-card"
    || (product.category.toLowerCase().includes("google") && product.name.toLowerCase().includes("review"))
  ));
  const isInstagramCard = Boolean(product && (
    ["nfc-instagram-card", "instagram-follow-card"].includes(product.slug)
    || product.category.toLowerCase().includes("instagram")
    || product.name.toLowerCase().includes("instagram")
  ));
  const productImage = isGoogleReviewCard
    ? "/vistar-hero-google.png"
    : isInstagramCard
      ? "/vistar-hero-instagram.png"
      : product?.imageUrl;

  function addToBag() {
    if (!product || !variant) return;
    let lines: CartLine[] = [];
    try {
      lines = JSON.parse(localStorage.getItem("Tapconnect_cart_v1") || "[]");
    } catch {
      lines = [];
    }

    const line = lines.find(item => item.variantId === variant.id);
    if (line) {
      if (line.quantity + quantity > variant.stock) {
        setMessage("That quantity is above the available stock.");
        return;
      }
      line.quantity += quantity;
      line.stock = variant.stock;
    } else {
      lines.push({
        productId: product.id,
        variantId: variant.id,
        productName: product.name,
        variantName: variant.name,
        pricePaise: variant.pricePaise,
        quantity,
        stock: variant.stock,
        imageUrl: product.imageUrl,
      });
    }

    localStorage.setItem("Tapconnect_cart_v1", JSON.stringify(lines));
    window.dispatchEvent(new Event("Tapconnect:cart"));
    setMessage("Added to your shopping bag.");
  }

  return (
    <>
      <PublicHeader />
      <main className="detail-main">
        <Link href="/#products" className="back-link">
          <ArrowLeft size={14} aria-hidden="true" /> Back to cards
        </Link>
        {loading ? (
          <section className="catalog-empty" aria-live="polite">
            <h1>Loading product</h1>
            <p>Fetching the latest product details and availability.</p>
          </section>
        ) : loadError ? (
          <section className="catalog-empty catalog-load-error" role="alert">
            <h1>Product unavailable</h1>
            <p>{loadError}</p>
            <button className="button primary" onClick={() => window.location.reload()}>
              Try again
            </button>
          </section>
        ) : !product ? (
          <section className="catalog-empty">
            <h1>Product not found</h1>
            <p>This product may be unpublished or no longer available.</p>
            <Link className="button primary" href="/#products">Return to collection</Link>
          </section>
        ) : (
          <section className="detail-layout">
            <div className="detail-visual">
              {productImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={productImage} alt={`${product.name}: tap to review NFC card with Google logo and QR code`} />
              ) : (
                <div className="detail-card-mock">
                  <span className="site-logo-mark"><Zap aria-hidden="true" /></span>
                  <h2>{product.name}</h2>
                  <p>NFC + QR enabled</p>
                  <strong>Tap or scan to connect</strong>
                </div>
              )}
            </div>

            <div className="detail-info">
              <span className="eyebrow">{product.category}</span>
              <h1>{product.name}</h1>
              {isGoogleReviewCard ? (
                <div className="detail-description">
                  <p>Get more 5-star reviews instantly. Make it effortless for customers to leave a Google review with a premium NFC review card. A quick tap opens your Google Review page—no app required.</p>
                  <h2>Features</h2>
                  <ul>
                    <li><b>Instant tap:</b> Works with modern NFC-enabled iPhone and Android phones.</li>
                    <li><b>Dual function:</b> NFC tap plus a printed QR code for easy scanning.</li>
                    <li><b>Durable design:</b> Waterproof and scratch-resistant finish.</li>
                    <li><b>No subscription fees:</b> One-time purchase with unlimited taps.</li>
                  </ul>
                  <p><b>Perfect for:</b> Restaurants, salons, retail stores, auto shops, and businesses building their online reputation.</p>
                </div>
              ) : isInstagramCard ? (
                <div className="detail-description">
                  <p>Turn every in-person interaction into a chance to grow your Instagram. Customers tap the card or scan its QR code to open your profile and follow along—no app required.</p>
                  <h2>Features</h2>
                  <ul>
                    <li><b>One-tap profile access:</b> Take customers straight to your Instagram page.</li>
                    <li><b>NFC + QR:</b> Tap with a compatible phone or scan with any camera.</li>
                    <li><b>Easy to share:</b> Keep it at your counter, studio, event, or workspace.</li>
                    <li><b>Reusable design:</b> One card makes sharing your profile simple every day.</li>
                  </ul>
                  <p><b>Perfect for:</b> Creators, salons, cafés, boutiques, studios, and local businesses growing their community.</p>
                </div>
              ) : (
                <p>{product.description}</p>
              )}

              <ul className="detail-benefits">
                <li><Check aria-hidden="true" /> NFC + QR ready</li>
                <li><Check aria-hidden="true" /> No app required</li>
                <li><Check aria-hidden="true" /> {isInstagramCard ? "One tap to your profile" : "Reusable, no recurring subscription"}</li>
              </ul>

              <label className="field detail-pack" htmlFor="product-pack">
                <span>Choose your pack</span>
                <select
                  id="product-pack"
                  value={variantId}
                  onChange={event => {
                    setVariantId(event.target.value);
                    setQuantity(1);
                    setMessage("");
                  }}
                >
                  {product.variants.map(item => (
                    <option key={item.id} value={item.id} disabled={item.stock < 1}>
                      {item.name} · {money(item.pricePaise)}{item.stock < 1 ? " · Sold out" : ""}
                    </option>
                  ))}
                </select>
              </label>

              {variant && (
                <>
                  <b className="detail-price">{money(variant.pricePaise)}</b>
                  <div className="detail-buy">
                    <div className="quantity-step" aria-label="Quantity">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => setQuantity(value => Math.max(1, value - 1))}
                      ><Minus size={14} /></button>
                      <span aria-live="polite">{quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={quantity >= variant.stock}
                        onClick={() => setQuantity(value => Math.min(variant.stock, value + 1))}
                      ><Plus size={14} /></button>
                    </div>
                    <button className="button primary" type="button" onClick={addToBag} disabled={!variant.stock}>
                      <ShoppingBag size={16} aria-hidden="true" /> Add to bag
                    </button>
                  </div>
                  {message && <p className="bulk-success" role="status">{message} <Link href="/cart">View bag</Link></p>}
                </>
              )}
            </div>
          </section>
        )}
      </main>
      <PublicFooter />
    </>
  );
}
