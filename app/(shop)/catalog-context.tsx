"use client";

import { createContext, useContext, useMemo } from "react";
import type { Product } from "./catalog";

const CatalogContext = createContext<Product[]>([]);

export function CatalogProvider({ products, children }: { products: Product[]; children: React.ReactNode }) {
  return <CatalogContext.Provider value={products}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const products = useContext(CatalogContext);
  return useMemo(() => ({
    products,
    categories: [...new Set(products.map(p => p.category))].sort(),
    find: (slug: string) => products.find(p => p.slug === slug),
  }), [products]);
}
