// Types and helpers safe to use in both server and browser code.
export const orderStatuses = ["pending", "confirmed", "packed", "shipped", "delivered", "cancelled", "returned"] as const;
export type OrderStatus = (typeof orderStatuses)[number];

export const nextStatuses: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["packed", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: ["returned"],
  cancelled: ["pending"],
  returned: [],
};
// Orders in these states hold no stock.
export const releasesStock = (status: OrderStatus) => status === "cancelled" || status === "returned";

export const paymentStatuses = ["unpaid", "paid", "refunded"] as const;
export type PaymentStatus = (typeof paymentStatuses)[number];

export const paymentMethods = { cod: "Cash on delivery", bkash: "bKash", nagad: "Nagad", bank: "Bank transfer" } as const;
export const sources = { website: "Website", instagram: "Instagram", facebook: "Facebook", phone: "Phone", other: "Other" } as const;
// Delivery charge in taka for each area.
// The delivery charge for an order. Free once the products add up to the free-delivery amount (0 means never free).
export type Fees = { feeDhaka: number; feeOutside: number; freeOver: number };
export const feeFor = (fees: Fees, area: "dhaka" | "outside", subtotal: number) => fees.freeOver > 0 && subtotal >= fees.freeOver ? 0 : area === "dhaka" ? fees.feeDhaka : fees.feeOutside;
export const areas = { dhaka: "Inside Dhaka", outside: "Outside Dhaka" } as const;
export const productStatuses = ["draft", "active", "archived"] as const;

export const taka = (value: number) => `Tk ${value.toLocaleString("en-US")}`;
export const orderNumber = (id: number) => `E11-${1000 + id}`;
export const title = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
export const date = (value: Date) => value.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });
export const dateTime = (value: Date) => value.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Dhaka" });

// Bangladeshi numbers are stored as 01XXXXXXXXX so one person is not saved twice.
export function normalizePhone(input: string) {
  const digits = input.replace(/\D/g, "");
  return digits.startsWith("8801") ? digits.slice(2) : digits;
}

// ImageKit free plan, from https://imagekit.io/plans (checked December 2026).
export const imageKitFree = { photoMb: 25, videoMb: 100, storageGb: 3, bandwidthGb: 20, videoUnits: 500 } as const;
// Files sent through our own server. Vercel rejects requests above about 4.5 MB.
export const SERVER_UPLOAD_MB = 4;

export const isVideo = (url: string) => /\.(mp4|webm)$/i.test(url.split("?")[0]);
// The original file is served, so playing a video does not spend ImageKit video processing units.
export const videoUrl = (url: string) => url.startsWith("https://ik.imagekit.io/") ? `${url}?tr=orig-true` : url;

export const imageUrl = (url: string, width: number) => url.startsWith("https://ik.imagekit.io/") ? `${url}?tr=w-${width}` : url;

// Turns a page title into the last part of its web address.
export const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "page";

// Built-in label. On product photos it shows how much the customer saves, such as "Save Tk 300".
export const SAVE_LABEL = "Save money";
export const saveAmount = (p: { price: number; compareAt: number | null }) => p.compareAt && p.compareAt > p.price ? p.compareAt - p.price : 0;
export const labelText = (label: string, p: { price: number; compareAt: number | null }) =>
  label.toLowerCase() === SAVE_LABEL.toLowerCase() ? (saveAmount(p) ? `Save ${taka(saveAmount(p))}` : "") : label;
