import { eq } from "drizzle-orm";
import { cache } from "react";
import { z } from "zod";
import { db } from "../db";
import { siteSettings } from "../db/schema";

const text = (max: number) => z.string().trim().max(max);
// Links may stay inside the shop ("/shop") or go to another website.
const link = z.string().trim().max(300).refine(v => v === "" || /^(\/(?!\/)|https?:\/\/)/.test(v), "Links must start with / or https://");
// A video link: an uploaded MP4 or WebM file, or empty for none.
const video = z.union([z.literal(""), z.string().trim().max(500).refine(v => /^(\/(?!\/)|https:\/\/)[^\s]+\.(mp4|webm)(\?[^\s]*)?$/i.test(v), "Upload an MP4 or WebM video, or paste a link that ends in .mp4 or .webm.")]);
const image = z.string().trim().max(500).refine(v => /^(\/|https:\/\/)/.test(v) && !v.startsWith("//"), "Upload a photo or paste a link that starts with / or https://");

export const sectionIds = ["hero", "collection", "types", "weights", "lookbook"] as const;
export type SectionId = typeof sectionIds[number];

// A mobile-wallet method that customers can pay in advance with. Customers send the money themselves and give the transaction ID.
const methodSchema = () => z.object({
  enabled: z.boolean(),
  number: z.union([z.literal(""), z.string().trim().regex(/^01[3-9]\d{8}$/, "Enter the wallet number as 11 digits, like 01712345678.")]),
  kind: z.enum(["send-money", "payment", "cash-out"]),
  logo: z.union([z.literal(""), image]),
  qr: z.union([z.literal(""), image]),
  note: text(300),
}).refine(m => !m.enabled || m.number !== "", { message: "Enter the number before turning this method on.", path: ["number"] });

export const schemas = {
  announcement: z.object({
    enabled: z.boolean(),
    items: z.array(text(120).min(1)).min(1, "Add at least one message.").max(12),
    seconds: z.number().int().min(8, "Use 8 seconds or more.").max(240, "Use 240 seconds or less."),
    pauseOnHover: z.boolean(),
  }),
  hero: z.object({ image, video, mobileVideo: video, alt: text(200), eyebrow: text(60), title: text(120).min(1, "Enter a headline."), subtitle: text(200), buttonLabel: text(40), buttonHref: link }),
  collection: z.object({ enabled: z.boolean(), eyebrow: text(60), title: text(80).min(1, "Enter a title."), linkLabel: text(40), count: z.number().int().min(1).max(24) }),
  types: z.object({ enabled: z.boolean(), eyebrow: text(60), title: text(80).min(1, "Enter a title.") }),
  weights: z.object({
    enabled: z.boolean(), eyebrow: text(60), title: text(80).min(1, "Enter a title."), text: text(400), count: z.number().int().min(2).max(10),
    // Your own list. When it is empty, the heaviest products are listed automatically.
    items: z.array(z.object({ name: text(80).min(1, "Every row needs a name."), fabric: text(80), gsm: z.number({ error: "Enter the GSM as a number." }).int().min(1, "GSM must be at least 1.").max(2000, "GSM must be 2000 or less.") })).max(10, "Use 10 rows or fewer."),
  }),
  lookbook: z.object({ enabled: z.boolean(), eyebrow: text(60), text: text(200), first: z.number().int().min(4).max(40) }),
  footer: z.object({ eyebrow: text(60), tagline: text(200) }),
  store: z.object({
    feeDhaka: z.number().int().min(0).max(5000), feeOutside: z.number().int().min(0).max(5000), freeOver: z.number().int().min(0).max(1_000_000),
    shopName: text(60).min(1, "Enter your shop name."), country: text(60), reportDays: z.number().int().min(1).max(365), maxPerItem: z.number().int().min(1).max(100),
    phone: text(30), email: z.union([z.literal(""), z.email("Enter a valid email address.")]), instagram: z.union([z.literal(""), z.string().trim().max(300).regex(/^https:\/\/[^\s]+$/, "The Instagram link must start with https://")]), returns: text(40000),
  }),
  build: z.object({
    eyebrow: text(60), title: text(80).min(1, "Enter a title."), text: text(300), button: text(40).min(1, "Enter the button text."),
    // Bundles you build yourself. With none, one bundle is made automatically from your categories.
    bundles: z.array(z.object({ eyebrow: text(60), title: text(80).min(1, "Every bundle needs a title."), text: text(200), slugs: z.array(z.string().max(200)).min(2, "Pick at least 2 products for each bundle.").max(6, "Use 6 products or fewer in a bundle.") })).max(6, "Use 6 bundles or fewer."),
  }),
  bundles: z.object({
    eyebrow: text(60), title: text(80).min(1, "Enter a title."), text: text(300),
    // Ready-made sets. A price above 0 is the price when a customer buys every product in the set together.
    items: z.array(z.object({ title: text(80).min(1, "Every bundle needs a name."), text: text(300), slugs: z.array(z.string().max(200)).min(2, "Pick at least 2 products for each bundle.").max(6, "Use 6 products or fewer in a bundle."), price: z.number().int().min(0).max(1_000_000) })).max(12, "Use 12 bundles or fewer."),
  }),
  payments: z.object({
    instructions: text(600),
    bkash: methodSchema(), nagad: methodSchema(),
  }),
  policies: z.object({
    items: z.array(z.object({ title: text(80).min(1, "Every page needs a title."), slug: z.string().regex(/^[a-z0-9-]{1,60}$/, "Use a simple title."), body: text(40000) })).max(12, "Use 12 pages or fewer.")
      .refine(list => new Set(list.map(i => i.slug)).size === list.length, "Two pages have the same title. Make each title different."),
  }),
  social: z.object({ links: z.array(z.string().trim().max(300).refine(v => /^https:\/\/[^\s]+$/.test(v), "Each link must start with https://")).max(6, "Use 6 links or fewer.") }),
  founders: z.object({
    eyebrow: text(60), title: text(80).min(1, "Enter a title."), intro: text(500),
    people: z.array(z.object({ name: text(80).min(1, "Every founder needs a name."), role: text(80), bio: text(2000), image: z.union([z.literal(""), image]), links: z.array(z.string().trim().max(300).refine(v => /^https:\/\/[^\s]+$/.test(v), "Each social link must start with https://")).max(8, "Use 8 links or fewer for each founder.").default([]) })).max(6, "Use 6 founders or fewer."),
  }),
  order: z.object({ sections: z.array(z.enum(sectionIds)).length(sectionIds.length, "Each section must appear once.").refine(list => new Set(list).size === list.length, "Each section must appear once.") }),
};
export type Landing = { [K in keyof typeof schemas]: z.infer<typeof schemas[K]> };
export type LandingKey = keyof Landing;

export const defaults: Landing = {
  announcement: { enabled: true, items: ["Latest drop is live", "Sweatpants, sweatshirts and hoodies", "Roomy shapes for everyday wear"], seconds: 40, pauseOnHover: true },
  hero: { image: "/images/elyteelevn-campaign.png", video: "", mobileVideo: "", alt: "Two models in oversized black and bone outfits", eyebrow: "elyteelevn", title: "Built for\nyour eleven", subtitle: "Roomy shapes. Everyday wear.", buttonLabel: "", buttonHref: "/shop" },
  collection: { enabled: true, eyebrow: "New drop", title: "Latest collection", linkLabel: "Shop the collection", count: 8 },
  types: { enabled: true, eyebrow: "Categories", title: "Shop by type" },
  weights: { enabled: true, eyebrow: "Fabric", title: "Know the weight", text: "GSM means grams per square metre. A higher number is a heavier cloth.", count: 5, items: [] },
  lookbook: { enabled: true, eyebrow: "Lookbook", text: "Fits, fabric and details, up close.", first: 8 },
  footer: { eyebrow: "Made to move", tagline: "Everyday streetwear from Bangladesh." },
  store: { feeDhaka: 70, feeOutside: 130, freeOver: 0, shopName: "Elyte Elevn", country: "Bangladesh", reportDays: 7, maxPerItem: 10, phone: "", email: "", instagram: "", returns: "" },
  build: { eyebrow: "Bundles", title: "Build your fit", text: "Pick a size for each piece and add the whole look at once.", button: "Add selected to bag", bundles: [] },
  bundles: { eyebrow: "Save more", title: "Bundles", text: "Buy the whole set together.", items: [] },
  payments: { instructions: "Send the full amount, then enter your number and the transaction ID below. We confirm your order once we see the payment.", bkash: { enabled: false, number: "", kind: "send-money", logo: "", qr: "", note: "" }, nagad: { enabled: false, number: "", kind: "send-money", logo: "", qr: "", note: "" } },
  policies: { items: [] },
  social: { links: ["https://www.instagram.com/elyteelevn/"] },
  founders: { eyebrow: "The team", title: "Our founders", intro: "", people: [] },
  order: { sections: [...sectionIds] },
};

// Reads the saved content. A missing table, missing value or bad value falls back to the defaults, so the shop never breaks.
export const getLanding = cache(async (): Promise<Landing> => {
  let saved: Record<string, unknown> = {};
  try {
    const [row] = await db.select().from(siteSettings).where(eq(siteSettings.key, "landing")).limit(1);
    if (row && typeof row.value === "object" && row.value) saved = row.value as Record<string, unknown>;
  } catch (error) { console.error("Could not read the landing page settings", error); }
  const out = { ...defaults } as Record<string, unknown>;
  for (const key of Object.keys(schemas) as LandingKey[]) {
    const merged = { ...defaults[key], ...(saved[key] as object | undefined) };
    const parsed = schemas[key].safeParse(merged);
    out[key] = parsed.success ? parsed.data : defaults[key];
  }
  return out as Landing;
});

export async function saveLanding<K extends LandingKey>(key: K, raw: unknown) {
  const current = await getLanding();
  // Only the fields sent are changed; the rest keep their saved values.
  const value = schemas[key].parse({ ...current[key], ...(raw as object) });
  const next = { ...current, [key]: value };
  await db.insert(siteSettings).values({ key: "landing", value: next }).onConflictDoUpdate({ target: siteSettings.key, set: { value: next, updatedAt: new Date() } });
}
