"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCatalog } from "./catalog-context";
import { CloseIcon } from "./icons";

const shopLinks = [["Shop all", "/shop"], ["Latest drops", "/shop?category=Latest"], ["Bundles", "/bundles"], ["Offers", "/shop?category=Offers"]];
const pages = [["Home", "/"], ["Shop all", "/shop"], ["Latest drops", "/shop?category=Latest"], ["Build your fit", "/build"], ["Our story", "/about"], ["Help", "/help"]];

export function Menu({ open, onClose, search }: { open: boolean; onClose: () => void; search: React.ReactNode }) {
  const { products, categories } = useCatalog();
  const [tab, setTab] = useState<"menu" | "shop">("menu");
  const [showTypes, setShowTypes] = useState(false);
  useEffect(() => { if (open) { setTab("menu"); setShowTypes(false); } }, [open]);
  // Keeps the page behind the menu from scrolling.
  useEffect(() => {
    if (!open) return;
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = ""; };
  }, [open]);

  const links = (tab === "menu" ? pages : shopLinks).map(([label, href]) => ({ label, href }));

  return <>
    <div className={`overlay ${open ? "show" : ""}`} onClick={onClose}/>
    <aside className={`menu ${open ? "open" : ""}`} inert={!open} aria-label="Menu">
      <div className="menu-top">{search}<button onClick={onClose} aria-label="Close menu"><CloseIcon/></button></div>
      <div className="menu-tabs">
        <button aria-pressed={tab === "menu"} onClick={() => setTab("menu")}>Menu</button>
        <button aria-pressed={tab === "shop"} onClick={() => setTab("shop")}>Shop</button>
      </div>
      <nav key={tab} aria-label={tab === "menu" ? "Pages" : "Shop"}>
        {links.map((link, i) => {
          const delay = { animationDelay: `${0.08 + i * 0.045}s` };
          // "Shop all" opens a list of the categories.
          if (link.label === "Shop all" && categories.length > 0) return <div className="menu-group" key={link.label} style={delay}>
            <div className="menu-row"><Link href={link.href} onClick={onClose}><span>{link.label}</span></Link>
              <button type="button" className={showTypes ? "open" : ""} aria-expanded={showTypes} aria-label={`${showTypes ? "Hide" : "Show"} categories`} onClick={() => setShowTypes(v => !v)}><svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 9 7 7 7-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg></button></div>
            <div className={`menu-sub ${showTypes ? "open" : ""}`} inert={!showTypes}><div>{categories.map(c => <Link key={c} href={`/shop?category=${encodeURIComponent(c)}`} onClick={onClose}><span>{c}</span><small>{products.filter(p => p.category === c).length}</small></Link>)}</div></div>
          </div>;
          return <Link key={link.label} href={link.href} onClick={onClose} style={delay}><span>{link.label}</span></Link>;
        })}
      </nav>
    </aside>
  </>;
}
