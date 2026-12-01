"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { db } from "../../db";
import { customers, orders } from "../../db/schema";
import { message, UserError } from "../../lib/errors";
import { verifyLogin } from "../../lib/login";
import { changePayment, changeStatus, createOrder, customerInput, deleteOrder } from "../../lib/orders";
import { deleteProduct, saveProduct } from "../../lib/products";
import { createSession, destroySession, requireAdmin } from "../../lib/session";
import { syncCustomer, syncOrder } from "../../lib/sheets";

export type State = { error?: string; ok?: string };

// Every action below is reachable by direct request, so each one checks the session.
async function guarded(work: () => Promise<State | void>): Promise<State> {
  await requireAdmin();
  try {
    const result = await work();
    revalidatePath("/11", "layout");
    return result ?? { ok: "Saved." };
  } catch (error) { return { error: message(error) }; }
}

export async function login(_: State, form: FormData): Promise<State> {
  const list = await headers();
  const ip = list.get("x-real-ip") ?? list.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  try {
    const result = await verifyLogin(String(form.get("username") ?? ""), String(form.get("password") ?? ""), ip);
    if ("error" in result) return result;
    await createSession(result.adminId);
  } catch (error) { return { error: message(error) }; }
  redirect("/11/orders");
}

export async function logout() {
  await destroySession();
  redirect("/11/login");
}

export async function saveProductAction(id: number | null, input: unknown): Promise<State> {
  let saved = 0;
  const state = await guarded(async () => { saved = await saveProduct(id, input); });
  if (state.error) return state;
  redirect(`/11/products/${saved}?saved=${Date.now()}`);
}

export async function deleteProductAction(id: number): Promise<State> {
  const state = await guarded(() => deleteProduct(id));
  if (state.error) return state;
  redirect("/11/products");
}

export async function createOrderAction(input: unknown): Promise<State> {
  let id = 0;
  const state = await guarded(async () => { id = await createOrder(input); });
  if (state.error) return state;
  // Runs after the page responds, so Google being slow never delays the order.
  after(() => syncOrder(id, { email: true }));
  redirect(`/11/orders/${id}`);
}

export async function statusAction(id: number, status: string) { return guarded(async () => { await changeStatus(id, status); after(() => syncOrder(id)); }); }
export async function paymentAction(id: number, status: string) { return guarded(async () => { await changePayment(id, status); after(() => syncOrder(id)); }); }

export async function orderNotesAction(id: number, _: State, form: FormData) {
  return guarded(async () => {
    await db.update(orders).set({ notes: String(form.get("notes") ?? "").trim().slice(0, 2000) }).where(eq(orders.id, id));
    after(() => syncOrder(id));
  });
}

export async function deleteOrderAction(id: number): Promise<State> {
  const state = await guarded(() => deleteOrder(id));
  if (state.error) return state;
  redirect("/11/orders");
}

export async function saveCustomerAction(id: number | null, _: State, form: FormData): Promise<State> {
  let saved = id ?? 0;
  const state = await guarded(async () => {
    const input = customerInput.parse(Object.fromEntries(["name", "phone", "email", "address", "notes"].map(k => [k, String(form.get(k) ?? "")])));
    const [taken] = await db.select({ id: customers.id }).from(customers).where(and(eq(customers.phone, input.phone), id ? ne(customers.id, id) : undefined));
    if (taken) throw new UserError("Another customer already uses this phone number.");
    if (id) await db.update(customers).set(input).where(eq(customers.id, id));
    else saved = (await db.insert(customers).values(input).returning({ id: customers.id }))[0].id;
    const customerId = saved;
    after(() => syncCustomer(customerId));
  });
  if (!state.error && !id) redirect(`/11/customers/${saved}`);
  return state;
}

export async function deleteCustomerAction(id: number): Promise<State> {
  const state = await guarded(async () => {
    const [order] = await db.select({ id: orders.id }).from(orders).where(eq(orders.customerId, id)).limit(1);
    if (order) throw new UserError("This customer has orders, so they can't be deleted.");
    await db.delete(customers).where(eq(customers.id, id));
  });
  if (state.error) return state;
  redirect("/11/customers");
}
