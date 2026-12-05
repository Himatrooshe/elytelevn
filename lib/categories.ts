import { asc, count, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, type Tx } from "../db";
import { categories, products } from "../db/schema";
import { UserError } from "./errors";

const name = z.string().trim().min(1, "Enter a category name.").max(60, "Use 60 characters or fewer.");

// Lists every category with its number of products. Categories typed on a product are added here automatically.
export async function listCategories() {
  await db.execute(sql`insert into categories (name) select distinct category from products on conflict do nothing`);
  return db.select({ id: categories.id, name: categories.name, products: count(products.id) })
    .from(categories).leftJoin(products, eq(products.category, categories.name)).groupBy(categories.id).orderBy(asc(categories.name));
}

export async function rememberCategory(tx: Tx, value: string) {
  await tx.insert(categories).values({ name: value }).onConflictDoNothing();
}

const taken = async (tx: Tx, value: string, exceptId?: number) =>
  (await tx.select({ id: categories.id }).from(categories).where(sql`lower(${categories.name}) = lower(${value})`)).some(c => c.id !== exceptId);

export async function addCategory(raw: unknown) {
  const value = name.parse(raw);
  await db.transaction(async tx => {
    if (await taken(tx, value)) throw new UserError("That category already exists.");
    await tx.insert(categories).values({ name: value });
  });
}

export async function renameCategory(id: number, raw: unknown) {
  const value = name.parse(raw);
  await db.transaction(async tx => {
    const [current] = await tx.select().from(categories).where(eq(categories.id, id)).for("update");
    if (!current) throw new UserError("This category no longer exists.");
    if (await taken(tx, value, id)) throw new UserError("Another category already has that name.");
    await tx.update(categories).set({ name: value }).where(eq(categories.id, id));
    await tx.update(products).set({ category: value, updatedAt: new Date() }).where(eq(products.category, current.name));
  });
}

export async function deleteCategory(id: number) {
  await db.transaction(async tx => {
    const [current] = await tx.select().from(categories).where(eq(categories.id, id)).for("update");
    if (!current) return;
    const [used] = await tx.select({ n: count() }).from(products).where(eq(products.category, current.name));
    if (used.n > 0) throw new UserError(`${used.n} ${used.n === 1 ? "product uses" : "products use"} this category. Move ${used.n === 1 ? "it" : "them"} to another category first.`);
    await tx.delete(categories).where(eq(categories.id, id));
  });
}
