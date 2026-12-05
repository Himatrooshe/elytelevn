"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { placeCodOrder } from "../../../lib/checkout";
import { message } from "../../../lib/errors";
import { syncOrder } from "../../../lib/sheets";

export type PlaceResult = { error: string } | { number: string; total: number; method: "cod" | "bkash" | "nagad" };

// Public on purpose: customers do not sign in. lib/checkout.ts validates and rate-limits every request.
export async function placeOrder(input: unknown): Promise<PlaceResult> {
  const list = await headers();
  const ip = list.get("x-real-ip") ?? list.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  try {
    const order = await placeCodOrder(input, ip);
    // Backup and emails run after the customer already has their answer.
    if (!order.repeat) after(() => syncOrder(order.id, { email: true, to: order.email }));
    return { number: order.number, total: order.total, method: order.method };
  } catch (error) { return { error: message(error) }; }
}
