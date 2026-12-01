import { saveCustomerAction } from "../../actions";
import { ActionForm, Submit } from "../../ui";

type Values = { name: string; phone: string; email: string; address: string; notes: string };

export function CustomerForm({ id, values }: { id: number | null; values?: Values }) {
  return <ActionForm action={saveCustomerAction.bind(null, id)} className="card"><h2>Details</h2>
    <div className="fields">
      <label>Name<input name="name" required defaultValue={values?.name}/></label>
      <label>Phone<input name="phone" type="tel" required defaultValue={values?.phone} placeholder="01XXXXXXXXX"/></label>
    </div>
    <label>Email (optional)<input name="email" type="email" defaultValue={values?.email}/></label>
    <label>Address<textarea name="address" rows={2} defaultValue={values?.address}/></label>
    <label>Private notes<textarea name="notes" rows={3} defaultValue={values?.notes}/></label>
    <Submit>{id ? "Save changes" : "Add customer"}</Submit>
  </ActionForm>;
}
