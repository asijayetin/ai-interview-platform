import { useEffect, useRef, useState } from "react";
import BrandMark from "./BrandMark";
import WorkspaceStory from "./WorkspaceStory";
import "./PublicHome.css";

const tools = [
  ["Interview practice", "Adaptive HR and technical conversations", "interview"],
  ["Voice interview", "Practice speaking with an AI interviewer", "voice"],
  ["Coding interview", "Solve role-focused coding problems", "coding"],
];

function ToolIllustration({ index }) {
  return <svg className="av-tool-illustration" viewBox="0 0 220 74" aria-hidden="true">
    {index === 0 ? <><path d="M8 39h20l6-12 8 25 9-40 9 48 10-32 8 16 8-5h25l8-12 9 23 9-36 10 43 9-29 8 16h42"/><circle cx="205" cy="39" r="4"/></> :
      index === 1 ? <><path d="M55 12h91a9 9 0 0 1 9 9v25a9 9 0 0 1-9 9H91l-18 12V55H55a9 9 0 0 1-9-9V21a9 9 0 0 1 9-9Z"/><path d="M67 28h65M67 39h43"/></> :
      <><rect x="29" y="9" width="163" height="56" rx="8"/><path d="M29 22h163M83 33l-12 10 12 10m49-20 12 10-12 10m-19-22-12 24"/><circle cx="40" cy="16" r="2"/><circle cx="48" cy="16" r="2"/></>}
  </svg>;
}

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
        <div className="av-question"><span>{preview === "Interview" ? "AI INTERVIEWER" : preview === "Resume" ? "RESUME REVIEW" : "TECHNICAL PRACTICE"}</span><strong>{preview === "Interview" ? "Tell me about a challenge you solved." : preview === "Resume" ? "Highlight your project impact and relevant skills." : "How would you find a duplicate in an array?"}</strong></div>
      </div>
      <div className="av-session-foot"><span className="av-mic" aria-hidden="true">◉</span> Voice practice <span className="av-live">● Ready</span></div>
    </div>
    <div className="av-hero-badge av-hero-badge-left" aria-hidden="true"><span>✓</span> Resume match · 78%</div>
    <div className="av-hero-badge av-hero-badge-right" aria-hidden="true"><span>↗</span> Score up 6 points</div>
    <div className="av-float"><span aria-hidden="true">↗</span><div><strong>Communication feedback</strong><small>Sample preview</small></div></div>
    <div className="av-preview-controls" aria-label="Product preview">
      {["Interview","Resume","Technical"].map(p=><button key={p} aria-pressed={preview===p} onClick={()=>setPreview(p)}>{p}</button>)}
      <p>{preview === "Interview" ? "Sample readiness 78/100" : preview === "Resume" ? "Sample role match 82%" : "Sample technical assessment 74/100"}</p>
    </div>
  </div>;
}

function HeroConnections() {
  const curves = [
    "M-40 40 C230 42 260 240 540 290 S850 355 1000 400",
    "M-40 180 C230 175 310 300 530 335 S790 380 1000 400",
    "M-40 340 C220 330 340 410 550 400 S800 410 1000 400",
    "M-40 520 C220 505 330 440 550 430 S830 405 1000 400",
    "M-40 700 C250 680 360 500 560 460 S830 420 1000 400",
    "M2040 60 C1780 65 1700 250 1450 310 S1120 370 1000 400",
    "M2040 230 C1770 230 1680 325 1460 360 S1160 390 1000 400",
    "M2040 510 C1770 500 1690 445 1450 430 S1160 405 1000 400",
    "M2040 700 C1760 690 1650 520 1430 465 S1150 420 1000 400"
  ];
  return <div className="av-hero-connections" aria-hidden="true">
    <svg viewBox="0 0 2000 760" preserveAspectRatio="none">
      {curves.map((d,i)=><g key={d}>
        <path d={d} className="av-connection-path"/>
        <circle r="3" className="av-connection-dot"><animateMotion dur={`${16+i%3*3}s`} begin={`-${i*2}s`} repeatCount="indefinite" path={d}/></circle>
      </g>)}
    </svg>
  </div>;
}

const practiceTopics = ["Mock interviews", "System design", "Data structures", "Resume review", "Communication", "Coding practice", "Problem solving", "Career insights"];

function PracticeTicker() {
  return <div className="av-topic-ticker" aria-label="Practice topics">
    <div className="av-topic-track">
      {[0,1].map(copy=><div className="av-topic-list" key={copy} aria-hidden={copy===1}>
        {practiceTopics.map(topic=><span key={topic}>{topic}<i>✦</i></span>)}
      </div>)}
    </div>
  </div>;
}

function SampleInsights() {
  return <section className="av-insights" aria-labelledby="av-insights-title">
    <div className="av-insights-copy">
      <p className="av-kicker">MEET ACEVIA</p>
      <h2 id="av-insights-title">Practice with a clearer picture.</h2>
      <p>Rehearse interviews, review your resume and see which skills to focus on before your next opportunity.</p>
    </div>
    <div className="av-insights-cards">
      <article className="av-insight-card">
        <div className="av-insight-heading"><span>Interview score</span><small>SAMPLE</small></div>
        <strong className="av-insight-value">87<span>/100</span></strong>
        <p className="av-insight-pill">↗ +6 vs last session</p>
        <svg className="av-mini-chart" viewBox="0 0 240 65" role="img" aria-label="Illustrative upward interview score trend">
          <path d="M2 55 Q25 49 42 44 T76 43 T110 31 T143 34 T177 19 T238 7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
          <circle cx="238" cy="7" r="4" fill="currentColor"/>
        </svg>
        <div className="av-insight-row"><span>Communication</span><b>88</b></div>
        <div className="av-insight-row"><span>Structure</span><b>81</b></div>
      </article>
      <article className="av-insight-card">
        <div className="av-insight-heading"><span>Resume match</span><small>SAMPLE</small></div>
        <div className="av-match-summary"><div className="av-match-ring" aria-hidden="true"><span>78</span></div><div><strong>Strong match</strong><small>5 of 7 skills covered</small></div></div>
        <div className="av-match-bar" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/></div>
        <div className="av-insight-row"><span>Covered</span><b>5</b></div>
        <div className="av-insight-row"><span>To improve</span><b>2</b></div>
      </article>
    </div>
  </section>;
}

const formats = [
  ["01", "Set your direction", "Choose a target role and the kind of interview you want to practise."],
  ["02", "Rehearse aloud", "Answer questions by voice or use text practice to refine your responses."],
  ["03", "Solve a challenge", "Work through coding problems with a language-specific editor and tests."],
  ["04", "Review and repeat", "Read your feedback and use your saved history to plan the next session."],
];
const audiences = [
  ["Students & graduates", "Prepare for campus interviews, technical rounds and your first role."],
  ["Working professionals", "Rehearse role changes, project discussions and behavioural questions."],
  ["Coding learners", "Build problem-solving confidence with topic-wise DSA practice."],
];

function VoicePreview() {
  const voices = [["Isha", "Female voice"], ["Rohit", "Male voice"]];
  return <section className="av-voice-section">
    <div><p className="av-kicker">VOICE PRACTICE</p><h2>Find a voice that feels natural.</h2>
      <p>Choose an interviewer voice during audio setup. Check your microphone and speaker before you begin.</p>
    </div>
    <div className="av-voice-card"><p className="av-kicker">INTERVIEWER VOICES</p>
      <div>{voices.map(([name, detail]) => <article key={name}><span className="av-voice-bars" aria-hidden="true">▂▅▇▃▆</span><strong>{name}</strong><small>{detail}</small></article>)}</div>
      <small>Available voices depend on your browser and device.</small>
    </div>
  </section>;
}

const paths = [
  ["Interview practice", "Build confidence in HR and technical rounds with role-focused questions.", "interview-hub"],
  ["Coding & DSA", "Explore coding practice and work through topic-wise problems in your language.", "practice"],
  ["Resume review", "Review your resume and identify skills to strengthen for a target role.", "resume-review"],
];

function PracticePaths({ onExplore }) {
  const [selected, setSelected] = useState(0);
  return <section className="av-path-section" aria-labelledby="av-path-title">
    <div><p className="av-kicker">YOUR PRACTICE PATH</p><h2 id="av-path-title">Where would you like to start?</h2>
      <p>Explore a practice path and see what you can work on in Acevia.</p></div>
    <div className="av-path-grid">
      {paths.map(([title,description],index)=><button type="button" key={title} aria-pressed={selected===index} onClick={()=>setSelected(index)}>
        <span>0{index+1}</span><strong>{title}</strong><small>{description}</small>
      </button>)}
    </div>
    <div className="av-path-detail"><span>Selected path · {paths[selected][0]}</span><button type="button" className="av-primary" onClick={()=>onExplore(paths[selected][2])}>Get started →</button></div>
  </section>;
}

const learnerScenarios = [
  ["Campus preparation", "Rehearse a first interview, then review how clearly you explained your projects.", "Student"],
  ["Technical rounds", "Work through a coding challenge and use the test results to refine your solution.", "Developer"],
  ["Career transition", "Practise describing transferable skills for a new role.", "Professional"],
  ["Resume review", "Compare your resume with a target role and identify areas to strengthen.", "Job seeker"],
  ["Communication", "Rehearse a behavioural answer and review your structure and clarity.", "Interview candidate"],
];

function LearnerHighlights() {
  const track=useRef(null);
  const [paused,setPaused]=useState(false);
  const [engaged,setEngaged]=useState(false);
  const [reduced,setReduced]=useState(()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(()=>{
    const media=window.matchMedia("(prefers-reduced-motion: reduce)");
    const update=()=>setReduced(media.matches);
    media.addEventListener("change",update);
    return ()=>media.removeEventListener("change",update);
  },[]);
  useEffect(()=>{
    const el=track.current;
    if(!el||paused||engaged||reduced)return;
    let frame=0,last=0,position=el.scrollLeft;
    const tick=time=>{
      if(last && !document.hidden){
        const max=el.scrollWidth-el.clientWidth;
        if(max>0){
          position+=Math.min(time-last,50)*.025;
          if(position>=max)position=0;
          el.scrollLeft=position;
        }
      }
      last=time;frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[paused,engaged,reduced]);
  const move=direction=>{
    const el=track.current;
    if(el)el.scrollBy({left:direction*Math.max(260,el.clientWidth*.55),behavior:reduced?"instant":"smooth"});
  };
  return <section className="av-learner-section" aria-labelledby="av-learner-title">
    <div className="av-learner-heading"><div><p className="av-kicker">LEARNER WORKSPACE</p>
      <h2 id="av-learner-title">Practice for your next step.</h2>
      <p>Explore example ways to use Acevia for different preparation goals.</p></div>
      <div className="av-carousel-controls">
        {!reduced&&<button type="button" onClick={()=>setPaused(!paused)}>{paused?"Play":"Pause"}</button>}
        <button type="button" aria-label="Previous cards" onClick={()=>move(-1)}>←</button>
        <button type="button" aria-label="Next cards" onClick={()=>move(1)}>→</button>
      </div>
    </div>
    <div className="av-learner-track" ref={track} tabIndex={0} aria-label="Example learner paths"
      onPointerEnter={()=>setEngaged(true)} onPointerLeave={()=>setEngaged(false)}
      onFocus={()=>setEngaged(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setEngaged(false);}}>
      {learnerScenarios.map(([title,description,role],i)=><article className="av-learner-card" key={title}>
        <span className="av-learner-tag">EXAMPLE · 0{i+1}</span>
        <h3>{title}</h3><p>{description}</p>
        <div><span aria-hidden="true">{role.slice(0,2).toUpperCase()}</span><strong>{role}</strong></div>
      </article>)}
    </div>
  </section>;
}

function LandingFAQ() {
  const questions = [
    ["Do I need a resume?", "You can start an interview without uploading a resume. Add one when you want to practise with more context."],
    ["Where can I find my feedback?", "Open Interview history in your workspace after completing a round."],
    ["Can I practise coding in my preferred language?", "Coding practice supports Java, C++, Python, JavaScript and C#. Choose your language when setting up a session."],
    ["How does the Study Plan work?", "Study Plan Plus opens the DSA library and language notes for 30 days. Check your workspace for current access."],
  ];
  const [expanded,setExpanded]=useState(0);
  return <section className="av-section av-faq"><div className="av-faq-heading"><p className="av-kicker">FAQ</p><h2>Common questions</h2></div>
    <div className="av-faq-list">{questions.map(([question,answer],i)=><div className="av-faq-item" key={question}>
      <button type="button" aria-expanded={expanded===i} aria-controls={`av-faq-answer-${i}`} onClick={()=>setExpanded(expanded===i?-1:i)}>
        {question}<span aria-hidden="true">{expanded===i?"−":"+"}</span>
      </button><p id={`av-faq-answer-${i}`} hidden={expanded!==i}>{answer}</p>
    </div>)}</div>
  </section>;
}

export default function PublicHome({ onStart, onSection, onExplore = onStart, onSupport }) {
  return <>
    <main className="av-home">
      <section id="home" className="av-hero">
        <HeroConnections />
        <div className="av-hero-copy">
          <p className="av-eyebrow"><i/> AI INTERVIEW WORKSPACE</p>
          <h1>Your next interview <em>starts here.</em></h1>
          <p className="av-lead">Practice real interviews with AI, identify your skill gaps, and build the confidence to land your next opportunity.</p>
          <div className="av-actions"><button type="button" className="av-primary" onClick={onStart}>Start Free Interview <span>→</span></button><button type="button" className="av-secondary" onClick={() => onSection("how-it-works")}>Explore Acevia</button></div>
          <p className="av-caption">Voice · Technical · Coding practice</p>
        </div>
        <InterviewVisual />
      </section>
      <PracticeTicker />
      <WorkspaceStory onStart={onStart}/>
      <SampleInsights />
      <VoicePreview />
      <section id="features" className="av-section">
        <p className="av-kicker">THE WORKSPACE</p><h2>Practice your way</h2>
        <p className="av-section-lead">Choose a format that fits the skills you want to build.</p>
        <div className="av-tool-grid">{tools.map(([title, description], index) => <article className="av-tool" key={title}>
          <ToolIllustration index={index}/><span className="av-tool-number">0{index + 1}</span><h3>{title}</h3><p>{description}</p>
        </article>)}</div>
      </section>
      <section id="how-it-works" className="av-section av-steps">
        <p className="av-kicker">HOW IT WORKS</p><h2>From first session to next step</h2>
        <div className="av-workflow-grid">{formats.map(([number,title,detail]) => <article key={number}><span>STEP {number}</span><h3>{title}</h3><p>{detail}</p></article>)}</div>
        <button type="button" className="av-primary" onClick={onStart}>Start practising →</button>
      </section>
      <section className="av-section av-audiences"><p className="av-kicker">WHO IT IS FOR</p><h2>Built for your next opportunity.</h2>
        <div className="av-tool-grid">{audiences.map(([title,detail],i)=><article className="av-tool" key={title}><span className="av-tool-number">0{i+1}</span><h3>{title}</h3><p>{detail}</p></article>)}</div>
      </section>
      <PracticePaths onExplore={onExplore}/>
      <section id="about" className="av-about"><div><p className="av-kicker">ABOUT ACEVIA</p><h2>A workspace for interview preparation.</h2><p>Build confidence through focused practice, feedback and saved progress.</p>
        <div className="av-about-tags"><span>Voice practice</span><span>Code challenges</span><span>Skill feedback</span></div>
        <button type="button" className="av-primary" onClick={onStart}>Get started →</button>
      </div><div className="av-about-visual" aria-label="Example practice cycle"><p className="av-kicker">PRACTICE CYCLE</p>
        {["Practice a question", "Review your feedback", "Try the next round"].map((step,i)=><div key={step}><span>{i+1}</span><strong>{step}</strong><i aria-hidden="true">✓</i></div>)}
      </div></section>
      <section id="pricing" className="av-section av-pricing"><p className="av-kicker">PLANS</p><h2>Start practising for free.</h2>
        <p className="av-section-lead">Choose the workspace that fits your preparation.</p>
        <div className="av-plan-grid"><article><p className="av-kicker">EVERYDAY PRACTICE</p><h3>Workspace</h3><strong>₹0 <small>to start</small></strong><p>Interview practice, voice workspace and saved interview history.</p><button className="av-secondary" onClick={onStart}>Get started →</button></article>
        <article><p className="av-kicker">STUDY LIBRARY</p><h3>Study Plan Plus</h3><strong>₹259 <small>/ 30 days</small></strong><p>Topic-wise DSA problems, language notes and a completion certificate. No automatic renewal.</p><button className="av-primary" onClick={onStart}>Explore your workspace →</button></article></div>
      </section>
      <LearnerHighlights/>
      <LandingFAQ/>
    </main>
    <footer className="av-footer">
      <div className="av-footer-main">
        <div className="av-footer-brand"><div><BrandMark/><strong>Acevia</strong></div>
          <p>Interview preparation, coding practice and feedback in one workspace.</p>
        </div>
        <nav aria-label="Footer product links"><strong>Explore</strong>
          <button onClick={()=>onSection("features")}>Practice tools</button>
          <button onClick={()=>onSection("how-it-works")}>How it works</button>
          <button onClick={()=>onSection("pricing")}>Plans</button>
        </nav>
        <nav aria-label="Footer support and legal links"><strong>Support & legal</strong>
          <button onClick={onSupport}>Contact support</button>
          <a href="/privacy-policy.html">Privacy policy</a>
          <a href="/terms.html">Terms of service</a>
        </nav>
      </div>
      <div className="av-footer-bottom"><span>© {new Date().getFullYear()} Acevia. All rights reserved.</span>
        <button onClick={()=>onSection("home")}>Back to top ↑</button>
      </div>
    </footer>
  </>;
}
