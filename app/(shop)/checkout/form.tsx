"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, Fragment, useRef, useState, useTransition } from "react";
import { bundleDiscount } from "../../../lib/bundles";
import { areas, feeFor, type Fees } from "../../../lib/shared";
import { cover, formatPrice, variantOf } from "../catalog";
import { useCatalog } from "../catalog-context";
import { Quantity } from "../header";
import { useStore } from "../providers";
import { placeOrder } from "./actions";

export type Wallet = { key: "bkash" | "nagad"; name: string; number: string; kind: "send-money" | "payment" | "cash-out"; logo: string; qr: string; qrSvg: string; note: string };
const kinds = { "send-money": "Send Money", payment: "Payment", "cash-out": "Cash Out" } as const;

// The wallet's logo when one is uploaded in the admin, otherwise its name in the wallet's colour.
export function PayBadge({ wallet }: { wallet: Pick<Wallet, "key" | "name" | "logo"> }) {
  // eslint-disable-next-line @next/next/no-img-element
  return wallet.logo ? <img className="pay-logo" src={wallet.logo} alt={wallet.name}/> : <span className={`pay-logo pay-${wallet.key}`}>{wallet.name}</span>;
}

export function CheckoutForm({ fees, wallets, instructions }: { fees: Fees; wallets: Wallet[]; instructions: string }) {
  const { lines, ready, setQuantity, clear } = useStore();
  const { find, deals } = useCatalog();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "", notes: "" });
  const [method, setMethod] = useState<"cod" | "bkash" | "nagad">("cod");
  const [pay, setPay] = useState({ from: "", ref: "" });
  const [copied, setCopied] = useState(false);
  const [area, setArea] = useState<keyof typeof areas | "">("");
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ number: string; total: number; phone: string; email: string; method: "cod" | "bkash" | "nagad" } | null>(null);
  const [pending, start] = useTransition();
  // The same id is sent again on a retry, so one checkout cannot create two orders.
  const requestId = useRef("");

  const rows = lines.map(line => { const product = find(line.slug)!; return { line, product, price: variantOf(product, line.color, line.size)!.price }; });
  const subtotal = rows.reduce((sum, r) => sum + r.price * r.line.quantity, 0);
  const saving = bundleDiscount(deals, rows.map(r => ({ slug: r.line.slug, price: r.price, quantity: r.line.quantity })));
  const fee = area ? feeFor(fees, area, subtotal - saving.total) : 0;
  const total = subtotal - saving.total + fee;
  const field = (name: keyof typeof form) => ({ name, value: form[name], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm(f => ({ ...f, [name]: e.target.value })) });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!area) return;
    setError("");
    requestId.current ||= crypto.randomUUID();
    start(async () => {
      try {
        const result = await placeOrder({ ...form, email: form.email.trim(), deliveryArea: area, items: lines, expectedTotal: total, requestId: requestId.current, paymentMethod: method, paymentFrom: pay.from, paymentRef: pay.ref });
        if ("error" in result) { setError(result.error); router.refresh(); return; }
        setDone({ ...result, phone: form.phone, email: form.email.trim() });
        clear();
        window.scrollTo({ top: 0 });
      } catch { setError("We couldn't reach the shop. Check your connection and press the button again."); }
    });
  };

  if (done) return <main className="checkout done">
    <p className="eyebrow">Order placed</p>
    <h1>Thank you!</h1>
    <p>Your order number is <strong>{done.number}</strong>.</p>
    {done.method === "cod"
      ? <p>Please keep <strong>{formatPrice(done.total)}</strong> ready to pay in cash when your order arrives. We may call from<strong>{done.phone}</strong> to confirm.</p>
      : <p>We have your payment details for <strong>{formatPrice(done.total)}</strong>. We will check the payment and confirm your order. We may call from<strong>{done.phone}</strong>.</p>}
    {done.email && <p className="muted">A confirmation is on its way to {done.email}. Check your spam folder if you don&apos;t see it.</p>}
    <Link className="button" href="/shop">Continue shopping</Link>
  </main>;

  if (!ready) return <main className="checkout done"><p className="muted" role="status">Loading your cart…</p></main>;
  if (!rows.length) return <main className="checkout done"><h1>Your cart is empty</h1><Link className="button" href="/shop">Continue shopping</Link></main>;

  return <main className="checkout">
    <h1>Checkout</h1>
    <form onSubmit={submit}>
      <div className="checkout-fields">
        <h2>Delivery details</h2>
        <label>Full name<input {...field("name")} required minLength={2} maxLength={80} autoComplete="name"/></label>
        <label>Mobile number<input {...field("phone")} type="tel" required maxLength={20} autoComplete="tel" placeholder="01XXXXXXXXX"/></label>
        <label><span>Email <small>(optional, for your confirmation)</small></span><input {...field("email")} type="email" maxLength={200} autoComplete="email"/></label>
        <label>Full address<textarea {...field("address")} required minLength={10} maxLength={500} rows={3} autoComplete="street-address" placeholder="House, road, area, city"/></label>
        <fieldset><legend>Delivery area</legend>{Object.entries(areas).map(([key, label]) => <label key={key} className="choice"><input type="radio" name="area" required checked={area === key} onChange={() => setArea(key as keyof typeof areas)}/><span>{label}</span><strong>{(feeFor(fees, key as keyof typeof areas, subtotal) === 0 ? "Free" : formatPrice(feeFor(fees, key as keyof typeof areas, subtotal)))}</strong></label>)}</fieldset>
        <label><span>Order note <small>(optional)</small></span><textarea {...field("notes")} maxLength={500} rows={2}/></label>
        <h2>Payment</h2>
        <div className="pay-options">
          <label className={`choice ${method === "cod" ? "on" : ""}`}><input type="radio" name="pay" checked={method === "cod"} onChange={() => setMethod("cod")}/><span><strong>Cash on delivery</strong><small>Pay in cash when you receive your order.</small></span></label>
          {wallets.map(w => <label key={w.key} className={`choice ${method === w.key ? "on" : ""}`}><input type="radio" name="pay" checked={method === w.key} onChange={() => setMethod(w.key)}/><span><strong>Pay now with {w.name}</strong><small>Send the money first, then give us the transaction ID.</small></span><PayBadge wallet={w}/></label>)}
        </div>
        {wallets.filter(w => w.key === method).map(w => <div className="pay-box" key={w.key}>
          <div className="pay-steps">
            <p><strong>1.</strong> Open the {w.name} app and choose <strong>{kinds[w.kind]}</strong>.</p>
            <p><strong>2.</strong> Send <strong>{area ? formatPrice(total) : "the total (choose your delivery area first)"}</strong> to this number:</p>
            <p className="pay-number"><span>{w.number}</span><button type="button" className="ghost" onClick={() => { void navigator.clipboard?.writeText(w.number).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }); }}>{copied ? "Copied" : "Copy"}</button></p>
            {w.note && <p className="muted small">{w.note}</p>}
            {instructions && <p className="muted small">{instructions}</p>}
          </div>
          <div className="pay-qr">{w.qr ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={w.qr} alt={`${w.name} QR code`}/> : <div role="img" aria-label={`QR code for ${w.number}`} dangerouslySetInnerHTML={{ __html: w.qrSvg }}/>}<small className="muted">Scan to see the number</small></div>
          <label>The number you sent from<input value={pay.from} onChange={e => setPay(p => ({ ...p, from: e.target.value }))} required={method !== "cod"} inputMode="tel" maxLength={20} placeholder="01XXXXXXXXX"/></label>
          <label>Transaction ID (TrxID)<input value={pay.ref} onChange={e => setPay(p => ({ ...p, ref: e.target.value.replace(/\s/g, "") }))} required={method !== "cod"} minLength={6} maxLength={20} placeholder="For example 9A3B2C1D4E"/></label>
        </div>)}
      </div>
      <div className="checkout-summary">
        <h2>Your order</h2>
        {rows.map(({ line, product, price }) => <div className="cart-line" key={`${line.slug}-${line.color}-${line.size}`}>
          <Image src={cover(product)} alt={product.name} width={96} height={120}/>
          <div><h3>{product.name}</h3><p>{line.color} / {line.size}</p><p>{formatPrice(price * line.quantity)}</p>
            <div className="line-actions"><Quantity value={line.quantity} onChange={value => setQuantity(line, Math.min(10, Math.max(1, value)))}/><button type="button" onClick={() => setQuantity(line, 0)}>Remove</button></div></div>
        </div>)}
        <dl><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd>{saving.applied.map(a => <Fragment key={a.title}><dt>{a.title} bundle</dt><dd>− {formatPrice(a.saving)}</dd></Fragment>)}<dt>Delivery</dt><dd>{area ? formatPrice(fee) : "Choose area"}</dd><dt className="grand">Total</dt><dd className="grand">{formatPrice(total)}</dd></dl>
        {error && <p className="checkout-error" role="alert">{error}</p>}
        <button className="button wide" disabled={pending}>{pending ? "Placing your order…" : method === "cod" ? "Place order · Cash on delivery" : `Place order · Paid with ${method === "bkash" ? "bKash" : "Nagad"}`}</button>
      </div>
    </form>
  </main>;
}
