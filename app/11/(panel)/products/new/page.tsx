import { listLabels } from "../../../../../lib/labels";
import { listCategories } from "../../../../../lib/categories";
import { requireAdmin } from "../../../../../lib/session";
import { db } from "../../../../../db";
import { products } from "../../../../../db/schema";
import { imageKitFree, SERVER_UPLOAD_MB } from "../../../../../lib/shared";
import { canUploadDirect } from "../../../../../lib/storage";
import { Heading } from "../../../parts";
import { blankProduct } from "../draft";
import { ProductForm } from "../form";

export const metadata = { title: "Add product" };

export default async function NewProduct() {
  await requireAdmin();
  const categories = await listCategories();
  return <><Heading name="Add product" back={["/11/products", "Products"]}/><ProductForm direct={canUploadDirect()} videoMb={canUploadDirect() ? imageKitFree.videoMb : SERVER_UPLOAD_MB} id={null} initial={blankProduct()} categories={categories.map(c => c.name)} labels={(await listLabels()).map(l => l.name)}/></>;
}
