import { useState } from "react";
import { getToken } from "./authStorage";
import OtpInput from "./OtpInput";
import "./VerifyEmailDialog.css";

const api = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : ""))
  .replace(/\/+$/, "").replace(/\/api$/i, "");

export default function VerifyEmailDialog({ user, onVerified, onDismiss }) {
  const [sent, setSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const request = async (path, body) => {
    const response = await fetch(api + path, { method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + getToken() },
      body: JSON.stringify({ email: user.email, ...body }) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Please try again.");
    return data;
  };
  const send = async () => {
    setBusy(true); setError("");
    try { await request("/api/auth/send-email-otp"); setSent(true); setOtp(""); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const verify = async () => {
    if (otp.length !== 6) return;
    setBusy(true); setError("");
    try { const data = await request("/api/auth/verify-email-otp", { otp }); onVerified({ ...user, ...data.user, emailVerified: true }); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  return <div className="verify-dialog-backdrop">
    <section className="verify-dialog" role="dialog" aria-modal="true" aria-labelledby="verify-dialog-title">
      <span className="verify-dialog-icon" aria-hidden="true">@</span>
      <p className="verify-dialog-kicker">ACCOUNT SECURITY</p>
      <h2 id="verify-dialog-title">Verify your email</h2>
      <p>{sent ? "Enter the 6-digit code sent to " : "Confirm your email address to keep your account secure. We’ll send a code to "}<strong>{user.email}</strong>.</p>
      {sent && <OtpInput value={otp} onChange={setOtp} disabled={busy} />}
      {error && <p role="alert" className="verify-dialog-error">{error}</p>}
      <button type="button" className="verify-dialog-primary" disabled={busy || (sent && otp.length !== 6)}
        onClick={sent ? verify : send}>{busy ? "Please wait…" : sent ? "Verify email" : "Verify mail"}</button>
      {sent && <button type="button" className="verify-dialog-secondary" disabled={busy} onClick={send}>Resend code</button>}
      <button type="button" className="verify-dialog-secondary" disabled={busy} onClick={() => onDismiss("later")}>Remind me later</button>
      <button type="button" className="verify-dialog-skip" disabled={busy} onClick={() => onDismiss("skip")}>Skip for now</button>
    </section>
  </div>;
}
