import { useEffect, useState } from "react";
import "./PublicHome.css";

const tools = [
  ["Interview practice", "Adaptive HR and technical conversations", "interview"],
  ["Voice interview", "Practice speaking with an AI interviewer", "voice"],
  ["Coding interview", "Solve role-focused coding problems", "coding"],
];

export function PublicNavigation({ onSection }) {
  const [open, setOpen] = useState("");
  useEffect(() => {
    const close = (event) => { if (event.key === "Escape" || (event.type === "pointerdown" && !event.target.closest(".public-navigation"))) setOpen(""); };
    window.addEventListener("keydown", close);
    window.addEventListener("pointerdown", close);
    return () => { window.removeEventListener("keydown", close); window.removeEventListener("pointerdown", close); };
  }, []);
  const go = (section) => { setOpen(""); onSection(section); };
  return <nav className="public-navigation" aria-label="Main navigation">
    <button type="button" onClick={() => go("home")}>Home</button>
    <div className="public-nav-group">
      <button type="button" aria-expanded={open === "product"} onClick={() => setOpen(open === "product" ? "" : "product")}>Product <span aria-hidden="true">⌄</span></button>
      {open === "product" && <div className="public-nav-menu">
        <button type="button" onClick={() => go("features")}><strong>Explore features</strong><small>Interview and study tools</small></button>
        <button type="button" onClick={() => go("how-it-works")}><strong>How it works</strong><small>From practice to feedback</small></button>
      </div>}
    </div>
    <button type="button" onClick={() => go("features")}>Features</button>
    <button type="button" onClick={() => go("how-it-works")}>How it works</button>
    <button type="button" onClick={() => go("pricing")}>Pricing</button>
  </nav>;
}

function InterviewVisual() {
  const [preview, setPreview] = useState("Interview");
  return <div className="av-visual" aria-label="Illustration of an Acevia interview session">
    <div className="av-orbit av-orbit-one"/><div className="av-orbit av-orbit-two"/>
    <div className="av-visual-label" aria-hidden="true"><i/> SAMPLE SESSION <span>Preview</span></div>
    <div className="av-session">
      <div className="av-session-head"><span><i/> Interview preview</span><span className="av-session-dots">•••</span></div>
      <div className="av-session-body">
        <div className="av-wave" aria-hidden="true">{[12,18,25,17,32,45,28,53,67,40,76,88,49,70,56,81,43,62,35,49,28,36,20,27,14].map((height, index) => <i key={index} style={{"--bar-height": `${height}px`, "--delay": `${index * -.09}s`}}/>)}</div>
        <div className="av-question"><span>AI INTERVIEWER</span><strong>Tell me about a challenge you solved.</strong></div>
      </div>
      <div className="av-session-foot"><span className="av-mic" aria-hidden="true">◉</span> Voice practice <span className="av-live">● Ready</span></div>
    </div>
    <div className="av-float"><span aria-hidden="true">↗</span><div><strong>Communication feedback</strong><small>Sample preview</small></div></div>
    <div className="av-preview-controls" aria-label="Product preview">
      {["Interview","Resume","Technical"].map(p=><button key={p} aria-pressed={preview===p} onClick={()=>setPreview(p)}>{p}</button>)}
      <p>{preview === "Interview" ? "Sample readiness 78/100" : preview === "Resume" ? "Sample role match 82%" : "Sample technical assessment 74/100"}</p>
    </div>
  </div>;
}

export default function PublicHome({ onStart, onSection }) {
  return <>
    <main className="av-home">
      <section id="home" className="av-hero">
        <div className="av-hero-copy">
          <p className="av-eyebrow"><i/> AI INTERVIEW WORKSPACE</p>
          <h1>Your next interview <em>starts here.</em></h1>
          <p className="av-lead">Practice real interviews with AI, identify your skill gaps, and build the confidence to land your next opportunity.</p>
          <div className="av-actions"><button type="button" className="av-primary" onClick={onStart}>Start Free Interview <span>→</span></button><button type="button" className="av-secondary" onClick={() => onSection("how-it-works")}>Explore Acevia</button></div>
          <p className="av-caption">Voice · Technical · Coding practice</p>
        </div>
        <InterviewVisual />
      </section>
      <section id="features" className="av-section">
        <p className="av-kicker">THE WORKSPACE</p><h2>Practice your way</h2>
        <p className="av-section-lead">Choose a format that fits the skills you want to build.</p>
        <div className="av-tool-grid">{tools.map(([title, description], index) => <article className="av-tool" key={title}>
          <span className="av-tool-number">0{index + 1}</span><h3>{title}</h3><p>{description}</p>
        </article>)}</div>
      </section>
      <section id="how-it-works" className="av-section av-steps">
        <p className="av-kicker">HOW IT WORKS</p><h2>From first session to next step</h2>
        <div className="av-step-list">{[["Create an account", "Sign in with email or Google."], ["Choose your practice", "Pick an interview format or coding workspace."], ["Review your progress", "Use session feedback to guide your next round."]].map(([title, detail], i) => <div key={title}><span>{i + 1}</span><div><h3>{title}</h3><p>{detail}</p></div></div>)}</div>
      </section>
      <section id="about" className="av-about"><div><p className="av-kicker">ABOUT ACEVIA</p><h2>A workspace for interview preparation.</h2><p>Build confidence through focused practice, feedback and saved progress.</p></div><button type="button" className="av-primary" onClick={onStart}>Get started →</button></section>
      <section id="pricing" className="av-section"><p className="av-kicker">PLANS</p><h2>Start practising for free</h2><p>Interview practice is available with your account. Study Plan Plus provides access to the full DSA library and notes.</p><button className="av-secondary" onClick={onStart}>Get started →</button></section>
      <section className="av-section"><p className="av-kicker">FAQ</p><h2>Common questions</h2>
        <details><summary>Do I need a resume?</summary><p>You can start an interview without uploading a resume.</p></details>
        <details><summary>Where can I find my feedback?</summary><p>Open Interview history in your workspace after completing a round.</p></details>
      </section>
    </main>
    <footer className="av-footer"><strong>Acevia</strong><span>© {new Date().getFullYear()} Acevia</span><a href="mailto:acevia.support@gmail.com">Support</a><a href="/privacy-policy.html">Privacy</a></footer>
  </>;
}
