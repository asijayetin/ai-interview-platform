import CheckoutTestGuide from "./CheckoutTestGuide";
import { getToken } from "./authStorage";
import { useEffect, useState } from "react";
import RazorpayCheckout from "./RazorpayCheckout";
import { openPaidStudyPlan } from "./paidStudyFlow";

const headers = () => ({ "Content-Type": "application/json", Authorization: "Bearer " + getToken() });
export default function UpgradePage({ onNavigate }) {
  const [access, setAccess] = useState(null);
  const [failed, setFailed] = useState(false);
  const [checkout, setCheckout] = useState(null);
  const [checkoutLoading, setCheckoutLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const load = () => {
    setFailed(false);
    const api = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : "")).replace(/\/+$/, "").replace(/\/api$/i, "");
    fetch(api + "/api/payments/subscription", { headers: { Authorization: "Bearer " + getToken() }, cache: "no-store" })
      .then(r => { if (!r.ok) throw new Error(); return r.json(); }).then(setAccess).catch(() => setFailed(true));
    setCheckoutLoading(true);
    fetch(api + "/api/checkout/status", { headers: headers(), cache: "no-store" })
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(setCheckout).catch(() => setCheckout(null))
      .finally(() => setCheckoutLoading(false));
  };
  useEffect(() => { const timer = window.setTimeout(load, 0); return () => window.clearTimeout(timer); }, []);
  useEffect(() => {
    window.addEventListener("acevia-plan-updated", load);
    return () => window.removeEventListener("acevia-plan-updated", load);
  }, []);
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
        <p>30 days of access. No automatic renewal.</p>
        {checkout?.enabled && <p>Test interview credits remaining · {checkout.balance}</p>}
        {checkout?.enabled && !access?.isActive && <CheckoutTestGuide/>}
        <ul><li>100+ topic-wise DSA questions</li><li>Language-specific coding workspace</li><li>Downloadable language notes</li><li>Certificate after completing the full sheet</li></ul>
        {access?.isActive ? <button type="button" className="plans-purchase" onClick={() => onNavigate("study-plan")}>Open active plan →</button>
          : checkout?.enabled
            ? <RazorpayCheckout className="plans-purchase" onStatus={setNotice} onComplete={()=>openPaidStudyPlan(onNavigate)}>Pay ₹259 →</RazorpayCheckout>
            : <button type="button" className="plans-purchase" disabled={checkoutLoading || checkout?.enabled === false}
                onClick={load}>{checkoutLoading ? "Checking checkout…" : "Pay ₹259 →"}</button>}
        {!checkoutLoading && !checkout?.enabled && !access?.isActive &&
          <>
            <p className="plans-checkout-message" role="status">{checkout
              ? "Razorpay checkout is currently unavailable."
              : "Could not check checkout availability."}</p>
            <div className="plans-checkout-actions">
              <button type="button" className="plans-secondary" onClick={load}>Retry checkout</button>
              <button type="button" className="plans-secondary" onClick={()=>onNavigate("study-plan")}>Payment options →</button>
            </div>
          </>}
      </article>
    </div>
    {notice && <p role="status">{notice}</p>}
    {checkout?.payments?.length > 0 && <section className="plans-comparison"><h2>Test payment history</h2>
      {checkout.payments.map(p => <p key={p.orderId}>{new Date(p.createdAt).toLocaleDateString()} · ₹{p.amount / 100} · {p.status}</p>)}</section>}
    <section className="plans-comparison"><h2>Compare features</h2><div className="plans-table-wrap"><table><thead><tr><th>Feature</th><th>Workspace</th><th>Study Plan Plus</th></tr></thead>
      <tbody>{[["Interview workspace", true, true], ["Saved interview history", true, true], ["DSA problem bank", false, true], ["Language notes", false, true], ["DSA completion certificate", false, true]].map(([label, free, plus]) => <tr key={label}><th>{label}</th><td>{free ? "Included" : "—"}</td><td>{plus ? "Included" : "—"}</td></tr>)}</tbody></table></div>
    </section>
  </main>;
}
