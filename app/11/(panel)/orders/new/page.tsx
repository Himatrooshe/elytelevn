import { getLanding } from "../../../../../lib/landing";
import { requireAdmin } from "../../../../../lib/session";
import { and, asc, eq, ne } from "drizzle-orm";
import { db } from "../../../../../db";
import { customers, productColors, products, variants } from "../../../../../db/schema";
import { Heading } from "../../../parts";
import { OrderForm } from "./form";

export const metadata = { title: "New order" };

export default async function NewOrder() {
  await requireAdmin();
  const [options, people] = await Promise.all([
    db.select({ id: variants.id, productId: products.id, product: products.name, color: productColors.name, size: variants.size, stock: variants.stock, price: variants.price, base: products.price })
      .from(variants).innerJoin(products, eq(variants.productId, products.id)).innerJoin(productColors, eq(variants.colorId, productColors.id))
      .where(and(ne(products.status, "archived"))).orderBy(asc(products.name), asc(productColors.position), asc(variants.id)),
    db.select({ name: customers.name, phone: customers.phone, email: customers.email, address: customers.address }).from(customers).orderBy(asc(customers.name)).limit(2000),
  ]);
  return <><Heading name="New order" back={["/11/orders", "Orders"]}/><OrderForm fees={(await getLanding()).store} options={options.map(o => ({ ...o, price: o.price ?? o.base }))} customers={people}/></>;
}
