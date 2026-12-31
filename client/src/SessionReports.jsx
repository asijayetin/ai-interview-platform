import {SmartSelect} from "./SelectionControls";
import {SearchField} from "./PerformanceSummary";
import { getToken } from "./authStorage";
import { useEffect, useState } from "react";

const api = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : "")).trim().replace(/\/+$/, "").replace(/\/api$/i, "");
const date = value => value && !Number.isNaN(Date.parse(value)) ? new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "Date unavailable";
const dimensions = [["relevanceScore", "Relevance"], ["communicationScore", "Communication"], ["clarityScore", "Clarity"]];
const completed = session => session.voiceComplete === true || (session.score != null && Number.isFinite(Number(session.score)));

export default function SessionReports({ onStart, onResume }) {
  const [sessions, setSessions] = useState([]);
  const [selected, setSelected] = useState(() => sessionStorage.getItem("reportSessionId"));
  useEffect(() => { sessionStorage.removeItem("reportSessionId"); }, []);
  const [filter, setFilter] = useState("Completed");
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("All");
  const [sort, setSort] = useState("Newest");
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const loadingTimer = window.setTimeout(() => setStatus("loading"), 0);
    fetch(api + "/api/interviews", { headers: { Authorization: "Bearer " + getToken() }, signal: controller.signal })
      .then(async r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(data => { setSessions((data.interviews || []).slice().sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt))); setStatus("ready"); })
      .catch(() => { if (!controller.signal.aborted) setStatus("error"); });
    return () => { window.clearTimeout(loadingTimer); controller.abort(); };
  }, [attempt]);
  const session = sessions.find(s => s._id === selected);
  if (session) return <section className="session-report-detail">
    <button className="report-back" onClick={() => setSelected(null)}>← All reports</button>
    <div className="session-report-heading"><div><p className="interview-report-section-kicker">SESSION REPORT</p><h2>{session.interviewType || "Interview"} interview</h2><p>{session.role} · {date(session.createdAt)}</p></div>
      <div className="session-score"><strong>{session.score == null ? "—" : Math.round(session.score*10)}</strong><span>/ 100</span></div>
    </div>
    <div className="session-dimensions">{dimensions.filter(([key]) => session[key] != null).map(([key,label]) => <article key={key}><strong>{label}</strong><span>{session[key]}/10</span><i><b style={{width: Math.max(0,Math.min(10, Number(session[key]))) * 10 + "%"}}/></i></article>)}</div>
    {session.feedback && <article className="session-report-block"><h3>Overall feedback</h3><p>{session.feedback}</p></article>}
    {session.improvements && <article className="session-report-block"><h3>What to improve</h3><p>{session.improvements}</p></article>}
    {session.interviewType === "Coding" && <article className="session-report-block"><h3>Assessment integrity</h3>
      <p>{session.integrityEvents?.length ? `${session.integrityEvents.length} recorded interruptions.` : "No interruptions recorded."} Browser events provide a limited record of activity.</p>
      {session.integrityEvents?.length > 0 && <ul>{[["tab-hidden","Tab switches"],["window-blur","Window focus losses"],["fullscreen-exit","Fullscreen exits"]].map(([kind,label])=><li key={kind}>{label} · {session.integrityEvents.filter(e=>e.kind===kind).length}</li>)}</ul>}
    </article>}
    {session.voiceReport && <article className="session-report-block"><h3>Practice insights</h3>
      {session.voiceReport.dimensions?.length ? session.voiceReport.dimensions.map(d=><div className="av-skill" key={d.name}>
        <span>{d.name}</span><b>{d.score==null?"Not assessed":d.score+"/100"}</b><i><em style={{width:(d.score ?? 0)+"%"}}/></i><p>{d.evidence}</p></div>) :
      Object.entries(session.voiceReport.scores || {}).filter(([key])=>key!=="overall").map(([key,score])=>
        <div className="av-skill" key={key}><span>{key.replace(/([A-Z])/g," $1")}</span><b>{score==null?"Not enough evidence":score+"/100"}</b>
          <i><em style={{width:(score ?? 0)+"%"}}/></i><p>{session.voiceReport.skillEvidence?.[key]}</p></div>)}
      {(session.voiceReport.nextSteps || []).length>0 && <><h3>Next steps</h3><ol>{session.voiceReport.nextSteps.map((s,i)=><li key={i}>{s}</li>)}</ol></>}
    </article>}
    {session.evaluationStatus==="Failed" && session.voicePendingAnswer && <button className="av-button" onClick={()=>{
        sessionStorage.setItem("acevia-active-voice",session._id);onResume?.();
    }}>Retry saved evaluation →</button>}
    <h3 id="session-transcript">Transcript and answer review</h3>
    {(session.answers || []).length ? session.answers.map((answer, index) => {
      const review = session.answerFeedback?.find(r => r.questionIndex === index);
      return <details className="session-answer" key={index}><summary><span>Q{index + 1}</span> {answer.question}</summary>
        <p><strong>Your answer</strong></p><p>{answer.answer || "No response recorded."}</p>
        {review?.strength && <p><strong>What went well</strong><br/>{review.strength}</p>}
        {review?.improvement && <p><strong>Improve</strong><br/>{review.improvement}</p>}
        {review?.strongerApproach && <p><strong>Stronger approach</strong><br/>{review.strongerApproach}</p>}
      </details>;
    }) : <p>No answers were recorded for this session.</p>}
    <div className="onboarding-actions"><button className="overview-primary" onClick={onStart}>Practise again →</button>
      <button onClick={() => {
        const blob = new Blob([JSON.stringify(session, null, 2)], {type:"application/json"});
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a"); link.href = url; link.download = "acevia-interview-report.json"; link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }}>Download report</button>
      <button onClick={() => document.getElementById("session-transcript")?.scrollIntoView({behavior:"smooth"})}>View transcript</button></div>
  </section>;
  const visible = sessions.filter(s => (filter === "All" || (filter === "Completed" ? completed(s) : !completed(s))) &&
    (type === "All" || s.interviewType === type) && [s.role,s.interviewType].join(" ").toLowerCase().includes(query.toLowerCase()))
    .sort((a,b) => sort === "Highest score" ? (b.score ?? -1)-(a.score ?? -1) :
      sort === "Oldest" ? new Date(a.createdAt)-new Date(b.createdAt) : new Date(b.createdAt)-new Date(a.createdAt));
  return <section className="session-report-list">
    <div className="session-list-heading"><div><h2>Session history</h2><p>Open a round to review its score and feedback.</p></div>
      <SearchField value={query} onChange={v=>{setQuery(v);setPage(0);}}/>
      <label>Interview type <SmartSelect value={type} onChange={e=>{setType(e.target.value);setPage(0);}}>{["All","HR","Technical","Coding"].map(t=><option key={t}>{t}</option>)}</SmartSelect></label>
      <label>Status <SmartSelect value={filter} onChange={e => {setFilter(e.target.value);setPage(0);}}>{["Completed","In progress","All"].map(t => <option key={t}>{t}</option>)}</SmartSelect></label>
      <label>Sort <SmartSelect value={sort} onChange={e=>setSort(e.target.value)}>{["Newest","Oldest","Highest score"].map(t=><option key={t}>{t}</option>)}</SmartSelect></label>
    </div>
    {status === "loading" ? <p>Loading reports…</p> : status === "error" ? <p role="alert">Could not load reports. <button onClick={() => setAttempt(n => n + 1)}>Try again</button></p> :
      !visible.length ? <div className="session-report-block"><h3>No sessions found</h3><p>{sessions.length ? "Try another filter." : "Complete an interview to see its report here."}</p><button onClick={onStart}>Start interview →</button></div> :
      <><div className="session-list-rows">{visible.slice(page*10,(page+1)*10).map(s => <button key={s._id} onClick={() => setSelected(s._id)}>
        <span><strong>{s.interviewType || "Interview"} · {s.role || "Practice"}</strong><small>{date(s.createdAt)} · {completed(s) ? "Completed" : "In progress"}{s.interviewMode ? " · " + s.interviewMode : ""}</small></span>
        <span>{s.score == null ? "Unscored" : Math.round(s.score*10) + "/100"} <b>→</b></span>
      </button>)}</div>{visible.length > 10 && <div className="av-form-actions"><button className="av-button" disabled={!page} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page+1} of {Math.ceil(visible.length/10)}</span><button className="av-button" disabled={(page+1)*10>=visible.length} onClick={()=>setPage(p=>p+1)}>Next</button></div>}</>}
  </section>;
}
