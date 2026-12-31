import { useState } from "react";
import "./FooterWordmark.css";

export default function FooterWordmark() {
  const [pulse, setPulse] = useState(0);
  const [active, setActive] = useState(false);
  return <button type="button" className="footer-wordmark" aria-label="Acevia — play outline ripple"
    onClick={() => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      setPulse(n => n + 1); setActive(true);
    }}>
    <span className="footer-wordmark-text" aria-hidden="true">Acevia</span>
    {active && <span key={pulse} className="footer-wordmark-echoes" aria-hidden="true">
      {[0, 1, 2].map(i => <span className="footer-wordmark-echo" key={i} style={{"--echo-index": i}}
        onAnimationEnd={i === 2 ? () => setActive(false) : undefined}>Acevia</span>)}
    </span>}
  </button>;
}
