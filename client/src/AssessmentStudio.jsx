import { useEffect, useState } from "react";
import { getToken } from "./authStorage";
import "./ActivityInsights.css";
import "./LearningWorkspace.css";
import "./StudyLibrary.css";
const api=(import.meta.env.VITE_API_URL||(import.meta.env.DEV?"http://localhost:5000":"")).replace(/\/+$/,"").replace(/\/api$/i,"");
async function request(path,method="GET",body) {
  const r=await fetch(api+"/api/assessments"+path,{method,headers:{Authorization:"Bearer "+getToken(),"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
  const d=await r.json(); if(!r.ok)throw Error(d.message||"Request failed."); return d;
}
export default function AssessmentStudio({onActiveChange}){
  const [library,setLibrary]=useState(null),[attempt,setAttempt]=useState(null),[error,setError]=useState("");
  const [busy,setBusy]=useState(false),[retry,setRetry]=useState(0),[now,setNow]=useState(()=>Date.now()),[confirm,setConfirm]=useState(false);
  const [filter,setFilter]=useState("All"),[palette,setPalette]=useState(true);
  const active=attempt?.status==="active";
  useEffect(()=>{onActiveChange?.(active);return ()=>onActiveChange?.(false);},[active,onActiveChange]);
  useEffect(()=>{let live=true;request("").then(d=>{if(live){setLibrary(d);setError("");}}).catch(e=>{if(live)setError(e.message);});return ()=>{live=false;};},[retry]);
  useEffect(()=>{if(!attempt||attempt.status!=="active")return;const t=setInterval(()=>setNow(Date.now()),1000);return ()=>clearInterval(t);},[attempt]);
  const run=async fn=>{if(busy)return;setBusy(true);setError("");try{await fn();}catch(e){setError(e.message);}finally{setBusy(false);}};
  const start=id=>run(async()=>{const d=await request("/", "POST",{configId:id});setAttempt(d.attempt);setNow(Date.now());setConfirm(false);});
  const resume=id=>run(async()=>{const d=await request("/"+id);setAttempt(d.attempt);setNow(Date.now());});
  const update=patch=>run(async()=>{
    const next={...attempt,...patch};
    const d=await request("/"+attempt.id,"PUT",{answers:next.answers,marked:next.marked,index:next.index});
    setAttempt(d.attempt);
  });
  const seconds=attempt?Math.max(0,Math.ceil((new Date(attempt.deadline).getTime()-now)/1000)):0;
  useEffect(()=>{if(attempt?.status==="active" && seconds===0 && !busy && !error) { const t=setTimeout(()=>resume(attempt.id),0);return ()=>clearTimeout(t); }},[seconds,attempt?.status,busy,error]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit=()=>run(async()=>{const d=await request("/"+attempt.id+"/submit","POST");setAttempt(d.attempt);setConfirm(false);});
  const back=()=>{setAttempt(null);setRetry(n=>n+1);setError("");setConfirm(false);};
  const q=attempt?.questions?.[attempt.index], report=attempt?.report;
  const review=report?.review||[];
  const best=id=>Math.max(-1,...(library?.attempts||[]).filter(a=>a.configId===id&&a.status==="submitted").map(a=>a.score));
  return <main className={"fw-page learning-workspace "+(attempt?.status==="active"?"exam-page":"")}>
    {error&&<div className="fw-status" role="alert">{error} <button className="fw-button" onClick={()=>attempt?resume(attempt.id):setRetry(n=>n+1)}>Retry</button></div>}
    {!attempt?<><p className="fw-kicker">ACEVIA / LEARNING</p><h1>Assessment Center</h1><p className="fw-intro">Timed practice, saved attempts and detailed answer reviews.</p>
      <div className="study-tabs">{["All","Active","Completed"].map(x=><button key={x} className={filter===x?"active":""} onClick={()=>setFilter(x)}>{x}</button>)}</div>
      {!library?(!error&&<p role="status">Loading assessments…</p>):<>
      {filter==="All"?<div className="learning-grid">{(library.configs||[]).map(c=><article className="learn-card" key={c.id}>
        <small>{c.difficulty} · {c.minutes} min</small><h2>{c.title}</h2><p>{c.topics.join(" · ")}</p>
        <div className="learn-card-footer"><span>{c.count} questions {best(c.id)>=0?" · Best "+best(c.id)+"/"+c.count:""}</span>
        <button className="fw-primary" disabled={busy} onClick={()=>start(c.id)}>Start / resume →</button></div></article>)}</div>:
      <div className="learning-grid">{(library.attempts||[]).filter(a=>a.status===(filter==="Active"?"active":"submitted")).map(a=><article className="learn-card" key={a.id}>
        <h2>{a.title}</h2><p>{new Date(a.createdAt).toLocaleDateString()} · {a.score==null?"In progress":a.score+"/"+a.total}</p>
        <button className="fw-button" disabled={busy} onClick={()=>resume(a.id)}>{a.status==="active"?"Resume":"View report"}</button></article>)}
        {!library.attempts.some(a=>a.status===(filter==="Active"?"active":"submitted"))&&<p>No attempts in this category yet.</p>}</div>}
      </>}</>:report?<><button className="fw-button" onClick={back}>← Assessment Center</button><h1>Assessment report</h1>
      <div className="study-stats">{[["Score",report.correct+"/"+report.total],["Accuracy",report.accuracy==null?"—":report.accuracy+"%"],["Incorrect",report.incorrect],["Unattempted",report.unattempted],["Time",report.seconds+"s"],["Avg / question",report.averageSeconds+"s"]].map(([k,v])=><div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>
      <section className="learn-card"><h2>Topic performance</h2>{Object.entries(report.groups).map(([k,v])=><div className="learn-meter" key={k}><span>{k} · {v.correct}/{v.total}</span><i><b style={{width:100*v.correct/v.total+"%"}}/></i></div>)}</section>
      <section className="learn-card"><h2>Difficulty breakdown</h2>{Object.entries(report.difficulties||{}).map(([k,v])=><div className="learn-meter" key={k}><span>{k} · {v.correct}/{v.total}</span><i><b style={{width:100*v.correct/v.total+"%"}}/></i></div>)}</section>
      <div className="metric-grid"><section className="learn-card"><h2>Answer distribution</h2>
        <div className="category-donut" role="img" aria-label={report.correct+" correct, "+report.incorrect+" incorrect, "+report.unattempted+" unattempted"}
          style={{background:"conic-gradient(#2dd4bf "+100*report.correct/report.total+"%, #ed9a69 0 "+100*(report.correct+report.incorrect)/report.total+"%, #435353 0)"}}/>
        <p>Teal · Correct &nbsp; Orange · Incorrect &nbsp; Gray · Unattempted</p></section>
        <section className="learn-card"><h2>Time by question</h2><p>Time recorded while navigating between questions.</p>
          <div className="histogram" role="img" aria-label="Time spent per question">{review.map((r,i)=><div key={r.id} title={"Question "+(i+1)+": "+r.seconds+"s"}><i style={{height:Math.max(3,90*r.seconds/Math.max(1,...review.map(x=>x.seconds)))+"px"}}/>{review.length<=15&&<small>{i+1}</small>}</div>)}</div></section></div>
      <section className="learn-card"><h2>Recommended revision</h2>{Object.entries(report.groups).filter(([,v])=>v.correct<v.total)
        .sort((a,b)=>a[1].correct/a[1].total-b[1].correct/b[1].total).map(([topic,v])=><div className="insight-row" key={topic}>
          <span>{topic} · {v.correct}/{v.total} correct</span><span>Review the missed questions below</span></div>)}
        {report.correct===report.total&&<p>All answers were correct.</p>}</section>
<section className="learn-card"><h2>Answer review</h2>{report.review.map((r,i)=><details key={r.id}><summary>{i+1}. {r.q} · {r.result}</summary><p>Correct answer: {r.options[r.answer]}</p><p>{r.why}</p></details>)}</section>
      <button className="fw-button" onClick={back}>Back to library</button></>:<>
      <header className="exam-header"><button className="fw-button" onClick={back}>Save & exit</button><strong>{attempt.title}</strong><span role="timer">{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,"0")}</span>
        <button className="fw-primary" disabled={busy} onClick={()=>setConfirm(true)}>Submit test</button></header>
      {confirm&&<div className="fw-status" role="alert">Submit your saved responses? <button className="fw-button" onClick={()=>setConfirm(false)}>Cancel</button> <button className="fw-primary" disabled={busy} onClick={submit}>Confirm</button></div>}
      <div className="exam-layout"><section className="learn-card"><small>QUESTION {attempt.index+1} / {attempt.questions.length}</small><h2>{q.q}</h2>
        {q.options.map((o,i)=><label className="exam-option" key={o}><input type="radio" name="answer" disabled={busy||!seconds} checked={attempt.answers?.[attempt.index]===i}
          onChange={()=>update({answers:{...attempt.answers,[attempt.index]:i}})}/>{o}</label>)}
        <div className="study-actions"><button className="fw-button" disabled={busy||!attempt.index} onClick={()=>update({index:attempt.index-1})}>Previous</button>
          <button className="fw-button" disabled={busy} onClick={()=>update({marked:attempt.marked.includes(attempt.index)?attempt.marked.filter(i=>i!==attempt.index):[...attempt.marked,attempt.index]})}>Mark for review</button>
          <button className="fw-button" disabled={busy} onClick={()=>{const a={...attempt.answers};delete a[attempt.index];update({answers:a});}}>Clear</button>
          <button className="fw-primary" disabled={busy||attempt.index===attempt.questions.length-1} onClick={()=>update({index:attempt.index+1})}>Save & next</button></div></section>
        <aside className="learn-card"><button className="fw-button" onClick={()=>setPalette(!palette)}>{palette?"Hide":"Show"} question palette</button>
          {palette&&<><p>{Object.keys(attempt.answers||{}).length} answered</p><div className="exam-palette">{attempt.questions.map((x,i)=><button key={x.id} disabled={busy} className={"fw-button "+(attempt.answers?.[i]!=null?"answered":"")} onClick={()=>update({index:i})}>{i+1}{attempt.marked.includes(i)?" ⚑":""}</button>)}</div></>}</aside></div>
    </>}
  </main>;
}


