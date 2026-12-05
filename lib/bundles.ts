// A bundle deal: buy one of every product in the set and pay the set price instead of the usual prices.
export type Deal = { title: string; slugs: string[]; price: number };
export type CartLine = { slug: string; price: number; quantity: number };

// How much the bundles take off a cart. Each bundle uses the cheapest matching units, and a unit is used by one bundle only.
export function bundleDiscount(deals: Deal[], lines: CartLine[]) {
  const units = new Map<string, number[]>();
  for (const line of lines) for (let n = 0; n < line.quantity; n++) units.set(line.slug, [...(units.get(line.slug) ?? []), line.price]);
  for (const list of units.values()) list.sort((a, b) => a - b);
  let total = 0;
  const applied: { title: string; sets: number; saving: number }[] = [];
  for (const deal of deals) {
    if (deal.price <= 0 || deal.slugs.length < 2) continue;
    let sets = 0, saving = 0;
    while (deal.slugs.every(slug => (units.get(slug)?.length ?? 0) > 0)) {
      const regular = deal.slugs.reduce((sum, slug) => sum + units.get(slug)!.shift()!, 0);
      sets++;
      saving += Math.max(0, regular - deal.price);
    }
    if (saving > 0) { total += saving; applied.push({ title: deal.title, sets, saving }); }
  }
  return { total, applied };
}
