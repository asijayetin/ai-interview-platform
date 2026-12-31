import { useEffect, useState } from "react";
import { getToken } from "./authStorage";
import "./CommunicationPractice.css";

const api = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : ""))
  .replace(/\/+$/, "").replace(/\/api$/i, "");
const exercises = [
  { title:"Clarify a request", skill:"Active listening", level:"Beginner", prompt:"A teammate asks you to finish a report soon. How would you clarify the deadline and expected format?", tips:["Ask for a specific deadline","Confirm the expected format","Repeat the agreed next step"] },
  { title:"Introduce yourself", skill:"Clear speaking", level:"Beginner", prompt:"Introduce yourself to an interviewer in three or four sentences. Include your background, a relevant strength and your goal.", tips:["Name your background","Give a relevant example","Connect it to the role"] },
  { title:"Give constructive feedback", skill:"Feedback", level:"Intermediate", prompt:"A colleague repeatedly misses handoff details. Write a respectful message describing the impact and proposing a solution.", tips:["Describe the observed behaviour","Explain the impact","Suggest a next step"] },
  { title:"Explain a technical idea", skill:"Structured answers", level:"Intermediate", prompt:"Explain an API to a non-technical stakeholder using a simple example.", tips:["Use plain language","Include a concrete example","Check understanding"] },
  { title:"Deliver a project pitch", skill:"Presentation", level:"Intermediate", prompt:"Pitch a project idea in thirty seconds to a potential teammate.", tips:["Identify the audience","State the problem","Describe the benefit"] },
  { title:"Tell a STAR story", skill:"Interview English", level:"Intermediate", prompt:"Describe a time you resolved a difficult project problem using situation, task, action and result.", tips:["Set brief context","Describe your own action","State the outcome"] },
  { title:"Join a group discussion", skill:"Collaboration", level:"Beginner", prompt:"A group disagrees about a deadline. Offer a balanced view and invite another perspective.", tips:["Acknowledge another view","Give a reason","Invite input"] },
  { title:"Write a status update", skill:"Professional writing", level:"Beginner", prompt:"Write a short update about a blocked task and the help you need.", tips:["State completed work","Name the blocker","Request a next step"] },
  { title:"Reschedule a meeting", skill:"Professional writing", level:"Beginner", prompt:"Write a polite message asking to move a meeting to another day.", tips:["Give brief context","Offer alternatives","Confirm the next step"] },
  { title:"Explain a project", skill:"Structured answers", level:"Intermediate", prompt:"Explain your project to a new teammate, including its goal and the flow of data.", tips:["Name the goal","Describe the components","Explain the data flow"] },
  { title:"Handle an unknown answer", skill:"Interview English", level:"Beginner", prompt:"An interviewer asks about a tool you have not used. Respond honestly and outline how you would learn it.", tips:["Acknowledge the gap","Connect related knowledge","Offer a learning approach"] },
  { title:"Summarize a proposal", skill:"Active listening", level:"Intermediate", prompt:"Summarize a colleague's proposal before raising one question about it.", tips:["Paraphrase accurately","Check understanding","Ask a focused question"] }
];

export default function CommunicationPractice() {
  const [selected,setSelected] = useState(0);
  const [answer,setAnswer] = useState("");
  const [review,setReview] = useState(false);
  const [history,setHistory] = useState([]);
  const [loadState,setLoadState] = useState("loading");
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  const [attempt,setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch(api + "/api/workspace/communication", {
      headers:{ Authorization:"Bearer " + getToken() }, signal:controller.signal
    }).then(async r => {
      if (!r.ok) throw Error(r.status === 401 ? "Please sign in again to save progress." :
        r.status === 404 ? "The server needs the latest workspace routes. Restart or redeploy the backend." : "Could not load saved progress.");
      return r.json();
    }).then(d => { setHistory(d.data?.attempts || []); setLoadState("ready"); })
      .catch(e => { if (!controller.signal.aborted) { setLoadState("error"); setMessage(e.message || "Cannot reach the server."); } });
    return () => controller.abort();
  }, [attempt]);
  const exercise = exercises[selected];
  const words = answer.trim() ? answer.trim().split(/\s+/).length : 0;
  const save = async () => {
    if (loadState !== "ready" || busy) return;
    setBusy(true);
    const next = [{ title:exercise.title, skill:exercise.skill, answer:answer.trim(), date:new Date().toISOString() }, ...history].slice(0, 50);
    try {
      const r = await fetch(api + "/api/workspace/communication", {
        method:"PUT", headers:{ Authorization:"Bearer " + getToken(), "Content-Type":"application/json" },
        body:JSON.stringify({ data:{ attempts:next } })
      });
      if (!r.ok) throw Error();
      setHistory(next); setMessage("Practice saved to your account.");
    } catch { setMessage("Could not save. Check your connection and try again."); }
    finally { setBusy(false); }
  };
  return <main className="fw-page communication-practice">
    <p className="fw-kicker">ACEVIA / LEARNING</p>
    <h1>Communication Skills</h1>
    <p className="fw-intro">Build confidence with short workplace scenarios and structured self-review.</p>
    {message && <div className="cp-notice" role="status">{message} {loadState === "error" && <button className="fw-button" onClick={()=>{setMessage("");setLoadState("loading");setAttempt(n=>n+1);}}>Retry</button>}</div>}
    <div className="cp-stats">
      <div><small>Practice scenarios</small><strong>{exercises.length}</strong></div>
      <div><small>Skills covered</small><strong>{new Set(exercises.map(e=>e.skill)).size}</strong></div>
      <div><small>Saved attempts</small><strong>{loadState==="ready"?history.length:"—"}</strong></div>
    </div>
    <div className="cp-layout">
      <section className="fw-card cp-list"><h2>Choose a scenario</h2>
        {exercises.map((e,i)=><button key={e.title} className={selected===i?"cp-selected":""} aria-pressed={selected===i} onClick={()=>{setSelected(i);setAnswer("");setReview(false);if(loadState==="ready")setMessage("");}}>
          <small>{e.skill} · {e.level}</small><strong>{e.title}</strong>
        </button>)}
      </section>
      <section className="fw-card cp-editor">
        <p className="fw-kicker">PRACTICE SCENARIO</p><h2>{exercise.title}</h2><p>{exercise.prompt}</p>
        <label htmlFor="communication-answer">Your response</label>
        <textarea id="communication-answer" rows={7} placeholder="Write your response here…" value={answer} onChange={e=>{setAnswer(e.target.value);setReview(false);}}/>
        <small>{words} words</small>
        <div className="cp-actions"><button className="fw-primary" disabled={words<3} onClick={()=>setReview(true)}>Review response</button>
          {review && <button className="fw-button" disabled={loadState!=="ready"||busy} onClick={save}>Save practice</button>}</div>
        {review && <div className="cp-review"><h3>Self-review checklist</h3><p>Check your response against these points.</p>
          {exercise.tips.map(t=><label key={t}><input type="checkbox"/> {t}</label>)}
          <small>This checklist is a guided self-review.</small></div>}
      </section>
    </div>
    <section className="fw-card"><h2>Practice history</h2>
      {loadState==="loading" ? <p>Loading history…</p> : history.length ? history.map((h,i)=><details className="fw-row" key={h.date+i}><summary>{h.title} · {new Date(h.date).toLocaleDateString()}</summary><p>{h.answer}</p></details>)
        : <p>{loadState==="error"?"Saved history is currently unavailable.":"Your saved responses will appear here."}</p>}
    </section>
  </main>;
}
