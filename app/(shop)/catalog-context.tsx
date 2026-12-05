"use client";

import { createContext, useContext, useMemo } from "react";
import type { Deal } from "../../lib/bundles";
import type { Product } from "./catalog";

const CatalogContext = createContext<{ products: Product[]; deals: Deal[] }>({ products: [], deals: [] });

export function CatalogProvider({ products, deals = [], children }: { products: Product[]; deals?: Deal[]; children: React.ReactNode }) {
  const value = useMemo(() => ({ products, deals }), [products, deals]);
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const { products, deals } = useContext(CatalogContext);
  return useMemo(() => ({
    products,
    deals,
    categories: [...new Set(products.map(p => p.category))].sort(),
    find: (slug: string) => products.find(p => p.slug === slug),
  }), [products, deals]);
}
