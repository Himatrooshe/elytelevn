import { listCategories } from "../../../../lib/categories";
import { requireAdmin } from "../../../../lib/session";
import { addCategoryAction } from "../../actions";
import { Heading } from "../../parts";
import { ActionForm } from "../../ui";
import { CategoryRow } from "./row";

export const metadata = { title: "Categories" };

export default async function Categories() {
  await requireAdmin();
  const list = await listCategories();
  return <>
    <Heading name="Categories"/>
    <ActionForm action={addCategoryAction} className="card category-add">
      <label>New category<input name="name" maxLength={60} placeholder="Hoodies" required/></label>
      <button className="button">Add category</button>
    </ActionForm>
    <p className="muted small">A category shows on the website once an active product uses it. Renaming changes the name on every product in it. A category with products cannot be deleted.</p>
    {!list.length ? <div className="empty">No categories yet.</div> : <table className="table"><thead><tr><th>Category</th><th>Products</th><th></th></tr></thead><tbody>
      {list.map(c => <CategoryRow key={c.id} id={c.id} name={c.name} products={c.products}/>)}</tbody></table>}
  </>;
}
