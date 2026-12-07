import { asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { labels } from "../db/schema";
import { UserError } from "./errors";
import { SAVE_LABEL } from "./shared";

const name = z.string().trim().min(1, "Enter a label.").max(30, "Use 30 characters or fewer.");

// Every label with the number of products that carry it. Labels typed on older products are added automatically.
// The built-in "Save money" label is not stored in the labels table; it is listed first.
export async function listLabels() {
  await db.execute(sql`insert into labels (name) select distinct l from products, unnest(labels) l where lower(l) <> lower(${SAVE_LABEL}) on conflict do nothing`);
  const rows = (await db.select().from(labels).orderBy(asc(labels.id))).filter(r => r.name.toLowerCase() !== SAVE_LABEL.toLowerCase());
  const counts = await db.execute<{ name: string; n: number }>(sql`select l as name, count(*)::int as n from products, unnest(labels) l group by l`);
  return rows.map(r => ({ id: r.id, name: r.name, products: counts.rows.find(c => c.name === r.name)?.n ?? 0 }));
}

const taken = async (value: string, exceptId?: number) => value.toLowerCase() === SAVE_LABEL.toLowerCase() ||
  (await db.select({ id: labels.id }).from(labels).where(sql`lower(${labels.name}) = lower(${value})`)).some(l => l.id !== exceptId);

export async function addLabel(raw: unknown) {
  const value = name.parse(raw);
  if (await taken(value)) throw new UserError("That label already exists.");
  await db.insert(labels).values({ name: value });
}

export async function renameLabel(id: number, raw: unknown) {
  const value = name.parse(raw);
  await db.transaction(async tx => {
    const [current] = await tx.select().from(labels).where(eq(labels.id, id)).for("update");
    if (!current) throw new UserError("This label no longer exists.");
    if (await taken(value, id)) throw new UserError("Another label already has that name.");
    await tx.update(labels).set({ name: value }).where(eq(labels.id, id));
    await tx.execute(sql`update products set labels = array_replace(labels, ${current.name}, ${value}), updated_at = now() where ${current.name} = any(labels)`);
  });
}

// Deleting a label also takes it off every product that has it.
export async function deleteLabel(id: number) {
  await db.transaction(async tx => {
    const [current] = await tx.select().from(labels).where(eq(labels.id, id)).for("update");
    if (!current) return;
    await tx.execute(sql`update products set labels = array_remove(labels, ${current.name}), updated_at = now() where ${current.name} = any(labels)`);
    await tx.delete(labels).where(eq(labels.id, id));
  });
}
