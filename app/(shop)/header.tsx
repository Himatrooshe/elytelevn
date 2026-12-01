"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { cover, formatPrice, variantOf } from "./catalog";
import { useCatalog } from "./catalog-context";
import { BagIcon, CloseIcon, MenuIcon, SearchIcon } from "./icons";
import { useStore } from "./providers";
import { ThemeToggle } from "./theme";

const updates = ["Latest drop is live", "Sweatpants, sweatshirts and hoodies", "Roomy shapes for everyday wear"];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { lines, setCartOpen } = useStore();
  const { categories } = useCatalog();
  const categoryLink = (c: string) => `/shop?category=${encodeURIComponent(c)}`;
  const menus: { label: string; href: string; links?: string[][] }[] = [
    { label: "Shop", href: "/shop", links: [["Shop all", "/shop"], ...categories.map(c => [c, categoryLink(c)])] },
    { label: "Latest drops", href: "/shop?category=Latest" },
    { label: "Build your fit", href: "/build" },
  ];
  const [menu, setMenu] = useState(false);
  const [dropdown, setDropdown] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [query, setQuery] = useState("");
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const close = () => { setMenu(false); setDropdown(""); };

  useEffect(() => { setMenu(false); setDropdown(""); setCartOpen(false); }, [pathname, setCartOpen]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setMenu(false); setDropdown(""); setCartOpen(false); } };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("keydown", onKey); };
  }, [setCartOpen]);

  const submit = (e: FormEvent) => { e.preventDefault(); close(); router.push(`/shop?q=${encodeURIComponent(query.trim())}`); };
  const search = <form className="search-box" onSubmit={submit} role="search"><SearchIcon size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search hoodies, sweatpants..." aria-label="Search products"/></form>;
  const solid = pathname !== "/" || scrolled || !!dropdown;

  return <>
    <div className="ticker" aria-label="Store announcements"><div className="ticker-track">{[0, 1].map(copy => <div key={copy} aria-hidden={copy === 1}>{updates.map(item => <span key={item}>{item}<b>+</b></span>)}</div>)}</div></div>
    <header className={`header ${solid ? "solid" : ""} ${pathname === "/" ? "on-home" : ""}`} onMouseLeave={() => setDropdown("")}>
      <div className="header-row">
        <button className="menu-button" onClick={() => setMenu(true)} aria-label="Open menu"><MenuIcon/></button>
        <nav className="main-nav" aria-label="Primary">{menus.map(item => <Link key={item.label} href={item.href} onClick={close} onMouseEnter={() => setDropdown(item.links ? item.label : "")} onFocus={() => setDropdown(item.links ? item.label : "")}>{item.label}</Link>)}</nav>
        <Link className="logo" href="/" aria-label="elyteelevn home">E<i>11</i></Link>
        <div className="header-actions">{search}<ThemeToggle/><button onClick={() => setCartOpen(true)} aria-label={`Open cart, ${count} items`}><BagIcon/>{count > 0 && <span>{count}</span>}</button></div>
      </div>
      {menus.filter(item => item.label === dropdown).map(item => <div className="dropdown" key={item.label}><div>{item.links!.map(([label, href]) => <Link key={label} href={href} onClick={close}>{label}</Link>)}</div></div>)}
    </header>
    <div className={`overlay ${menu ? "show" : ""}`} onClick={close}/>
    <aside className={`drawer drawer-left ${menu ? "open" : ""}`} inert={!menu}>
      <button className="drawer-close" onClick={close} aria-label="Close menu"><CloseIcon/></button>
      {search}
      <nav>{menus.map(item => <Link key={item.label} href={item.href} onClick={close}>{item.label}</Link>)}{categories.map(c => <Link className="sub" key={c} href={categoryLink(c)} onClick={close}>{c}</Link>)}</nav>
    </aside>
    <Cart/>
  </>;
}

function Cart() {
  const { lines, setQuantity, cartOpen, setCartOpen } = useStore();
  const { find } = useCatalog();
  const [notice, setNotice] = useState(false);
  const rows = lines.map(line => { const product = find(line.slug)!; return { line, product, price: variantOf(product, line.color, line.size)!.price }; });
  const total = rows.reduce((sum, r) => sum + r.price * r.line.quantity, 0);
  const close = () => setCartOpen(false);
  return <>
    <div className={`overlay ${cartOpen ? "show" : ""}`} onClick={close}/>
    <aside className={`drawer drawer-right ${cartOpen ? "open" : ""}`} inert={!cartOpen} aria-label="Shopping cart">
      <button className="drawer-close" onClick={close} aria-label="Close cart"><CloseIcon/></button>
      {!rows.length ? <div className="empty-cart"><h2>Your cart is empty</h2><Link className="button" href="/shop" onClick={close}>Continue shopping</Link></div> : <>
        <h2 className="cart-title">Your cart</h2>
        <div className="cart-lines">{rows.map(({ line, product, price }) => <div className="cart-line" key={`${line.slug}-${line.color}-${line.size}`}>
          <Link href={`/product/${line.slug}`} onClick={close}><Image src={cover(product)} alt={product.name} width={96} height={120}/></Link>
          <div><h3>{product.name}</h3><p>{line.color} / {line.size}</p><p>{formatPrice(price * line.quantity)}</p>
            <div className="line-actions"><Quantity value={line.quantity} onChange={value => setQuantity(line, Math.max(1, value))}/><button onClick={() => setQuantity(line, 0)}>Remove</button></div>
          </div></div>)}</div>
        <div className="cart-footer"><div><span>Subtotal</span><strong>{formatPrice(total)}</strong></div><button className="button wide" onClick={() => setNotice(true)}>Check out</button>{notice && <p role="status">Online checkout is not available yet, so no order was placed.</p>}</div>
      </>}
    </aside>
  </>;
}

export function Quantity({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return <div className="quantity"><button onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Decrease quantity">−</button><span>{value}</span><button onClick={() => onChange(value + 1)} aria-label="Increase quantity">+</button></div>;
}
