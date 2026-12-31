import { useEffect, useState } from "react";
import { getToken } from "./authStorage";
import "./ActivityInsights.css";

const api = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : ""))
  .replace(/\/+$/, "").replace(/\/api$/i, "");
const isScored = r => r.score != null && Number.isFinite(Number(r.score)) && Number(r.score) >= 0 && Number(r.score) <= 10;
const dayStart = date => { const d = new Date(date); d.setHours(0,0,0,0); return d; };
const shift = (date, days) => { const d = new Date(date); d.setDate(d.getDate()+days); return d; };
const avg = rows => rows.length ? rows.reduce((s,r)=>s+Number(r.score),0)/rows.length : null;
const formatScore = n => n == null ? "—" : n.toFixed(1)+"/10";

function dailyActivity(rows, end, days) {
  return Array.from({length:days},(_,i)=>{
    const date = shift(dayStart(end), i-days+1);
    const next = shift(date,1);
    const sessions = rows.filter(r=>new Date(r.createdAt)>=date && new Date(r.createdAt)<next);
    return { date, count:sessions.length, score:avg(sessions.filter(isScored)) };
  });
}

export default function ActivityInsights({ coding, onNavigate }) {
  const [rows,setRows] = useState(null);
  const [error,setError] = useState("");
  const [retry,setRetry] = useState(0);
  const [period,setPeriod] = useState(0);
  useEffect(()=>{
    const controller = new AbortController();
    fetch(api+"/api/interviews",{headers:{Authorization:"Bearer "+getToken()},signal:controller.signal})
      .then(r=>{if(!r.ok)throw Error(r.status===401?"Please sign in again.":"Could not load activity.");return r.json();})
      .then(d=>{setRows(d.interviews||[]);setError("");})
      .catch(e=>{if(!controller.signal.aborted)setError(e.message||"Could not load activity.");});
    return ()=>controller.abort();
  },[retry]);
  const all = (rows||[]).filter(r=>!coding || r.interviewType==="Coding");
  const today = dayStart(new Date());
  const monday = shift(today,-((today.getDay()+6)%7)-period*7);
  const start = coding ? shift(today,-29) : monday;
  const end = coding ? shift(today,1) : shift(monday,7);
  const selected = all.filter(r=>new Date(r.createdAt)>=start && new Date(r.createdAt)<end);
  const scored = selected.filter(isScored);
  const days = dailyActivity(selected, coding ? today : shift(monday,6), coding ? 30 : 7);
  const max = Math.max(1,...days.map(d=>d.count));
  const previous = all.filter(r=>new Date(r.createdAt)>=shift(start,coding?-30:-7)&&new Date(r.createdAt)<start);
  const recent = selected.slice().sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).slice(0,8);
  const trend = scored.slice().sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt)).slice(-12);
  const points = trend.map((r,i)=>[20+i*360/Math.max(1,trend.length-1),150-Number(r.score)*13]);
  return <main className="fw-page insight-page">
    <p className="fw-kicker">ACEVIA / INSIGHTS</p><h1>{coding?"Coding Analytics":"Weekly Progress"}</h1>
    <p className="fw-intro">{coding?"Track your coding interview performance and spot improvement opportunities.":"Review your practice rhythm and evaluated results week by week."}</p>
    <div className="insight-toolbar"><span>{coding?"Last 30 days":monday.toLocaleDateString(undefined,{month:"short",day:"numeric"})+" – "+shift(monday,6).toLocaleDateString(undefined,{month:"short",day:"numeric"})}</span>
      {!coding && <div><button className="fw-button" disabled={period>=12} onClick={()=>setPeriod(p=>p+1)}>Previous week</button> <button className="fw-button" disabled={!period} onClick={()=>setPeriod(p=>p-1)}>Next week</button></div>}
    </div>
    {error ? <div className="fw-status" role="alert">{error} <button className="fw-button" onClick={()=>setRetry(n=>n+1)}>Retry</button></div> :
      rows===null ? <p role="status">Loading activity…</p> : <>
      <div className="insight-metrics">
        {[["Sessions",selected.length],["Evaluated",scored.length],["Average score",formatScore(avg(scored))],["Previous period",previous.length+" sessions"]].map(([label,value])=><div key={label}><small>{label}</small><strong>{value}</strong></div>)}
      </div>
      <div className="insight-charts">
        <section className="fw-card"><h2>Practice activity</h2><p>Saved sessions by day</p>
          <div className={"insight-bars"+(coding?" insight-bars-month":"")}>
            {days.map((d,i)=><div key={d.date.toISOString()} title={d.date.toLocaleDateString()+": "+d.count+" sessions"}>
              <span>{d.count||""}</span><i><b style={{height:(d.count?d.count/max*100:2)+"%"}}/></i>
              <small>{coding?(i%5===0?d.date.getDate():""):d.date.toLocaleDateString(undefined,{weekday:"short"})}</small>
            </div>)}
          </div>
          {!selected.length && <p>No sessions in this period yet.</p>}
        </section>
        <section className="fw-card"><h2>Score trend</h2><p>Evaluated rounds out of 10</p>
          {trend.length>=2 ? <svg viewBox="0 0 400 170" className="insight-trend" role="img" aria-label="Evaluated score trend">
            {[20,85,150].map(y=><path key={y} d={`M20 ${y} H380`} stroke="#354548" strokeDasharray="4 4"/>)}
            <polyline points={points.map(p=>p.join(",")).join(" ")} fill="none" stroke="#2dd4bf" strokeWidth="3"/>
            {points.map(([x,y],i)=><circle key={trend[i]._id} cx={x} cy={y} r="4" fill="#5eead4"><title>{formatScore(Number(trend[i].score))}</title></circle>)}
          </svg> : <div className="insight-empty">Complete two evaluated rounds in this period to see a trend.</div>}
        </section>
      </div>
      <section className="fw-card"><h2>{coding?"Recent coding rounds":"Recent activity"}</h2>
        {recent.length ? recent.map(r=><article className="insight-row" key={r._id}><div><strong>{r.role||r.interviewType}</strong><p>{new Date(r.createdAt).toLocaleDateString()} · {r.interviewType}{r.codingLanguage?" · "+r.codingLanguage:""}</p></div>
          <span>{isScored(r)?formatScore(Number(r.score)):"Not evaluated"}</span>
          <button className="fw-button" onClick={()=>{sessionStorage.setItem("reportSessionId",r._id);onNavigate("interview-report");}}>View report</button></article>) :
          <div className="insight-empty">No {coding?"coding ":""}sessions in this period. <button className="fw-button" onClick={()=>onNavigate(coding?"dsa-sheet":"interview-hub")}>{coding?"Open DSA Sheet":"Start interview"} →</button></div>}
      </section>
    </>}
  </main>;
}
