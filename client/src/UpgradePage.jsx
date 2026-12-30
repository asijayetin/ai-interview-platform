import { getToken } from "./authStorage";
import { useEffect, useState } from "react";

const api = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : "")).replace(/\/+$/, "").replace(/\/api$/i, "");
const headers = () => ({ "Content-Type": "application/json", Authorization: "Bearer " + getToken() });
const loadCheckout = () => new Promise((resolve, reject) => {
  if (window.Razorpay) return resolve();
  const script = document.createElement("script");
  script.src = "https://checkout.razorpay.com/v1/checkout.js";
  script.onload = resolve;
  script.onerror = () => { script.remove(); reject(new Error("Could not load Razorpay checkout.")); };
  document.head.appendChild(script);
});

export default function UpgradePage({ onNavigate }) {
  const [access, setAccess] = useState(null);
  const [failed, setFailed] = useState(false);
  const [checkout, setCheckout] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const load = () => {
    setFailed(false);
    const api = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : "")).replace(/\/+$/, "").replace(/\/api$/i, "");
    fetch(api + "/api/payments/subscription", { headers: { Authorization: "Bearer " + getToken() }, cache: "no-store" })
      .then(r => { if (!r.ok) throw new Error(); return r.json(); }).then(setAccess).catch(() => setFailed(true));
    fetch(api + "/api/checkout/status", { headers: headers() })
      .then(r => r.ok ? r.json() : null).then(setCheckout).catch(() => {});
  };
  useEffect(() => { const timer = window.setTimeout(load, 0); return () => window.clearTimeout(timer); }, []);
  const pay = async () => {
    if (busy) return;
    setBusy(true); setNotice("");
    try {
      await loadCheckout();
      const response = await fetch(api + "/api/checkout/order", { method: "POST", headers: headers() });
      const order = await response.json();
      if (!response.ok) throw new Error(order.message || "Could not create an order.");
      const widget = new window.Razorpay({
        key: order.keyId, amount: order.amount, currency: order.currency, order_id: order.orderId, name: "Acevia",
        description: "Study Plan Plus · test payment",
        handler: async result => {
          try {
            const verification = await fetch(api + "/api/checkout/verify", { method: "POST", headers: headers(),
              body: JSON.stringify({ orderId: result.razorpay_order_id, paymentId: result.razorpay_payment_id, signature: result.razorpay_signature }) });
            const data = await verification.json();
            if (!verification.ok) throw new Error(data.message || "Verification failed.");
            setNotice("Test payment verified."); load();
          } catch (e) { setNotice(e.message); } finally { setBusy(false); }
        },
        modal: { ondismiss: () => { setBusy(false); setNotice("Checkout cancelled."); } },
      });
      widget.on("payment.failed", () => { setBusy(false); setNotice("Payment failed. Please try again."); });
      widget.open();
    } catch (e) { setNotice(e.message || "Checkout unavailable."); setBusy(false); }
  };
  return <main className="plans-page">
    <p className="plans-kicker">ACEVIA · MEMBERSHIP</p>
    <h1>Choose your practice plan.</h1>
    <p className="plans-lead">Explore what’s included in your workspace and unlock the full DSA learning library.</p>
    {failed && <p role="alert">Could not load your plan. <button onClick={load}>Try again</button></p>}
    <div className="plans-grid">
      <article><p className="plans-kicker">EVERYDAY PRACTICE</p><h2>Workspace</h2><p className="plans-price">₹0 <small>to start</small></p>
        <p>Explore interview preparation tools with your account.</p>
        <ul><li>Live interview practice</li><li>Voice interview workspace</li><li>Saved interview history</li></ul>
        <button onClick={() => onNavigate("dashboard")}>Open workspace →</button>
      </article>
      <article className="plans-featured"><p className="plans-kicker">STUDY LIBRARY</p><h2>Study Plan Plus</h2><p className="plans-price">₹259 <small>/ 30 days</small></p>
        <p>{checkout?.enabled ? "Razorpay test checkout. No automatic renewal." : "Manual UPI payment. No automatic renewal."}</p>
        <ul><li>100+ topic-wise DSA questions</li><li>Language-specific coding workspace</li><li>Downloadable language notes</li><li>Certificate after completing the full sheet</li></ul>
        {checkout?.enabled && <button disabled={busy} onClick={pay}>{busy ? "Opening checkout…" : "Test Razorpay checkout →"}</button>}
        <button disabled={!access} onClick={() => onNavigate("study-plan")}>{access?.isActive ? "Open active plan →" : "Open study plan / UPI →"}</button>
      </article>
    </div>
    {notice && <p role="status">{notice}</p>}
    {checkout?.payments?.length > 0 && <section className="plans-comparison"><h2>Test payment history</h2>
      {checkout.payments.map(p => <p key={p._id}>{new Date(p.createdAt).toLocaleDateString()} · ₹{p.amount / 100} · Verified test payment</p>)}</section>}
    <section className="plans-comparison"><h2>Compare features</h2><div className="plans-table-wrap"><table><thead><tr><th>Feature</th><th>Workspace</th><th>Study Plan Plus</th></tr></thead>
      <tbody>{[["Interview workspace", true, true], ["Saved interview history", true, true], ["DSA problem bank", false, true], ["Language notes", false, true], ["DSA completion certificate", false, true]].map(([label, free, plus]) => <tr key={label}><th>{label}</th><td>{free ? "Included" : "—"}</td><td>{plus ? "Included" : "—"}</td></tr>)}</tbody></table></div>
    </section>
  </main>;
}
