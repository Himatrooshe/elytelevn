import Link from "next/link";
import { requireAdmin } from "../../../../lib/session";
import { defaults, getLanding, type Landing } from "../../../../lib/landing";
import { one, type Search as Params } from "../../../../lib/query";
import { Heading } from "../../parts";
import { canUploadDirect } from "../../../../lib/storage";
import { imageKitFree, SERVER_UPLOAD_MB } from "../../../../lib/shared";
import { desc, eq, isNotNull, and } from "drizzle-orm";
import { db } from "../../../../db";
import { products } from "../../../../db/schema";
import { FoundersForm, SectionForm, WeightsForm, type Field } from "./form";

export const metadata = { title: "Landing page" };

const sections: { id: keyof Landing; label: string; about: string; fields: Field[] }[] = [
  { id: "announcement", label: "Banner above the header", about: "The moving strip at the very top of every page.", fields: [
    { name: "items", label: "Messages", kind: "lines", hint: "One message per line. They scroll one after another." },
    { name: "seconds", label: "Speed", kind: "range", min: 8, max: 120, unit: " s per loop", hint: "Time for the messages to scroll once. A smaller number is faster. About 15 is fast, 40 is calm, 80 is slow." },
  ] },
  { id: "hero", label: "Top photo", about: "The big photo and headline at the top of the home page.", fields: [
    { name: "image", label: "Photo link", kind: "image", hint: "A wide photo works best. It is shown full width." },
    { name: "video", label: "Desktop video", kind: "video", hint: "Shown on computers and tablets. Plays silently on a loop behind the headline. A wide (landscape) video works best. Leave empty to show the photo there. Keep it short and small (about 10 seconds, under 10 MB) so the page loads fast." },
    { name: "mobileVideo", label: "Mobile video", kind: "video", hint: "Shown on phones only. A tall (portrait) video works best. Leave empty to show the photo on phones. Keep it short and small (about 10 seconds, under 6 MB) to save mobile data." },
    { name: "alt", label: "Photo description", kind: "text", hint: "Read aloud for people who cannot see the photo." },
    { name: "eyebrow", label: "Small text above the headline", kind: "text" },
    { name: "title", label: "Headline", kind: "area", hint: "Press Enter to start a new line." },
    { name: "subtitle", label: "Text under the headline", kind: "text" },
  ] },
  { id: "collection", label: "Latest collection", about: "The product grid under the top photo.", fields: [
    { name: "eyebrow", label: "Small text", kind: "text" }, { name: "title", label: "Title", kind: "text" }, { name: "linkLabel", label: "Link text", kind: "text" }
  ] },
  { id: "types", label: "Shop by type", about: "Photo tiles for each product category.", fields: [{ name: "eyebrow", label: "Small text", kind: "text" }, { name: "title", label: "Title", kind: "text" }] },
  { id: "weights", label: "Fabric weight", about: "The Fabric section on the home page: its text and the GSM list.", fields: [
    { name: "eyebrow", label: "Small text", kind: "text" }, { name: "title", label: "Title", kind: "text" }, { name: "text", label: "Explanation", kind: "area" },
  ] },
  { id: "lookbook", label: "Lookbook", about: "The photo wall. It appears when there are at least 4 different photos.", fields: [
    { name: "eyebrow", label: "Title", kind: "text" }, { name: "text", label: "Text under the title", kind: "text" }
  ] },
  { id: "social", label: "Footer: follow links", about: "The Follow column in the footer. Paste the full profile links, one per line.", fields: [{ name: "links", label: "Profile links", kind: "lines", hint: "For example https://www.instagram.com/yourname/ . Leave empty to hide the column." }] },
  { id: "founders", label: "Founders page", about: "The Our founders page, linked from the footer. Photos and text only.", fields: [] },
  { id: "footer", label: "Footer", about: "The text beside the logo at the bottom of every page.", fields: [{ name: "eyebrow", label: "Small text", kind: "text" }, { name: "tagline", label: "Sentence", kind: "text" }] },
];

async function weightProducts() {
  const rows = await db.select({ name: products.name, fabric: products.fabric, gsm: products.gsm }).from(products).where(and(eq(products.status, "active"), isNotNull(products.gsm))).orderBy(desc(products.gsm)).limit(10);
  return rows.map(r => ({ name: r.name, fabric: r.fabric, gsm: r.gsm! }));
}

export default async function LandingPage({ searchParams }: { searchParams: Params }) {
  await requireAdmin();
  const wanted = one((await searchParams).section);
  const current = sections.find(s => s.id === wanted) ?? sections[0];
  const landing = await getLanding();
  return <>
    <Heading name="Landing page"><Link className="button secondary" href="/" target="_blank">View website</Link></Heading>
    <div className="tabs">{sections.map(s => <Link key={s.id} href={`?section=${s.id}`} aria-current={s.id === current.id ? "page" : undefined}>{s.label}</Link>)}</div>
    <p className="muted">{current.about} Only the text and photos change; the design stays the same. Changes appear as soon as you save.</p>
    {current.id === "founders" ? <FoundersForm initial={landing.founders}/> : current.id === "weights" ? <WeightsForm initial={landing.weights} fromProducts={await weightProducts()}/> : <SectionForm key={current.id} section={current.id} fields={current.fields} initial={landing[current.id] as Record<string, unknown>} fallback={defaults[current.id] as Record<string, unknown>} video={{ direct: canUploadDirect(), mb: canUploadDirect() ? imageKitFree.videoMb : SERVER_UPLOAD_MB }}/>}
  </>;
}
