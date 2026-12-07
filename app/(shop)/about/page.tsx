import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = { title: "Our story", description: "elyteelevn (Elyte Elevn) is a streetwear label from Bangladesh making sweatpants, sweatshirts and hoodies with roomy shapes for everyday wear.", alternates: { canonical: "/about" } };
export default function About() {
  return <main>
    <section className="hero short"><Image src="/images/elyteelevn-campaign.png" alt="Two models in oversized black and bone outfits" fill priority sizes="100vw"/><div className="hero-copy"><p className="eyebrow">Our story</p><h1>Built for<br/>your eleven</h1></div></section>
    <section className="story"><h2>Streetwear from Bangladesh.</h2><p>elyteelevn makes sweatpants, sweatshirts and hoodies with roomy shapes for everyday wear.</p><Link className="button" href="/shop">Shop the collection</Link></section>
  </main>;
}
