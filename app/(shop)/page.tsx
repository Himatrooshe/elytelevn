import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getLanding } from "../../lib/landing";
import { videoUrl } from "../../lib/shared";

// Screens this wide or narrower count as phones for the top video. Keep in step with .hero-video in globals.css.
const mobileWidth = 700;
const videoType = (url: string) => /\.webm(\?|$)/i.test(url) ? "video/webm" : "video/mp4";
import { cover } from "./catalog";
import { getCatalog } from "./catalog-server";
import { Lookbook, ProductCard } from "./components";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const [products, landing] = await Promise.all([getCatalog(), getLanding()]);
  const { hero, collection, types, weights, lookbook } = landing;
  const automatic = products.filter(p => p.gsm).sort((a, b) => b.gsm! - a.gsm!).slice(0, weights.count).map(p => ({ name: p.name, fabric: p.fabric, gsm: p.gsm!, slug: p.slug }));
  // Rows typed in the admin replace the automatic list. A row that matches a product name links to that product.
  const weighed = weights.items.length ? weights.items.map(i => ({ ...i, slug: products.find(p => p.name.toLowerCase() === i.name.toLowerCase())?.slug })) : automatic;
  const heaviest = Math.max(...weighed.map(w => w.gsm), 1);
  const categories = [...new Set(products.map(p => p.category))].sort().map(name => {
    const items = products.filter(p => p.category === name);
    return { name, count: items.length, image: cover(items.find(p => p.images.length) ?? items[0]) };
  });
  const parts = {
    hero: <section className="hero" key="hero">
      <Image src={hero.image} alt={hero.alt} fill priority sizes="100vw"/>
      {/* Phones get the mobile video and larger screens the desktop one. Each device downloads only its own video; a device without one keeps the photo. */}
      {(hero.video || hero.mobileVideo) && <video className={`hero-video${!hero.mobileVideo ? " desktop-only" : !hero.video ? " mobile-only" : ""}`} autoPlay muted loop playsInline preload="auto" aria-hidden="true">
        {hero.mobileVideo && <source src={videoUrl(hero.mobileVideo)} media={`(max-width: ${mobileWidth}px)`} type={videoType(hero.mobileVideo)}/>}
        {hero.video && <source src={videoUrl(hero.video)} media={`(min-width: ${mobileWidth + 1}px)`} type={videoType(hero.video)}/>}
      </video>}
      <div className="hero-copy">
        {hero.eyebrow && <p className="eyebrow">{hero.eyebrow}</p>}
        <h1>{hero.title.split("\n").map((line, i) => <span key={i}>{i > 0 && <br/>}{line}</span>)}</h1>
        {hero.subtitle && <p>{hero.subtitle}</p>}
        {hero.buttonLabel && hero.buttonHref && <Link className="button" href={hero.buttonHref}>{hero.buttonLabel}</Link>}
      </div>
    </section>,
    collection: collection.enabled && <section className="section" key="collection">
      <div className="section-head"><div>{collection.eyebrow && <p className="eyebrow">{collection.eyebrow}</p>}<h2>{collection.title}</h2></div>{collection.linkLabel && <Link className="text-link" href="/shop">{collection.linkLabel}</Link>}</div>
      {products.length ? <div className="grid">{products.slice(0, collection.count).map(p => <ProductCard key={p.slug} product={p}/>)}</div> : <p className="muted">New products are coming soon.</p>}
    </section>,
    types: types.enabled && categories.length > 0 && <section className="section" key="types">
      <div className="section-head"><div>{types.eyebrow && <p className="eyebrow">{types.eyebrow}</p>}<h2>{types.title}</h2></div></div>
      <div className="types">{categories.map(c => <Link key={c.name} href={`/shop?category=${encodeURIComponent(c.name)}`}>
        <Image src={c.image} alt="" fill sizes="(max-width: 700px) 100vw, 33vw"/>
        <span><strong>{c.name}</strong><small>{c.count} {c.count === 1 ? "product" : "products"}</small></span>
      </Link>)}</div>
    </section>,
    weights: weights.enabled && (weights.items.length > 0 || weighed.length > 1) && <section className="weights" key="weights">
      <div>{weights.eyebrow && <p className="eyebrow">{weights.eyebrow}</p>}<h2>{weights.title}</h2>{weights.text && <p>{weights.text}</p>}</div>
      <ol>{weighed.map(w => <li key={w.name}>{(w.slug ? (kids: React.ReactNode) => <Link href={`/product/${w.slug}`}>{kids}</Link> : (kids: React.ReactNode) => <div className="weight-row">{kids}</div>)(<>
        <span>{w.name}{w.fabric && <small>{w.fabric}</small>}</span><strong>{w.gsm}<small> GSM</small></strong>
        <i style={{ width: `${(w.gsm / heaviest) * 100}%` }}/>
      </>)}</li>)}</ol>
    </section>,
    lookbook: lookbook.enabled && <Lookbook key="lookbook" title={lookbook.eyebrow} text={lookbook.text} first={lookbook.first}/>,
  };
  return <main>{landing.order.sections.map(id => parts[id])}</main>;
}
