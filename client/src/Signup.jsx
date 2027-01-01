import { saveToken } from "./authStorage";
import { useState } from "react";
import GoogleSignInButton from "./GoogleSignInButton";
import { AuthBrand } from "./AuthShowcase";
import AuthShowcase from "./AuthShowcase";
import PasswordField from "./PasswordField";

const API_URL = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : ""))
  .trim().replace(/\/+$/, "").replace(/\/api$/i, "");

function Signup({ onLoginClick, onLoginSuccess }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [signupSuccess, setSignupSuccess] = useState(false);
  const [createdSession, setCreatedSession] = useState(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleGoogleCredential = async (credential) => {
    setError("");
    if (!API_URL) {
      setError("API URL is not configured.");
      return;
    }

    setGoogleLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...(typeof credential === "string" ? { credential } : credential), policyAccepted: consent, policyVersion: "2026-01" }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "Google sign-in failed. Please try again.");
        return;
      }

      localStorage.removeItem("studyPlanLanguage");
      saveToken(data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      onLoginSuccess?.();
    } catch (requestError) {
      console.error("Google signup error:", requestError);
      setError("Could not connect to the server. Please try again.");
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSignup = async (event) => {
    event.preventDefault();
    setError("");

    if (!API_URL) {
      setError("API URL is not configured.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!consent) { setError("Please accept the terms and privacy notice."); return; }

    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, policyAccepted: consent, policyVersion: "2026-01" }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(response.status===409 ? "An account already exists for this email. Please sign in." : data.message || "Signup failed. Please try again.");
        return;
      }

      if (!data.token || !data.user) {
        setError("Account created. Please sign in to continue.");
        return;
      }
      setCreatedSession(data);
      setSignupSuccess(true);
      setName("");
      setEmail("");
      setPassword("");
      setConfirmPassword("");
    } catch (requestError) {
      console.error("Signup error:", requestError);
      setError(`Connection error: ${requestError.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page signup-theme">
      <div className="auth-layout">
      <section className="auth-card">
        <AuthBrand/>
        <div className="auth-steps" aria-label="Registration progress">{["Account","Confirm email","Your role","Your interviewer"].map((s,i)=><span key={s} aria-current={i===0 ? "step" : undefined}>{s}</span>)}</div>
        <p className="auth-step-label">STEP 1 OF 4</p>
        <h1>CREATE YOUR ACCOUNT.</h1>
        <p>Create your account to start practicing interviews.</p>

        <form onSubmit={handleSignup}>
          <div className="signup-fields">
          <label htmlFor="signup-name">Name</label>
          <input
            id="signup-name"
            type="text"
            placeholder="Enter your name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />

          <label htmlFor="signup-email">Email</label>
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            aria-describedby="signup-email-help"
            placeholder="Enter your email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <small id="signup-email-help">Use any email you can access, including college and work addresses.</small>
          </div>

          <label htmlFor="signup-password">Password</label>
          <PasswordField
            id="signup-password"
            autoComplete="new-password"
            placeholder="Enter password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          <label htmlFor="signup-confirm-password">Confirm Password</label>
          <PasswordField
            id="signup-confirm-password"
            autoComplete="new-password"
            placeholder="Confirm password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />
          <p className="password-strength" aria-live="polite">{password ? "Password strength · " + (password.length >= 12 && /[^a-zA-Z0-9]/.test(password) ? "Strong" : password.length >= 8 ? "Acceptable" : "Use at least 8 characters") : "Use at least 8 characters."}</p>
          <label className="remember-option"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} required/> I agree to Acevia's <a href="/terms.html" target="_blank" rel="noreferrer">Terms of Service</a> and <a href="/privacy-policy.html" target="_blank" rel="noreferrer">Privacy Policy</a>.</label>

          <button type="submit" disabled={loading || !consent}>
            {loading ? "Creating account…" : "Continue →"}
          </button>
        </form>

        <div className="auth-divider"><span>or continue with</span></div>
        <GoogleSignInButton onCredential={handleGoogleCredential} disabled={googleLoading || loading || !consent} />

        {error && <p className="error-message">{error}</p>}

        <p className="auth-switch">Already have an account? <button type="button" onClick={onLoginClick}>Sign in</button></p>
      </section>
      <AuthShowcase signup/>
      </div>

      {signupSuccess && (
        <div className="signup-success-backdrop">
          <section
            className="signup-success-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="signup-success-title"
            aria-describedby="signup-success-description"
          >
            <div className="signup-success-icon" aria-hidden="true">✓</div>
            <p className="auth-kicker">ACCOUNT READY</p>
            <h2 id="signup-success-title">Account created</h2>
            <p id="signup-success-description">Your account is ready. Continue to your workspace to start practising.</p>
            <div className="signup-success-actions">
              <button type="button" onClick={() => {
                localStorage.removeItem("studyPlanLanguage");
                saveToken(createdSession.token);
                localStorage.setItem("user", JSON.stringify(createdSession.user));
                onLoginSuccess?.();
              }}>Continue to workspace</button>
              <button type="button" className="signup-success-secondary" onClick={onLoginClick}>Go to sign in</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default Signup;
