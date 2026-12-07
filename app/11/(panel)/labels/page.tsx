import { listLabels } from "../../../../lib/labels";
import { requireAdmin } from "../../../../lib/session";
import { addLabelAction } from "../../actions";
import { Heading } from "../../parts";
import { ActionForm } from "../../ui";
import { LabelRow } from "./row";

export const metadata = { title: "Labels" };

export default async function Labels() {
  await requireAdmin();
  const list = await listLabels();
  return <>
    <Heading name="Labels"/>
    <ActionForm action={addLabelAction} className="card category-add">
      <label>New label<input name="name" maxLength={30} placeholder="Eid special" required/></label>
      <button className="button">Add label</button>
    </ActionForm>
    <p className="muted small">The built-in “Save money” label is always available on products. It shows how much the customer saves, such as “Save Tk 300”, using the product’s original price minus its selling price.</p>
    <p className="muted small">Labels are the small tags on product photos. Pick them on each product. If a product has several, the first one picked is shown. Renaming changes it on every product that has it. Deleting also removes it from those products.</p>
    {!list.length ? <div className="empty">No labels yet.</div> : <table className="table"><thead><tr><th>Label</th><th>Products</th><th></th></tr></thead><tbody>
      {list.map(l => <LabelRow key={l.id} id={l.id} name={l.name} products={l.products}/>)}</tbody></table>}
  </>;
}
