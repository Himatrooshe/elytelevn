import type { Metadata } from "next";
import { Instrument_Sans, Barlow_Condensed } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { existsSync } from "node:fs";
import path from "node:path";
import { Background } from "./background";
import { siteUrl } from "../../lib/site";
import { CatalogProvider } from "./catalog-context";
import { getCatalog } from "./catalog-server";
import { getLanding } from "../../lib/landing";
import { InstagramIcon } from "./icons";
import { describeLink } from "./social";
import { Header } from "./header";
import { StoreProvider } from "./providers";
import { themeScript } from "./theme-script";
import "./globals.css";

const font = Instrument_Sans({ subsets: ["latin"], display: "swap" });
// A slim, condensed streetwear font, used for prices only.
const priceFont = Barlow_Condensed({ subsets: ["latin"], display: "swap", variable: "--font-price", weight: ["500", "600"] });

export const metadata: Metadata = { verification: { google: "BpoP0XlMEbxA5ld-mqr4KqXBOZGBDE3fIgjbrwD8DA4" }, metadataBase: new URL(siteUrl), openGraph: { siteName: "elyteelevn", type: "website", images: "/images/elyteelevn-campaign.png" }, title: { default: "elyteelevn — Streetwear from Bangladesh", template: "%s — elyteelevn" }, description: "elyteelevn streetwear: sweatpants, sweatshirts and hoodies." };
// Always show the latest products and stock from the admin panel.
export const dynamic = "force-dynamic";

export default async function ShopLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [products, landing] = await Promise.all([getCatalog(), getLanding()]);
  const business = landing.store;
  const hasContact = Boolean(business.phone || business.email || business.instagram);
  // A video saved here replaces the drawn smoke background.
  const video = existsSync(path.join(process.cwd(), "public", "videos", "background.mp4")) ? "/videos/background.mp4" : null;
  const columns: [string, [string, string][]][] = [
    ["Shop", [["Shop all", "/shop"], ["Latest drops", "/shop?category=Latest"], ["Bundles", "/bundles"], ["Offers", "/shop?category=Offers"]]],
    ["Help", [["Delivery & payment", "/help#delivery"], ...landing.policies.items.map(i => [i.title, `/policies/${i.slug}`] as [string, string]), ...(hasContact ? [["Contact", "/help#contact"] as [string, string]] : [])]],
    ["elyteelevn", [["Our story", "/about"], ...(landing.founders.people.length ? [["Our founders", "/founders"] as [string, string]] : []), ["Privacy policy", "/help#privacy"], ["Terms of service", "/help#terms"]]],
  ];
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeScript }}/></head><body className={`${font.className} ${priceFont.variable}`}><Background video={video}/><CatalogProvider products={products} deals={landing.bundles.items.filter(b => b.price > 0).map(b => ({ title: b.title, slugs: b.slugs, price: b.price }))}><StoreProvider><Header banner={landing.announcement}/>{children}
    <footer className="footer">
      <div className="footer-brand"><p className="footer-logo"><Image src="/images/logo-wordmark.png" alt="Elyte Elevn" width={1072} height={213} sizes="(max-width: 900px) 92vw, 420px"/></p>{landing.footer.eyebrow && <p className="eyebrow">{landing.footer.eyebrow}</p>}{landing.footer.tagline && <p>{landing.footer.tagline}</p>}</div>
      {columns.map(([title, links]) => <nav key={title} aria-label={title}><p className="eyebrow">{title}</p>{links.map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}</nav>)}
      {landing.social.links.length > 0 && <nav aria-label="Follow us"><p className="eyebrow">Follow</p>{landing.social.links.map(url => { const social = describeLink(url); return <a key={url} href={url} target="_blank" rel="noopener noreferrer">{social.instagram && <InstagramIcon/>}{social.label}</a>; })}</nav>}
      <div className="footer-bottom"><span>© {new Date().getFullYear()} elyteelevn</span><Link href="/help#privacy">Privacy policy</Link></div>
    </footer>
  </StoreProvider></CatalogProvider></body></html>;
}
