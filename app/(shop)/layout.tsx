import type { Metadata } from "next";
import { Instrument_Sans } from "next/font/google";
import Link from "next/link";
import { CatalogProvider } from "./catalog-context";
import { getCatalog } from "./catalog-server";
import { Header } from "./header";
import { StoreProvider } from "./providers";
import { themeScript } from "./theme-script";
import "./globals.css";

const font = Instrument_Sans({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = { title: { default: "elyteelevn — Streetwear from Bangladesh", template: "%s — elyteelevn" }, description: "elyteelevn streetwear: sweatpants, sweatshirts and hoodies." };
// Always show the latest products and stock from the admin panel.
export const dynamic = "force-dynamic";

export default async function ShopLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const products = await getCatalog();
  const categories = [...new Set(products.map(p => p.category))].sort();
  const columns: [string, [string, string][]][] = [
    ["Shop", [["Shop all", "/shop"], ["Latest drops", "/shop?category=Latest"], ...categories.map(c => [c, `/shop?category=${encodeURIComponent(c)}`] as [string, string])]],
    ["Help", [["Delivery", "/help#delivery"], ["Return & exchange", "/help#returns"], ["Contact", "/help#contact"]]],
    ["elyteelevn", [["Our story", "/about"], ["Privacy policy", "/help#privacy"], ["Terms of service", "/help#terms"]]],
  ];
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeScript }}/></head><body className={font.className}><CatalogProvider products={products}><StoreProvider><Header/>{children}
    <footer className="footer">
      <div className="footer-brand"><p className="footer-logo">elyteelevn</p><p className="eyebrow">Made to move</p><p>Everyday streetwear from Bangladesh.</p></div>
      {columns.map(([title, links]) => <nav key={title} aria-label={title}><p className="eyebrow">{title}</p>{links.map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}</nav>)}
      <div className="footer-bottom"><span>© {new Date().getFullYear()} elyteelevn</span><Link href="/help#privacy">Privacy policy</Link></div>
    </footer>
  </StoreProvider></CatalogProvider></body></html>;
}
