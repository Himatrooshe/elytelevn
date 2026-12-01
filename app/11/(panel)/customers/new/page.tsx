import { requireAdmin } from "../../../../../lib/session";
import { Heading } from "../../../parts";
import { CustomerForm } from "../form";

export const metadata = { title: "Add customer" };
export default async function NewCustomer() {
  await requireAdmin();
  return <><Heading name="Add customer" back={["/11/customers", "Customers"]}/><div className="narrow"><CustomerForm id={null}/></div></>; }
