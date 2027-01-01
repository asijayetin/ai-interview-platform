import { saveToken } from "./authStorage";
import { useState } from "react";
import GoogleSignInButton from "./GoogleSignInButton";
import { AuthBrand } from "./AuthShowcase";
import AuthShowcase from "./AuthShowcase";
import PasswordField from "./PasswordField";

const API_URL = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : ""))
  .trim().replace(/\/+$/, "").replace(/\/api$/i, "");

function Login({ onSignupClick, onLoginSuccess, onForgotPassword, resetSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [googleLoading, setGoogleLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [remember, setRemember] = useState(true);

  const finishLogin = (data) => {
    localStorage.removeItem("studyPlanLanguage");
    saveToken(data.token, remember);
    localStorage.setItem("user", JSON.stringify(data.user));
    onLoginSuccess();
  };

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
        body: JSON.stringify(typeof credential === "string" ? { credential } : credential),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.message || "Google sign-in failed. Please try again.");
        return;
      }
      finishLogin(data);
    } catch (requestError) {
      console.error("Google login error:", requestError);
      setError("Could not connect to the server. Please try again.");
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (loading) return;

    setError("");

    if (!API_URL) {
      setError("API URL is not configured.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `${API_URL}/api/auth/login`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            email,
            password,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(
          data.message && response.status < 500 ? data.message : "Sign-in service is temporarily unavailable. Please try again."
        );
        return;
      }

      if (!data.token || !data.user) {
        setError("Sign-in service returned an invalid response. Please try again.");
        return;
      }

      finishLogin(data);

    } catch {
      setError("Could not connect to the sign-in service. Check your connection and try again.");
    } finally { setLoading(false); }
  };

  return (
    <div className="auth-page">
      <div className="auth-layout">
      <section className="auth-card">
        <AuthBrand/>

        <h1>WELCOME BACK.</h1>

        <p>
          Login to continue your interview practice.
        </p>
        {resetSuccess && <p className="reset-success-message" role="status">Password updated. Sign in with your new password.</p>}
        <GoogleSignInButton onCredential={handleGoogleCredential} disabled={googleLoading || loading}/>
        <div className="auth-divider"><span>or use your email</span></div>

        <form onSubmit={handleLogin}>

          <label htmlFor="login-email">Email address</label>

          <input
            id="login-email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label htmlFor="login-password">Password</label>

          <PasswordField
            id="login-password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button className="auth-forgot-link" type="button" onClick={onForgotPassword}>Forgot password?</button>
          <label className="remember-option"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)}/> Remember me</label>

          <button type="submit" disabled={loading || googleLoading}>
            {loading ? "Signing in…" : "Sign in"}
          </button>

        </form>

        {error && (
          <p className="error-message">
            {error}
          </p>
        )}

        <p className="auth-switch">Don’t have an account? <button type="button" onClick={onSignupClick}>Create an account</button></p>
        <footer className="auth-legal"><a href="/terms.html">Terms of Service</a><a href="/privacy-policy.html">Privacy Policy</a><small>Your account data is handled according to our privacy policy.</small></footer>

      </section>
      <AuthShowcase/>
      </div>

    </div>
  );
}

export default Login;
