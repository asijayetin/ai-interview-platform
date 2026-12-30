export default function Button({variant = "secondary", size = "normal", loading = false, className = "", children, disabled, ...props}) {
  return <button type="button" {...props} disabled={disabled || loading} aria-busy={loading || undefined}
    className={["av-button","av-button-"+variant,"av-button-"+size,className].filter(Boolean).join(" ")}>
    {loading && <span className="av-button-spinner" aria-hidden="true"/>}{children}
  </button>;
}
