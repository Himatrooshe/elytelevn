import type { Metadata } from "next";
import { Instrument_Sans } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { existsSync } from "node:fs";
import path from "node:path";
import { Background } from "./background";
import { siteUrl } from "../../lib/site";
import { business, hasContact } from "./business";
import { CatalogProvider } from "./catalog-context";
import { getCatalog } from "./catalog-server";
import { Header } from "./header";
import { StoreProvider } from "./providers";
import { themeScript } from "./theme-script";
import "./globals.css";

const font = Instrument_Sans({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = { verification: { google: "BpoP0XlMEbxA5ld-mqr4KqXBOZGBDE3fIgjbrwD8DA4" }, metadataBase: new URL(siteUrl), openGraph: { siteName: "elyteelevn", type: "website", images: "/images/elyteelevn-campaign.png" }, title: { default: "elyteelevn — Streetwear from Bangladesh", template: "%s — elyteelevn" }, description: "elyteelevn streetwear: sweatpants, sweatshirts and hoodies." };
// Always show the latest products and stock from the admin panel.
export const dynamic = "force-dynamic";

export default async function ShopLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const products = await getCatalog();
  // A video saved here replaces the drawn smoke background.
  const video = existsSync(path.join(process.cwd(), "public", "videos", "background.mp4")) ? "/videos/background.mp4" : null;
  const categories = [...new Set(products.map(p => p.category))].sort();
  const columns: [string, [string, string][]][] = [
    ["Shop", [["Shop all", "/shop"], ["Latest drops", "/shop?category=Latest"], ...categories.map(c => [c, `/shop?category=${encodeURIComponent(c)}`] as [string, string])]],
    ["Help", [["Delivery & payment", "/help#delivery"], ...(business.returns ? [["Return & exchange", "/help#returns"] as [string, string]] : []), ...(hasContact ? [["Contact", "/help#contact"] as [string, string]] : [])]],
    ["elyteelevn", [["Our story", "/about"], ["Privacy policy", "/help#privacy"], ["Terms of service", "/help#terms"]]],
  ];
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeScript }}/></head><body className={font.className}><Background video={video}/><CatalogProvider products={products}><StoreProvider><Header/>{children}
    <footer className="footer">
      <div className="footer-brand"><p className="footer-logo"><Image src="/images/logo-stone.jpg" alt="Elyte Elevn, since 2026" width={1100} height={298} sizes="(max-width: 900px) 92vw, 420px"/></p><p className="eyebrow">Made to move</p><p>Everyday streetwear from Bangladesh.</p></div>
      {columns.map(([title, links]) => <nav key={title} aria-label={title}><p className="eyebrow">{title}</p>{links.map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}</nav>)}
      <div className="footer-bottom"><span>© {new Date().getFullYear()} elyteelevn</span><Link href="/help#privacy">Privacy policy</Link></div>
    </footer>
  </StoreProvider></CatalogProvider></body></html>;
}
