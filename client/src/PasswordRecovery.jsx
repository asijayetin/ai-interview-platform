import { useEffect, useState } from "react";
import "./PasswordRecovery.css";

const API_URL = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : ""))
  .trim().replace(/\/+$/, "").replace(/\/api$/i, "");

export default function PasswordRecovery({ mode, onBack, onComplete }) {
  const resetting = mode === "reset-password";
  const [token] = useState(() => resetting ? new URLSearchParams(window.location.hash.slice(1)).get("reset-password") || "" : "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (resetting && token) window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  }, [resetting, token]);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (resetting && password !== confirm) { setError("Passwords do not match."); return; }
    if (!API_URL) { setError("The server is not configured. Please try again later."); return; }
    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/${resetting ? "reset-password" : "forgot-password"}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(resetting ? { token, password } : { email }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) { setError(data.message || "Something went wrong. Please try again."); return; }
      if (resetting) onComplete();
      else setMessage(data.message || "Check your email for a reset link.");
    } catch {
      setError("Could not connect to the server. Please try again.");
    } finally { setBusy(false); }
  };

  return <main className="recovery-page">
    <section className="recovery-card">
      <div className="recovery-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg></div>
      <p className="recovery-eyebrow">ACCOUNT SECURITY</p>
      <h1>{resetting ? "Set a new password" : message ? "Check your email" : "Forgot your password?"}</h1>
      <p className="recovery-description">{resetting ? "Choose a new password for your Acevia account." : message ? "Use the secure link in your inbox to choose a new password." : "Enter the email address linked to your account and we’ll send you a secure reset link."}</p>
      {message ? <div className="recovery-notice" role="status">{message}</div> : resetting && !token ? <div className="recovery-error" role="alert">This reset link is missing or invalid. Request a new link.</div> :
        <form onSubmit={submit}>
          {resetting ? <>
            <label htmlFor="reset-new-password">New password</label>
            <input id="reset-new-password" type="password" autoComplete="new-password" minLength={8} value={password} onChange={e => setPassword(e.target.value)} required />
            <small>Use at least 8 characters.</small>
            <label htmlFor="reset-confirm-password">Confirm password</label>
            <input id="reset-confirm-password" type="password" autoComplete="new-password" minLength={8} value={confirm} onChange={e => setConfirm(e.target.value)} required />
          </> : <>
            <label htmlFor="recovery-email">Email address</label>
            <input id="recovery-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
          </>}
          {error && <div className="recovery-error" role="alert">{error}</div>}
          <button className="recovery-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : resetting ? "Update password" : "Send reset link"}</button>
        </form>}
      <button className="recovery-back" type="button" onClick={onBack}>← Back to login</button>
    </section>
  </main>;
}
