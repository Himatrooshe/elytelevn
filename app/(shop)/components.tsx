"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { canBuy, cover, firstChoice, formatPrice, inStock, variantOf, type Product } from "./catalog";
import { useCatalog } from "./catalog-context";
import { useStore } from "./providers";

export function ProductCard({ product }: { product: Product }) {
  const save = product.compareAt ? product.compareAt - product.price : 0;
  const badge = !inStock(product) ? "Sold out" : save > 0 ? `Save Tk ${save}` : product.labels[0] ?? "";
  return <article className="card"><Link href={`/product/${product.slug}`}>
    <div className="card-media">
      <Image src={cover(product)} alt={product.name} fill sizes="(max-width: 900px) 50vw, 25vw"/>
      {product.images[1] && <Image className="alt" src={product.images[1]} alt="" fill sizes="(max-width: 900px) 50vw, 25vw"/>}
      {badge && <span className="badge">{badge}</span>}
    </div>
    <h3>{product.name}</h3>
    <Price product={product}/>
  </Link></article>;
}

export function Price({ product }: { product: Pick<Product, "price" | "compareAt"> }) {
  return <p className="price">{formatPrice(product.price)}{product.compareAt && <s>{formatPrice(product.compareAt)}</s>}</p>;
}

export function BestSellers() {
  const { products, categories } = useCatalog();
  const [tab, setTab] = useState("All");
  const best = products.filter(p => p.labels.includes("Best seller"));
  const pool = best.length ? best : products;
  const tabs = ["All", ...categories.filter(c => pool.some(p => p.category === c))];
  const list = pool.filter(p => tab === "All" || p.category === tab);
  if (!products.length) return null;
  return <section className="section">
    <div className="section-head"><div><p className="eyebrow">{best.length ? "Most worn" : "The range"}</p><h2>{best.length ? "Best sellers" : "Shop by type"}</h2></div><div className="chips">{tabs.map(item => <button key={item} className={tab === item ? "active" : ""} aria-pressed={tab === item} onClick={() => setTab(item)}>{item}</button>)}</div></div>
    <div className="grid">{list.map(p => <ProductCard key={p.slug} product={p}/>)}</div>
    <Link className="text-link below" href="/shop">Shop all</Link>
  </section>;
}

export function Lookbook() {
  const { products } = useCatalog();
  const [all, setAll] = useState(false);
  const photos = products.flatMap(p => p.images.map(src => ({ src, name: p.name, slug: p.slug })));
  // Shown once there are enough real photos to fill a row.
  if (photos.length < 4) return null;
  return <section className="section">
    <p className="eyebrow">Lookbook</p><p className="muted">Fits, fabric and details, up close.</p>
    <div className="grid lookbook">{photos.slice(0, all ? photos.length : 8).map(photo => <Link className="card-media" key={photo.src} href={`/product/${photo.slug}`}><Image src={photo.src} alt={photo.name} fill sizes="(max-width: 900px) 50vw, 25vw"/></Link>)}</div>
    {!all && photos.length > 8 && <button className="button outline center" onClick={() => setAll(true)}>Show more</button>}
  </section>;
}

export function Newsletter() {
  const [done, setDone] = useState(false);
  const submit = (e: FormEvent) => { e.preventDefault(); setDone(true); };
  return <section className="newsletter">
    <div><p className="eyebrow">Newsletter</p><h2>Stay in the loop</h2><p className="muted">Get an email when the next edition is ready.</p></div>
    {done ? <p role="status">Demo store: sign-ups are not saved yet.</p> : <form onSubmit={submit}><label htmlFor="email" className="eyebrow">Email</label><div><input id="email" type="email" required placeholder="you@example.com"/><button className="button">Sign up</button></div></form>}
  </section>;
}

export function ShopClient() {
  const { products, categories } = useCatalog();
  const params = useSearchParams();
  const requested = params.get("category") ?? "All";
  const query = (params.get("q") ?? "").trim();
  const [category, setCategory] = useState(requested);
  const [stock, setStock] = useState(false);
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [sort, setSort] = useState("Featured");
  useEffect(() => setCategory(requested), [requested, query]);

  const list = products.filter(p =>
    (category === "All" || (category === "Latest" ? products.indexOf(p) < 4 : p.category === category)) &&
    (!query || `${p.name} ${p.category}`.toLowerCase().includes(query.toLowerCase())) &&
    (!stock || inStock(p)) &&
    (!min || p.price >= Number(min)) && (!max || p.price <= Number(max)));
  if (sort === "Price, low to high") list.sort((a, b) => a.price - b.price);
  if (sort === "Price, high to low") list.sort((a, b) => b.price - a.price);
  if (sort === "Alphabetically, A-Z") list.sort((a, b) => a.name.localeCompare(b.name));

  const title = query ? "Search" : category === "All" ? "Products" : category === "Latest" ? "Latest drops" : category;
  const reset = () => { setCategory("All"); setStock(false); setMin(""); setMax(""); };

  return <main className="shop">
    <p className="crumbs"><Link href="/">Home</Link> / <Link href="/shop">Shop</Link> / {title}</p>
    <p className="eyebrow">{list.length} {list.length === 1 ? "product" : "products"}{query && ` for “${query}”`}</p>
    <h1>{title}</h1>
    <div className="chips">{["All", "Latest", ...categories].map(item => <button key={item} className={category === item ? "active" : ""} aria-pressed={category === item} onClick={() => setCategory(item)}>{item === "All" ? "Shop all" : item === "Latest" ? "Latest drops" : item}</button>)}</div>
    <div className="shop-body">
      <details className="filters" open><summary className="eyebrow">Filter</summary>
        <fieldset><legend>Availability</legend><label><input type="checkbox" checked={stock} onChange={e => setStock(e.target.checked)}/> In stock</label></fieldset>
        <fieldset><legend>Price</legend><div><input type="number" min="0" placeholder="৳ From" aria-label="Minimum price" value={min} onChange={e => setMin(e.target.value)}/><span>–</span><input type="number" min="0" placeholder="৳ To" aria-label="Maximum price" value={max} onChange={e => setMax(e.target.value)}/></div></fieldset>
        <button className="text-link" onClick={reset}>Clear all</button>
      </details>
      <div>
        <div className="sort"><span>{list.length} of {products.length} shown</span><label>Sort <select value={sort} onChange={e => setSort(e.target.value)}>{["Featured", "Alphabetically, A-Z", "Price, low to high", "Price, high to low"].map(o => <option key={o}>{o}</option>)}</select></label></div>
        <div className="grid three">{list.map(p => <ProductCard key={p.slug} product={p}/>)}</div>
        {!list.length && <div className="no-results"><p>No products match your filters.</p><Link className="button" href="/shop" onClick={reset}>View all products</Link></div>}
      </div>
    </div>
  </main>;
}

export function Bundle({ slugs, current }: { slugs: string[]; current?: string }) {
  const { add } = useStore();
  const { find } = useCatalog();
  const items = slugs.flatMap(slug => { const p = find(slug); return p && inStock(p) ? [p] : []; });
  const [off, setOff] = useState<string[]>([]);
  const [picks, setPicks] = useState<Record<string, number>>({});
  const chosen = items.filter(p => !off.includes(p.slug)).map(p => {
    const variant = p.variants[picks[p.slug]] ?? firstChoice(p);
    return { product: p, variant };
  }).filter(c => canBuy(c.product, c.variant.color, c.variant.size));
  const total = chosen.reduce((sum, c) => sum + (variantOf(c.product, c.variant.color, c.variant.size)?.price ?? 0), 0);
  if (!items.length) return null;
  return <section className="bundle">
    <div className="bundle-intro"><p className="eyebrow">Complete the fit</p><h2>{current ? "Wear it with" : "Build your fit"}</h2><p>Pick your sizes and add the full fit in one tap.</p></div>
    <div className="bundle-items">{items.map(p => <div key={p.slug}>
      <label className="card-media"><input type="checkbox" checked={!off.includes(p.slug)} onChange={() => setOff(list => list.includes(p.slug) ? list.filter(s => s !== p.slug) : [...list, p.slug])} aria-label={`Include ${p.name}`}/><Image src={cover(p)} alt={p.name} fill sizes="(max-width: 900px) 33vw, 15vw"/></label>
      <Link href={`/product/${p.slug}`}>{p.slug === current ? "This item · " : ""}{p.name}</Link>
      <select aria-label={`Color and size for ${p.name}`} value={picks[p.slug] ?? p.variants.indexOf(firstChoice(p))} onChange={e => setPicks(s => ({ ...s, [p.slug]: Number(e.target.value) }))}>{p.variants.map((v, i) => <option key={`${v.color}-${v.size}`} value={i} disabled={v.soldOut}>{v.color} / {v.size} · {formatPrice(v.price)}</option>)}</select>
    </div>)}</div>
    <div className="bundle-total"><p><span>{chosen.length} items</span><strong>{formatPrice(total)}</strong></p><button className="button wide" disabled={!chosen.length} onClick={() => add(...chosen.map(c => ({ slug: c.product.slug, color: c.variant.color, size: c.variant.size })))}>Add selected to bag</button></div>
  </section>;
}
