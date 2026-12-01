import { requireAdmin } from "../../../../../lib/session";
import { db } from "../../../../../db";
import { products } from "../../../../../db/schema";
import { Heading } from "../../../parts";
import { blankProduct } from "../draft";
import { ProductForm } from "../form";

export const metadata = { title: "Add product" };

export default async function NewProduct() {
  await requireAdmin();
  const categories = await db.selectDistinct({ name: products.category }).from(products);
  return <><Heading name="Add product" back={["/11/products", "Products"]}/><ProductForm id={null} initial={blankProduct()} categories={categories.map(c => c.name)}/></>;
}
