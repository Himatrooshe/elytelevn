"use client";

import { useState, useTransition } from "react";
import { areas, normalizePhone, paymentMethods, sources, taka } from "../../../../../lib/shared";
import { createOrderAction, type State } from "../../../actions";
import { Notice } from "../../../ui";

type Option = { id: number; productId: number; product: string; color: string; size: string; stock: number; price: number };
type Person = { name: string; phone: string; email: string; address: string };
// Default charges. Staff can change them on each order.
const fees = { dhaka: 70, outside: 130 };

export function OrderForm({ options, customers }: { options: Option[]; customers: Person[] }) {
  const [who, setWho] = useState({ name: "", phone: "", email: "", address: "" });
  const [area, setArea] = useState<keyof typeof areas>("dhaka");
  const [fee, setFee] = useState(String(fees.dhaka));
  const [discount, setDiscount] = useState("0");
  const [method, setMethod] = useState("cod");
  const [source, setSource] = useState("instagram");
  const [notes, setNotes] = useState("");
  const [productId, setProductId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [items, setItems] = useState<{ variantId: number; quantity: number }[]>([]);
  const [state, setState] = useState<State>({});
  const [pending, start] = useTransition();

  const productList = [...new Map(options.map(o => [o.productId, o.product]))];
  const inOrder = (id: number) => items.find(i => i.variantId === id)?.quantity ?? 0;
  const lines = items.map(item => ({ ...item, option: options.find(o => o.id === item.variantId)! }));
  const subtotal = lines.reduce((sum, l) => sum + l.option.price * l.quantity, 0);
  const total = subtotal + Number(fee || 0) - Number(discount || 0);
  const match = customers.find(c => c.phone === normalizePhone(who.phone));

  const addItem = () => {
    const option = options.find(o => o.id === Number(variantId));
    if (!option || inOrder(option.id) >= option.stock) return;
    setItems(list => inOrder(option.id) ? list.map(i => i.variantId === option.id ? { ...i, quantity: i.quantity + 1 } : i) : [...list, { variantId: option.id, quantity: 1 }]);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => setState(await createOrderAction({ ...who, deliveryArea: area, deliveryFee: Number(fee || 0), discount: Number(discount || 0), paymentMethod: method, source, notes, items })));
  };

  return <form onSubmit={submit} className="columns">
    <div>
      <section className="card"><h2>Customer</h2>
        <div className="fields">
          <label>Phone<input type="tel" required value={who.phone} onChange={e => setWho({ ...who, phone: e.target.value })} placeholder="01XXXXXXXXX"/></label>
          <label>Name<input required value={who.name} onChange={e => setWho({ ...who, name: e.target.value })}/></label>
        </div>
        {match && (who.name !== match.name || who.address !== match.address || who.email !== match.email) && <button type="button" className="ghost" onClick={() => setWho({ name: match.name, phone: match.phone, email: match.email, address: match.address })}>Use saved details for {match.name}</button>}
        <label>Email (for the order confirmation)<input type="email" value={who.email} onChange={e => setWho({ ...who, email: e.target.value })} placeholder="Optional"/></label>
        <label>Delivery address<textarea required rows={2} value={who.address} onChange={e => setWho({ ...who, address: e.target.value })}/></label>
      </section>
      <section className="card"><h2>Products</h2>
        <div className="picker">
          <label>Product<select value={productId} onChange={e => { setProductId(e.target.value); setVariantId(""); }}><option value="">Choose a product</option>{productList.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
          <label>Color and size<select value={variantId} onChange={e => setVariantId(e.target.value)} disabled={!productId}><option value="">Choose</option>{options.filter(o => o.productId === Number(productId)).map(o => <option key={o.id} value={o.id} disabled={o.stock <= inOrder(o.id)}>{o.color} / {o.size} ({o.stock - inOrder(o.id)} left)</option>)}</select></label>
          <button type="button" className="button secondary" onClick={addItem} disabled={!variantId}>Add</button>
        </div>
        {!lines.length ? <p className="muted">No products added yet.</p> : <ul className="lines">{lines.map(l => <li key={l.variantId}>
          <span><strong>{l.option.product}</strong><small>{l.option.color} / {l.option.size} · {taka(l.option.price)}</small></span>
          <input type="number" min="1" max={l.option.stock} value={l.quantity || ""} aria-label="Quantity" onChange={e => setItems(list => list.map(i => i.variantId === l.variantId ? { ...i, quantity: Math.min(l.option.stock, Math.max(0, Math.floor(Number(e.target.value)))) } : i))}/>
          <strong>{taka(l.option.price * l.quantity)}</strong>
          <button type="button" className="ghost" onClick={() => setItems(list => list.filter(i => i.variantId !== l.variantId))}>Remove</button>
        </li>)}</ul>}
      </section>
    </div>
    <div>
      <section className="card"><h2>Delivery and payment</h2>
        <label>Delivery area<select value={area} onChange={e => { const next = e.target.value as keyof typeof areas; setArea(next); setFee(String(fees[next])); }}>{Object.entries(areas).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <div className="fields">
          <label>Delivery charge (Tk)<input type="number" min="0" step="1" value={fee} onChange={e => setFee(e.target.value)}/></label>
          <label>Discount (Tk)<input type="number" min="0" step="1" value={discount} onChange={e => setDiscount(e.target.value)}/></label>
          <label>Payment<select value={method} onChange={e => setMethod(e.target.value)}>{Object.entries(paymentMethods).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>Order came from<select value={source} onChange={e => setSource(e.target.value)}>{Object.entries(sources).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        </div>
        <label>Notes<textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)}/></label>
        <dl className="totals"><dt>Subtotal</dt><dd>{taka(subtotal)}</dd><dt>Delivery</dt><dd>{taka(Number(fee || 0))}</dd><dt>Discount</dt><dd>− {taka(Number(discount || 0))}</dd><dt className="grand">Total</dt><dd className="grand">{taka(total)}</dd></dl>
        <Notice state={state}/>
        <button className="button wide" disabled={pending || !items.length || items.some(i => !i.quantity)}>{pending ? "Creating…" : "Create order"}</button>
      </section>
    </div>
  </form>;
}
