import { getToken } from "./authStorage";
import { useEffect, useState } from "react";
const api = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : "")).replace(/\/+$/, "").replace(/\/api$/i, "");
export default function Analytics({ onNavigate }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const c = new AbortController();
    fetch(api + "/api/interviews", { headers: { Authorization: "Bearer " + getToken() }, signal: c.signal })
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(d => setRows((d.interviews || []).slice().sort((a,b) => new Date(a.createdAt)-new Date(b.createdAt))))
      .catch(() => { if (!c.signal.aborted) setError(true); });
    return () => c.abort();
  }, []);
  const scored = (rows || []).filter(r => r.score != null && Number.isFinite(Number(r.score)));
  const recent = scored.slice(-12);
  const metrics = [["score","Overall"],["communicationScore","Communication"],["relevanceScore","Relevance"],["clarityScore","Clarity"]];
  const skills = metrics.slice(1).map(([key,label]) => { const values = scored.filter(r => r[key] != null && Number.isFinite(Number(r[key]))); return {label, value: values.length ? values.reduce((s,r) => s+Number(r[key]),0)/values.length : null}; });
  return <main className="analytics-page"><p className="overview-kicker">PERFORMANCE</p><h1>Analytics</h1><p>Progress from your saved interview evaluations.</p>
    {error ? <p role="alert">Could not load analytics. Refresh to try again.</p> : !rows ? <p>Loading analytics…</p> : <>
      <div className="overview-metrics"><article><small>Sessions</small><strong>{rows.length}</strong></article><article><small>Evaluated</small><strong>{scored.length}</strong></article>
        <article><small>Average score</small><strong>{scored.length ? (scored.reduce((s,r)=>s+Number(r.score),0)/scored.length*10).toFixed(0) : "—"} <em>/100</em></strong></article></div>
      <section className="studio-panel"><h2>Score progression</h2>
        {recent.length < 2 ? <p>Complete two evaluated rounds to see a trend.</p> : <svg viewBox="0 0 600 150" role="img" aria-label="Recent overall interview scores">
          {[0,1,2].map(i => <path key={i} d={`M 10 ${10+i*65} H 590`} stroke="#344650"/>)}
          <polyline fill="none" stroke="#5eead4" strokeWidth="3" points={recent.map((r,i)=>`${10+i*580/(recent.length-1)},${140-Math.max(0,Math.min(10,Number(r.score)))*13}`).join(" ")}/>
        </svg>}
      </section>
      <section className="studio-panel"><h2>Skill performance</h2>{skills.map(s => <div className="analytics-skill" key={s.label}><span>{s.label}</span><strong>{s.value == null ? "No evidence" : Math.round(s.value*10)+"/100"}</strong><i><b style={{width: (s.value == null ? 0 : Math.max(0,Math.min(100,s.value*10)))+"%"}}/></i></div>)}</section>
      <button className="overview-text-button" onClick={() => onNavigate("interview-report")}>View interview history →</button>
    </>}
  </main>;
}
