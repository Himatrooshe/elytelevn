"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { canBuy } from "./catalog";
import { useCatalog } from "./catalog-context";

export type CartLine = { slug: string; color: string; size: string; quantity: number };
type Item = Omit<CartLine, "quantity"> & { quantity?: number };
type Store = {
  lines: CartLine[];
  add: (...items: Item[]) => void;
  setQuantity: (line: CartLine, quantity: number) => void;
  clear: () => void;
  ready: boolean; // true once the saved cart has been read
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
};

const KEY = "elyteelevn-cart-v3";
const StoreContext = createContext<Store | null>(null);
const same = (a: Item, b: Item) => a.slug === b.slug && a.color === b.color && a.size === b.size;

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { find } = useCatalog();
  const [saved, setSaved] = useState<CartLine[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    try { const stored = JSON.parse(localStorage.getItem(KEY) ?? "[]"); if (Array.isArray(stored)) setSaved(stored); } catch { /* ignore unreadable storage */ }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* storage unavailable */ }
  }, [saved, loaded]);

  // Items that are unpublished or sold out drop out of the cart.
  const lines = saved.filter(line => { const product = find(line.slug); return product && canBuy(product, line.color, line.size); });

  const add = useCallback((...items: Item[]) => {
    setSaved(current => items.reduce((next, { quantity = 1, ...item }) => {
      const found = next.find(line => same(line, item));
      return found ? next.map(line => line === found ? { ...line, quantity: line.quantity + quantity } : line) : [...next, { ...item, quantity }];
    }, current));
    setCartOpen(true);
  }, []);

  const setQuantity = useCallback((target: CartLine, quantity: number) => {
    setSaved(current => current.map(line => same(line, target) ? { ...line, quantity } : line).filter(line => line.quantity > 0));
  }, []);

  const clear = useCallback(() => setSaved([]), []);

  return <StoreContext.Provider value={{ lines, add, setQuantity, clear, ready: loaded, cartOpen, setCartOpen }}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error("StoreProvider is missing");
  return value;
}
