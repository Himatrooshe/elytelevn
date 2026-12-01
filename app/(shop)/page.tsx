import Image from "next/image";
import Link from "next/link";
import { cover } from "./catalog";
import { getCatalog } from "./catalog-server";
import { Lookbook, Newsletter, ProductCard } from "./components";

export default async function Home() {
  const products = await getCatalog();
  const weighed = products.filter(p => p.gsm).sort((a, b) => b.gsm! - a.gsm!).slice(0, 5);
  const categories = [...new Set(products.map(p => p.category))].sort().map(name => {
    const items = products.filter(p => p.category === name);
    return { name, count: items.length, image: cover(items.find(p => p.images.length) ?? items[0]) };
  });
  return <main>
    <section className="hero">
      <Image src="/images/elyteelevn-campaign.png" alt="Two models in oversized black and bone outfits" fill priority sizes="100vw"/>
      <div className="hero-copy"><p className="eyebrow">elyteelevn</p><h1>Built for<br/>your eleven</h1><p>Roomy shapes. Everyday wear.</p></div>
    </section>
    <section className="section">
      <div className="section-head"><div><p className="eyebrow">New drop</p><h2>Latest collection</h2></div><Link className="text-link" href="/shop">Shop the collection</Link></div>
      {products.length ? <div className="grid">{products.slice(0, 8).map(p => <ProductCard key={p.slug} product={p}/>)}</div> : <p className="muted">New products are coming soon.</p>}
    </section>
    {categories.length > 0 && <section className="section">
      <div className="section-head"><div><p className="eyebrow">Categories</p><h2>Shop by type</h2></div></div>
      <div className="types">{categories.map(c => <Link key={c.name} href={`/shop?category=${encodeURIComponent(c.name)}`}>
        <Image src={c.image} alt="" fill sizes="(max-width: 700px) 100vw, 33vw"/>
        <span><strong>{c.name}</strong><small>{c.count} {c.count === 1 ? "product" : "products"}</small></span>
      </Link>)}</div>
    </section>}
    {weighed.length > 1 && <section className="weights">
      <div><p className="eyebrow">Fabric</p><h2>Know the weight</h2><p>GSM means grams per square metre. A higher number is a heavier cloth.</p></div>
      <ol>{weighed.map(p => <li key={p.slug}><Link href={`/product/${p.slug}`}>
        <span>{p.name}<small>{p.fabric}</small></span><strong>{p.gsm}<small> GSM</small></strong>
        <i style={{ width: `${(p.gsm! / weighed[0].gsm!) * 100}%` }}/>
      </Link></li>)}</ol>
    </section>}
    <Lookbook/>
    <Newsletter/>
  </main>;
}
