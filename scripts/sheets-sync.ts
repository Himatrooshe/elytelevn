import { asc } from "drizzle-orm";
import { db, pool } from "../db";
import { customers, orders } from "../db/schema";
import { sheetsEnabled, syncCustomer, syncOrder } from "../lib/sheets";

// Copies everything to the Google Sheet. Safe to run again; rows are updated, and no emails are sent.
async function main() {
  if (!sheetsEnabled()) throw new Error("Set SHEETS_WEBHOOK_URL and SHEETS_WEBHOOK_SECRET in .env.local first.");
  let failed = 0;
  for (const { id } of await db.select({ id: customers.id }).from(customers).orderBy(asc(customers.id))) if (!(await syncCustomer(id))?.ok) failed++;
  for (const { id } of await db.select({ id: orders.id }).from(orders).orderBy(asc(orders.id))) if (!(await syncOrder(id))?.ok) failed++;
  if (failed) throw new Error(`${failed} records failed. See the messages above.`);
  console.log("Google Sheet is up to date.");
}

main().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => pool.end());
