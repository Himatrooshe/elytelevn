"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { canBuy, cover, firstChoice, formatPrice, NO_PHOTO, variantOf, type Product } from "../../catalog";
import { videoUrl } from "../../../../lib/shared";
import { useCatalog } from "../../catalog-context";
import { Bundle, Price, ProductCard } from "../../components";
import { Quantity } from "../../header";
import { useStore } from "../../providers";
import { Reviews } from "../../reviews";
import { PhotoPreview } from "./preview";

export function ProductView({ product }: { product: Product }) {
  const { add, setCartOpen } = useStore();
  const router = useRouter();
  const { products } = useCatalog();
  const start = firstChoice(product);
  const [color, setColor] = useState(start?.color ?? "");
  const [size, setSize] = useState(start?.size ?? "");
  const [quantity, setQuantity] = useState(1);
  const [sticky, setSticky] = useState(false);
  // The photo shown large over the page, or null when the preview is closed.
  const [preview, setPreview] = useState<number | null>(null);
  const buy = useRef<HTMLDivElement>(null);
  const available = canBuy(product, color, size);
  const price = variantOf(product, color, size)?.price ?? product.price;
  const selected = product.colors.find(c => c.name === color);
  const photos = selected?.images.length ? selected.images : product.images;
  const videos = selected?.videos ?? product.videos;
  const gallery = photos.length || videos.length ? photos : [NO_PHOTO];
  const addToCart = () => add({ slug: product.slug, color, size, quantity });
  const buyNow = () => { addToCart(); setCartOpen(false); router.push("/checkout"); };
  // One product from each other category completes the outfit.
  const partners = [...new Map(products.filter(p => p.category !== product.category).map(p => [p.category, p.slug])).values()].slice(0, 2);
  const pickColor = (next: string) => { setColor(next); if (!canBuy(product, next, size)) setSize(product.variants.find(v => v.color === next && !v.soldOut)?.size ?? size); };

  useEffect(() => {
    const onScroll = () => setSticky((buy.current?.getBoundingClientRect().bottom ?? 1) < 0);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return <main>
    <div className="product">
      <div className={`gallery ${gallery.length + videos.length === 1 ? "single" : ""}`}>
        {gallery.map((src, i) => src === NO_PHOTO
          ? <div className="card-media" key={src}><Image src={src} alt={`${product.name}, no photo yet`} fill priority sizes="(max-width: 900px) 90vw, 35vw"/></div>
          : <button type="button" className="card-media zoomable" key={src} onClick={() => setPreview(i)} aria-label={`Enlarge ${product.name}, view ${i + 1}`}><Image src={src} alt={`${product.name}, view ${i + 1}`} fill priority={i === 0} sizes="(max-width: 900px) 90vw, 35vw"/></button>)}
        {videos.map((src, i) => <div className="card-media" key={src}><video src={`${videoUrl(src)}#t=0.1`} aria-label={`${product.name}, video ${i + 1}`} controls muted loop playsInline preload="metadata"/></div>)}
      </div>
      <PhotoPreview key={gallery.join()} photos={gallery.filter(src => src !== NO_PHOTO)} index={preview} name={product.name} onChange={setPreview} onClose={() => setPreview(null)}/>
      <div className="info">
        <h1>{product.name}</h1>
        <Price product={{ ...product, price, compareAt: product.compareAt && product.compareAt > price ? product.compareAt : null }}/>
        <p className="label">Color: {color}</p>
        <div className="swatches">{product.colors.map(c => <button key={c.name} style={{ background: c.hex }} className={color === c.name ? "active" : ""} aria-pressed={color === c.name} aria-label={c.name} title={c.name} onClick={() => pickColor(c.name)}/>)}</div>
        <p className="label">Size</p>
        <div className="sizes">{product.sizes.map(s => <button key={s} className={size === s ? "active" : ""} aria-pressed={size === s} disabled={!canBuy(product, color, s)} onClick={() => setSize(s)}>{s}</button>)}</div>
        <p className={available ? "stock" : "stock out"}>{available ? "In stock" : "Sold out"}</p>
        {product.chart && <div className="size-guide"><p className="eyebrow">Size guide</p><div className="table-scroll" tabIndex={0} role="region" aria-label="Size chart"><table>
          <thead><tr><th>Size</th>{product.chart.columns.map(c => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>{product.chart.rows.map(r => <tr key={r.size} className={r.size === size ? "active" : ""}><th>{r.size}</th>{r.values.map((v, i) => <td key={i}>{v || "—"}</td>)}</tr>)}</tbody>
        </table></div></div>}
        <div ref={buy}>
          <div className="buy-row"><Quantity value={quantity} onChange={setQuantity}/><button className="button" disabled={!available} onClick={addToCart}>Add to cart</button></div>
          <button className="button outline wide" disabled={!available} onClick={buyNow}>Buy now</button>
        </div>
        <details open><summary>Details &amp; fabric</summary><p>{product.description}</p>{product.fabric && <p>Fabric: {product.fabric}</p>}</details>
        {product.fitNotes && <details><summary>Size &amp; fit</summary><p>{product.fitNotes}</p></details>}
      </div>
    </div>
    {partners.length > 0 && <Bundle slugs={[...partners, product.slug]} current={product.slug}/>}
    <Reviews/>
    <section className="section"><h2>You might like</h2><div className="grid">{products.filter(p => p.slug !== product.slug).slice(0, 4).map(p => <ProductCard key={p.slug} product={p}/>)}</div></section>
    {sticky && <div className="sticky-buy"><Image src={gallery[0] ?? cover(product)} alt="" width={40} height={50}/><div><strong>{product.name}</strong><span>{color} / {size}</span></div><p className="price">{formatPrice(price)}</p><button className="button" disabled={!available} onClick={addToCart}>Add to cart</button></div>}
  </main>;
}
