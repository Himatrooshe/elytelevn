import type { Product } from "../app/(shop)/catalog";
import { siteUrl } from "./site";

// The brand name Google should show, and other spellings people type when searching for it.
export const brand = "elyteelevn";
export const brandSpellings = ["Elyte Elevn", "Elyte Eleven", "elyte elevn", "ElyteElevn"];
export const siteDescription = "elyteelevn (Elyte Elevn) is a streetwear brand from Bangladesh. Shop oversized hoodies, sweatshirts and sweatpants with delivery across Bangladesh.";

const absolute = (src: string) => src.startsWith("http") ? src : `${siteUrl}${src}`;

// Turns data into a JSON-LD script body. "<" is escaped so text from the admin panel cannot close the script tag.
export const jsonLd = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });

// Describes the shop and the website, so Google links the brand name to this site.
export function siteSchema(sameAs: string[]) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization", "@id": `${siteUrl}/#organization`,
        name: brand, alternateName: brandSpellings, url: siteUrl,
        logo: absolute("/images/logo-wordmark.png"), image: absolute("/images/elyteelevn-campaign.png"),
        description: siteDescription, ...(sameAs.length ? { sameAs } : {}),
      },
      {
        "@type": "WebSite", "@id": `${siteUrl}/#website`,
        name: brand, alternateName: brandSpellings, url: siteUrl, inLanguage: "en",
        publisher: { "@id": `${siteUrl}/#organization` },
      },
    ],
  };
}

// Describes one product with its price and stock, which Google can show in results.
export function productSchema(product: Product) {
  const url = `${siteUrl}/product/${product.slug}`;
  const prices = product.variants.length ? product.variants.map(v => v.price) : [product.price];
  const available = product.variants.some(v => !v.soldOut);
  const availability = available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock";
  const images = [...new Set([...product.images, ...product.colors.flatMap(c => c.images)])].map(absolute);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name, url, sku: product.slug, category: product.category,
    description: product.description || `${product.name} by ${brand}, streetwear from Bangladesh.`,
    ...(images.length ? { image: images } : {}),
    brand: { "@type": "Brand", name: brand },
    ...(product.fabric ? { material: product.fabric } : {}),
    ...(product.colors.length ? { color: product.colors.map(c => c.name).join(", ") } : {}),
    offers: Math.min(...prices) === Math.max(...prices)
      ? { "@type": "Offer", url, priceCurrency: "BDT", price: prices[0], availability, itemCondition: "https://schema.org/NewCondition", seller: { "@id": `${siteUrl}/#organization` } }
      : { "@type": "AggregateOffer", url, priceCurrency: "BDT", lowPrice: Math.min(...prices), highPrice: Math.max(...prices), offerCount: product.variants.length, availability },
  };
}

// A short description for search results, cut at a word near 160 characters.
export function snippet(text: string, fallback: string) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return fallback;
  if (clean.length <= 160) return clean;
  return `${clean.slice(0, 157).replace(/\s+\S*$/, "")}…`;
}
