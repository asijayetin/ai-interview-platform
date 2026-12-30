import { useState } from "react";

export default function PasswordField({ id, value, onChange, placeholder, autoComplete, minLength }) {
  const [visible, setVisible] = useState(false);
  return <div className="av-password-field">
    <input id={id} type={visible ? "text" : "password"} value={value} onChange={onChange}
      placeholder={placeholder} autoComplete={autoComplete} minLength={minLength} required />
    <button type="button" className="av-password-toggle" aria-label={visible ? "Hide password" : "Show password"}
      aria-pressed={visible} onClick={() => setVisible(!visible)}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>
        {visible && <path d="m3 3 18 18"/>}
      </svg>
    </button>
  </div>;
}
