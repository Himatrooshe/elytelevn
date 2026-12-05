"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { bundleDiscount } from "../../lib/bundles";
import { cover, formatPrice, variantOf } from "./catalog";
import { useCatalog } from "./catalog-context";
import { BagIcon, CloseIcon, SearchIcon } from "./icons";
import { Menu } from "./menu";
import { useStore } from "./providers";
import { ThemeToggle } from "./theme";

export function Header({ banner }: { banner: { enabled: boolean; items: string[]; seconds: number; pauseOnHover: boolean } }) {
  const pathname = usePathname();
  const router = useRouter();
  const { lines, setCartOpen } = useStore();
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [query, setQuery] = useState("");
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const close = () => setMenu(false);

  useEffect(() => { setMenu(false); setCartOpen(false); }, [pathname, setCartOpen]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setMenu(false); setCartOpen(false); } };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("keydown", onKey); };
  }, [setCartOpen]);

  const submit = (e: FormEvent) => { e.preventDefault(); close(); router.push(`/shop?q=${encodeURIComponent(query.trim())}`); };
  const search = <form className="search-box" onSubmit={submit} role="search"><SearchIcon size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search hoodies, sweatpants..." aria-label="Search products"/></form>;
  const solid = pathname !== "/" || scrolled;

  return <>
    {banner.enabled && banner.items.length > 0 && <div className={`ticker ${banner.pauseOnHover ? "pausable" : ""}`} style={{ "--ticker-time": `${banner.seconds}s` } as React.CSSProperties} aria-label="Store announcements"><div className="ticker-track">{[0, 1].map(copy => <div key={copy} aria-hidden={copy === 1}>{banner.items.map(item => <span key={item}>{item}<b>+</b></span>)}</div>)}</div></div>}
    <header className={`header ${solid ? "solid" : ""} ${pathname === "/" ? "on-home" : ""}`}>
      <div className="header-row">
        <button className={`burger ${menu ? "open" : ""}`} onClick={() => setMenu(true)} aria-label="Open menu" aria-expanded={menu}><i aria-hidden="true"/><span>Menu</span></button>
        <Link className="logo" href="/" aria-label="elyteelevn home"/>
        <div className="header-actions"><button onClick={() => setMenu(true)} aria-label="Search"><SearchIcon/></button><ThemeToggle/><button onClick={() => setCartOpen(true)} aria-label={`Open cart, ${count} items`}><BagIcon/>{count > 0 && <span>{count}</span>}</button></div>
      </div>
    </header>
    <Menu open={menu} onClose={close} search={search}/>
    <Cart/>
  </>;
}

function Cart() {
  const { lines, setQuantity, cartOpen, setCartOpen } = useStore();
  const { find, deals } = useCatalog();
  const rows = lines.map(line => { const product = find(line.slug)!; return { line, product, price: variantOf(product, line.color, line.size)!.price }; });
  const subtotal = rows.reduce((sum, r) => sum + r.price * r.line.quantity, 0);
  const saving = bundleDiscount(deals, rows.map(r => ({ slug: r.line.slug, price: r.price, quantity: r.line.quantity })));
  const total = subtotal - saving.total;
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
        <div className="cart-footer">{saving.applied.map(a => <div key={a.title}><span>{a.title}{a.sets > 1 ? ` × ${a.sets}` : ""} bundle saving</span><strong>− {formatPrice(a.saving)}</strong></div>)}<div><span>Subtotal</span><strong>{formatPrice(total)}</strong></div><Link className="button wide" href="/checkout" onClick={close}>Check out</Link></div>
      </>}
    </aside>
  </>;
}

export function Quantity({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return <div className="quantity"><button onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Decrease quantity">−</button><span>{value}</span><button onClick={() => onChange(value + 1)} aria-label="Increase quantity">+</button></div>;
}
