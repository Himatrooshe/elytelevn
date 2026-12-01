import type { SizeChart } from "../../../../db/schema";

// Plain data shared by the server pages and the browser form.
export type Draft = {
  name: string; category: string; description: string; price: string; compareAt: string; status: "draft" | "active" | "archived";
  fabric: string; gsm: string; fitNotes: string; labels: string[]; lowStockAt: string; sizes: string[]; sizeChart: SizeChart;
  colors: { id?: number; key: string; name: string; hex: string }[];
  variants: Record<string, { stock: string; loadedStock: number | null; sku: string; price: string }>;
  images: { uploadId: number; url: string; colorKey: string | null }[];
};

export const blankProduct = (): Draft => ({
  name: "", category: "", description: "", price: "", compareAt: "", status: "draft", fabric: "", gsm: "", fitNotes: "", labels: [], lowStockAt: "3",
  sizes: [], sizeChart: { columns: ["Chest (in)", "Length (in)"], rows: {} }, colors: [{ key: "new-1", name: "Black", hex: "#111111" }], variants: {}, images: [],
});
