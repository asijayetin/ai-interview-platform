import { useEffect, useRef, useState } from "react";

const scriptUrl = "https://accounts.google.com/gsi/client";
let scriptPromise;
function loadGoogle() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = scriptUrl;
      script.async = true;
      script.onload = resolve;
      script.onerror = () => {
        script.remove();
        scriptPromise = null;
        reject(new Error("Google sign-in could not load. Check your connection."));
      };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

function GoogleMark() {
  return <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#4285F4" d="M43.6 24.5c0-1.5-.1-2.9-.4-4.3H24v8.1h11a9.4 9.4 0 0 1-4.1 6.2v5.2h6.6c3.9-3.6 6.1-8.8 6.1-15.2z"/>
    <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-5l-6.6-5.2c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.4A20.4 20.4 0 0 0 24 44z"/>
    <path fill="#FBBC05" d="M12.6 27.3a12 12 0 0 1 0-7.6v-5.4H5.8a20 20 0 0 0 0 18.4z"/>
    <path fill="#EA4335" d="M24 11.3c3 0 5.7 1 7.8 3.1l5.8-5.8A19.5 19.5 0 0 0 24 3 20.4 20.4 0 0 0 5.8 14.3l6.8 5.4c1.6-4.8 6.1-8.4 11.4-8.4z"/>
  </svg>;
}

export default function GoogleSignInButton({ onCredential, disabled = false }) {
  const handler = useRef(onCredential);
  const client = useRef(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  useEffect(() => { handler.current = onCredential; }, [onCredential]);
  useEffect(() => {
    let active = true;
    if (!clientId) return;
    loadGoogle().then(() => {
      if (!active) return;
      client.current = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: "openid email profile",
        include_granted_scopes: false,
        callback: response => {
          if (!active) return;
          if (response.error || !response.access_token) {
            setError("Google sign-in was cancelled or could not be completed.");
            return;
          }
          handler.current({ accessToken: response.access_token });
        },
        error_callback: () => { if (active) setError("Google sign-in could not open. Please try again."); },
      });
      setReady(true);
    }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; client.current = null; };
  }, [clientId]);
  if (!clientId) return <p className="google-signin-not-configured">Google sign-in is not configured.</p>;
  return <div className="google-signin-wrap">
    <button type="button" className="google-signin-action" disabled={disabled || !ready}
      onClick={() => { setError(""); client.current?.requestAccessToken({ prompt: "select_account" }); }}>
      <span className="google-mark"><GoogleMark /></span>Continue with Google
    </button>
    {error && <p className="error-message" role="alert">{error}</p>}
  </div>;
}
