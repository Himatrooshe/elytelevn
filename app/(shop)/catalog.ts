// Product data as the shop sees it. Safe to use in browser code.
export type Product = {
  slug: string;
  name: string;
  category: string;
  price: number;
  compareAt: number | null;
  description: string;
  fabric: string;
  gsm: number | null;
  fitNotes: string;
  labels: string[];
  sizes: string[];
  images: string[];
  videos: string[];
  colors: { name: string; hex: string; images: string[]; videos: string[] }[];
  variants: { color: string; size: string; price: number; soldOut: boolean }[];
  chart: { columns: string[]; rows: { size: string; values: string[] }[] } | null;
};

export const NO_PHOTO = "/images/no-photo.svg";
export const formatPrice = (price: number) => `Tk ${price.toLocaleString("en-US")}.00`;
export const cover = (product: Product) => product.images[0] ?? NO_PHOTO;
export const variantOf = (product: Product, color: string, size: string) => product.variants.find(v => v.color === color && v.size === size);
export const canBuy = (product: Product, color: string, size: string) => variantOf(product, color, size)?.soldOut === false;
export const inStock = (product: Product) => product.variants.some(v => !v.soldOut);
export const firstChoice = (product: Product) => product.variants.find(v => !v.soldOut) ?? product.variants[0];
