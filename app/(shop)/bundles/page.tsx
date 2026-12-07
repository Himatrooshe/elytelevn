import type { Metadata } from "next";
import { getLanding } from "../../../lib/landing";
import { snippet } from "../../../lib/seo";
import { DealCard } from "../components";

export async function generateMetadata(): Promise<Metadata> { const { bundles } = await getLanding(); return { title: bundles.title, description: snippet(bundles.text, "Ready-made elyteelevn outfit bundles at a set price."), alternates: { canonical: "/bundles" } }; }

export default async function BundlesPage() {
  const { bundles } = await getLanding();
  return <main className="build-page">
    <section className="build-hero"><div>{bundles.eyebrow && <p className="eyebrow">{bundles.eyebrow}</p>}<h1>{bundles.title}</h1>{bundles.text && <p>{bundles.text}</p>}</div></section>
    <div className="deals">{bundles.items.map((b, i) => <DealCard key={i} title={b.title} text={b.text} slugs={b.slugs} price={b.price}/>)}</div>
  </main>;
}
