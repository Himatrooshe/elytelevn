"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CloseIcon } from "./icons";

const shopLinks = [["Shop all", "/shop"], ["Latest drops", "/shop?category=Latest"], ["Bundles", "/build"], ["Offers", "/shop?category=Offers"]];
const pages = [["Home", "/"], ["Shop all", "/shop"], ["Latest drops", "/shop?category=Latest"], ["Build your fit", "/build"], ["Our story", "/about"], ["Help", "/help"]];

export function Menu({ open, onClose, search }: { open: boolean; onClose: () => void; search: React.ReactNode }) {
  const [tab, setTab] = useState<"menu" | "shop">("menu");
  useEffect(() => { if (open) setTab("menu"); }, [open]);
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
        {links.map((link, i) => <Link key={link.label} href={link.href} onClick={onClose} style={{ animationDelay: `${0.08 + i * 0.045}s` }}><span>{link.label}</span></Link>)}
      </nav>
    </aside>
  </>;
}
