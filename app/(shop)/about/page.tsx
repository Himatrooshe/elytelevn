import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = { title: "Our story" };
export default function About() {
  return <main>
    <section className="hero short"><Image src="/images/elyteelevn-campaign.png" alt="The elyteelevn campaign" fill priority sizes="100vw"/><div className="hero-copy"><p className="eyebrow">Our story</p><h1>A study in<br/>daily form</h1></div></section>
    <section className="story"><h2>We make restrained clothing with a useful point of view.</h2><p>Based in Bangladesh, elyteelevn explores how proportion, texture and utility change the way a daily uniform feels.</p><p>We work in small editions, so we can focus on fabric, construction and the details that stay relevant after the season moves on.</p><Link className="button" href="/shop">Shop the collection</Link></section>
  </main>;
}
