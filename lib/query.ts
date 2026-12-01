import "server-only";
import { notFound } from "next/navigation";

export const PAGE_SIZE = 30;
export type Search = Promise<Record<string, string | string[] | undefined>>;

export const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
export const like = (value: string) => `%${value.replace(/[\\%_]/g, "\\$&")}%`;
export const pageNumber = (value: string) => Math.max(1, Math.min(10000, Math.floor(Number(value)) || 1));

export function parseId(value: string) {
  if (!/^[1-9]\d{0,8}$/.test(value)) notFound();
  return Number(value);
}
