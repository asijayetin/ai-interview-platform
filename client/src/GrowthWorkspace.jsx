import {SmartSelect} from "./SelectionControls";
import { useState, useEffect } from "react";
import { useWorkspace, WorkspaceStatus, request } from "./workspaceApi";
import { evaluated } from "./skillMetrics";
import "./LearningWorkspace.css";
const categories=["Teamwork","Leadership","Conflict resolution","Failure","Problem-solving","Adaptability"];
const prompts=["What was the context and challenge?","What responsibility did you own?","What specific actions did you take?","What changed? Include evidence if available."];
const parts=["Situation","Task","Action","Result"];
const goalFields=[["Target role","text"],["Target company","text"],["Placement deadline","date"],["Weekly interviews","number"],["Weekly coding","number"],["Weekly assessments","number"],["Weekly study minutes","number"],["Resume improvement","text"]];
function Stories(){
  const ws=useWorkspace("star-stories");
  const [draft,setDraft]=useState(null),[step,setStep]=useState(0),[feedback,setFeedback]=useState(false);
  const items=ws.data?.items||[];
  const save=async()=>{const row={...draft,id:draft.id||crypto.randomUUID()};if(await ws.save({...ws.data,items:items.some(x=>x.id===row.id)?items.map(x=>x.id===row.id?row:x):[row,...items]})){setDraft(null);setFeedback(false);}};
  return <><WorkspaceStatus workspace={ws}/><div className="study-actions"><button className="fw-primary" disabled={!ws.data} onClick={()=>{setDraft({"Story title":"",Category:"Teamwork"});setStep(0);setFeedback(false);}}>+ New story</button></div>
    {draft&&<section className="learn-card"><h2>Story workshop</h2><label className="workspace-label">Title<input value={draft["Story title"]||""} onChange={e=>setDraft({...draft,"Story title":e.target.value})}/></label>
      <label className="workspace-label">Competency<SmartSelect value={draft.Category||"Teamwork"} onChange={e=>setDraft({...draft,Category:e.target.value})}>{categories.map(c=><option key={c}>{c}</option>)}</SmartSelect></label>
      <div className="study-tabs">{parts.map((p,i)=><button key={p} className={step===i?"active":""} onClick={()=>setStep(i)}>{i+1}. {p}</button>)}</div>
      <h3>{parts[step]}</h3><p>{prompts[step]}</p><textarea rows={5} value={draft[parts[step]]||""} onChange={e=>setDraft({...draft,[parts[step]]:e.target.value})}/>
      <div className="study-actions"><button className="fw-button" onClick={()=>setStep(Math.min(3,step+1))}>Next stage</button>
      <button className="fw-button" onClick={()=>setFeedback(!feedback)}>Review structure</button><button className="fw-primary" disabled={ws.busy||!draft["Story title"]||parts.some(p=>!draft[p]?.trim())} onClick={save}>Save story</button>
      <button className="fw-button" onClick={()=>setDraft(null)}>Cancel</button></div>
      {feedback&&<p>{parts.filter(p=>!draft[p]?.trim()).length?"Complete every STAR stage. ":"All stages are present. "}Use a concrete action and a measurable result where available.</p>}</section>}
    <div className="learning-grid">{items.map((s,i)=><article className="learn-card" key={s.id||i}><small>{s.Category||"Behavioral"}</small><h2>{s["Story title"]}</h2>
      <p>{s.Situation}</p><button className="fw-button" onClick={()=>{setDraft(s);setStep(0);setFeedback(false);}}>Edit story</button> <button className="fw-button" disabled={ws.busy} onClick={()=>{if(confirm("Delete this story?"))ws.save({...ws.data,items:items.filter((_,n)=>n!==i)});}}>Delete</button></article>)}</div></>;
}
function Profile({onNavigate}){
  const ws=useWorkspace("career-profile");const [edit,setEdit]=useState(false),[draft,setDraft]=useState({});
  const vals=ws.data?.values||{};
  const fields=["Headline","Target roles","Education","Experience","Skills","Projects","Certifications","Career objectives","Resume"];
  const completed=fields.filter(k=>String(vals[k]||"").trim()).length;
  return <><WorkspaceStatus workspace={ws}/><section className="learn-card profile-banner"><div className="profile-avatar">CP</div><div><small>CAREER PROFILE</small><h2>{vals.Headline||"Your professional profile"}</h2><p>{vals["Target roles"]||"Set a target role to personalize your profile."}</p></div>
    <button className="fw-primary" disabled={!ws.data} onClick={()=>{setDraft(vals);setEdit(true);}}>Edit profile</button></section>
    <div className="learn-meter"><span>Profile completion · {Math.round(completed/fields.length*100)}%</span><i><b style={{width:completed/fields.length*100+"%"}}/></i></div>
    {edit&&<section className="learn-card"><div className="workspace-fields">{fields.map(k=><label className="workspace-label" key={k}>{k}<textarea value={draft[k]||""} onChange={e=>setDraft({...draft,[k]:e.target.value})}/></label>)}</div>
      <button className="fw-primary" disabled={ws.busy} onClick={async()=>{if(await ws.save({...ws.data,values:draft}))setEdit(false);}}>Save profile</button> <button className="fw-button" onClick={()=>setEdit(false)}>Cancel</button></section>}
    <div className="metric-grid">{fields.slice(2).map(k=><section className="learn-card" key={k}><h2>{k}</h2><p>{vals[k]||"Not added yet."}</p></section>)}</div>
    <button className="fw-button" onClick={()=>onNavigate("resume-builder")}>Open resume builder →</button></>;
}
function Goals({onNavigate,rows,activity}){
  const ws=useWorkspace("career-goals");const [draft,setDraft]=useState(null);
  const vals=ws.data?.values||{};const start=new Date();start.setDate(start.getDate()-((start.getDay()+6)%7));start.setHours(0,0,0,0);
  const week=evaluated(rows).filter(r=>new Date(r.createdAt)>=start);
  const assessments=(activity?.attempts||[]).filter(a=>a.status==="submitted"&&new Date(a.createdAt)>=start).length;
  const coding=week.filter(r=>r.interviewType==="Coding").length;
  const studyMinutes=activity?.progress?Math.floor((activity.progress.practice||[]).filter(p=>p.time>=+start).reduce((sum,p)=>sum+p.seconds,0)/60):null;
  return <><WorkspaceStatus workspace={ws}/><button className="fw-primary" disabled={!ws.data} onClick={()=>setDraft(vals)}>Edit goals</button>
    {draft&&<section className="learn-card"><div className="workspace-fields">{goalFields.map(([k,type])=><label className="workspace-label" key={k}>{k}<input type={type} min={type==="number"?0:undefined} value={draft[k]||""} onChange={e=>setDraft({...draft,[k]:e.target.value})}/></label>)}</div>
      <button className="fw-primary" disabled={ws.busy} onClick={async()=>{if(await ws.save({...ws.data,values:draft}))setDraft(null);}}>Save goals</button> <button className="fw-button" onClick={()=>setDraft(null)}>Cancel</button></section>}
    <div className="metric-grid">{[["Weekly interviews",week.length,"interview-hub"],["Weekly coding",coding,"coding-interview"],["Weekly assessments",activity?assessments:null,"assessments"],["Timed practice minutes",studyMinutes,"aptitude"]].map(([k,n,link])=><section className="learn-card" key={k}>
      <h2>{k}</h2><p>{n==null?"Activity tracking unavailable":n+(k==="Timed practice minutes"?" minutes":" completed")} / {vals[k==="Timed practice minutes"?"Weekly study minutes":k]||"No target"}</p>
      {n!=null&&Number(vals[k])>0&&<div className="learn-meter"><i><b style={{width:Math.min(100,n/Number(vals[k])*100)+"%"}}/></i></div>}
      <button className="fw-button" onClick={()=>onNavigate(link)}>Practise →</button></section>)}</div>
    <section className="learn-card"><h2>Upcoming deadline</h2><p>{vals["Placement deadline"]||"Set a placement deadline in your goals."}</p></section></>;
}
function Gallery({onNavigate,rows,activity}){
  const interviews=evaluated(rows);
  const attempts=(activity?.assessments?.attempts||[]).filter(a=>a.status==="submitted");
  const reviews=activity?.progress?.history||[];
  const days=[...new Set(reviews.map(r=>{const d=new Date(r.time);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;}))].sort((a,b)=>a-b);
  let run=0,previous=-Infinity;
  const seven=[],thirty=[];
  for(const day of days){run=day===previous+1?run+1:1;previous=day;
    if(run===7||run===30){const d=new Date(day*86400000);(run===7?seven:thirty).push({time:new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())});}}
  const achievements=[["First interview",interviews,1,"interview-hub","createdAt"],["Interview explorer",interviews,5,"interview-hub","createdAt"],
    ["Technical practice",interviews.filter(r=>r.interviewType==="Technical"),5,"interview-hub","createdAt"],
    ["Coding challenger",interviews.filter(r=>r.interviewType==="Coding"),5,"coding-interview","createdAt"],
    ["Assessment starter",attempts,1,"assessments","createdAt"],["Assessment explorer",attempts,5,"assessments","createdAt"],
    ["First card review",reviews,1,"flashcards","time"],["Flashcard practice",reviews,25,"flashcards","time"],
    ["Seven-day review streak",seven,1,"flashcards","time"],["Thirty-day review streak",thirty,1,"flashcards","time"]];
  return <div className="learning-grid">{achievements.map(([title,events,target,link,dateKey])=>{
    const n=events.length,ordered=events.slice().sort((a,b)=>new Date(a[dateKey])-new Date(b[dateKey]));
    return <article className="learn-card" key={title}><div className="achievement-icon">{n>=target?"★":"◇"}</div>
    <small>{n>=target?"Unlocked":"In progress"}</small><h2>{title}</h2><p>{Math.min(n,target)} / {target} recorded events</p>
    {n>=target&&<small>Unlocked {new Date(ordered[target-1][dateKey]).toLocaleDateString()}</small>}
    <div className="learn-meter"><i><b style={{width:Math.min(100,n/target*100)+"%"}}/></i></div><button className="fw-button" onClick={()=>onNavigate(link)}>Practice →</button></article>;
    })}</div>;
}
function Leaderboard(){
  const ws=useWorkspace("leaderboard");
  const [nickname,setNickname]=useState(""),[rank,setRank]=useState(null),[error,setError]=useState("");
  const [period,setPeriod]=useState("week"),[category,setCategory]=useState("Interview"),[refresh,setRefresh]=useState(0);
  useEffect(()=>{let live=true;request("/api/leaderboard?"+new URLSearchParams({period,category})).then(d=>{if(live){setRank(d);setError("");}}).catch(e=>{if(live)setError(e.message);});return ()=>{live=false;};},[ws.data,period,category,refresh]);
  const opt=ws.data?.values?.optIn||false;
  const participate=async()=>{if(await ws.save({...ws.data,values:{...ws.data.values,optIn:!opt,nickname:nickname.trim()||ws.data.values?.nickname}}))setRefresh(n=>n+1);};
  return <><WorkspaceStatus workspace={ws}/><section className="learn-card"><h2>Participation</h2><p>Opt in to share your chosen nickname and activity score. You can leave at any time.</p>
    <label className="workspace-label">Public nickname<input placeholder={ws.data?.values?.nickname||"Choose a nickname"} maxLength={40} value={nickname} onChange={e=>setNickname(e.target.value)}/></label>
    <button className="fw-primary" disabled={!ws.data||ws.busy||(!opt&&!nickname.trim())} onClick={participate}>{opt?"Leave leaderboard":"Opt in"}</button></section>
    <div className="study-filters"><SmartSelect aria-label="Ranking period" value={period} onChange={e=>setPeriod(e.target.value)}><option value="week">Last 7 days</option><option value="month">Last 30 days</option><option value="all">All time</option></SmartSelect>
    <SmartSelect aria-label="Ranking category" value={category} onChange={e=>setCategory(e.target.value)}>{["Interview","Coding","Assessment","Learning"].map(c=><option key={c}>{c}</option>)}</SmartSelect></div>
    <section className="learn-card"><h2>Rankings</h2>{error&&<p role="alert">{error} <button className="fw-button" onClick={()=>setRefresh(n=>n+1)}>Retry</button></p>}
    {rank?.ownRank&&<p>Your rank · #{rank.ownRank}</p>}
    <div className="learning-grid">{rank?.rankings.slice(0,3).map(r=><article className="learn-card" key={r.rank}><small>PLACE {r.rank}</small><h2>{r.nickname}</h2><strong>{category==="Learning"?r.rounds+" reviews":r.average.toFixed(1)+"/10"}</strong></article>)}</div>
    {rank?.rankings.slice(3).map(r=><div className="insight-row" key={r.rank}><strong>#{r.rank} · {r.nickname}</strong><span>{category==="Learning"?r.rounds+" reviews":r.average.toFixed(1)+"/10"}</span></div>)}
    {rank&&!rank.rankings.length&&<p>No opted-in participants with qualifying activity yet.</p>}</section></>;
}export default function GrowthWorkspace({page,onNavigate}){
  const [rows,setRows]=useState(null),[error,setError]=useState(""),[retry,setRetry]=useState(0);
  useEffect(()=>{if(!["achievements","career-goals"].includes(page))return;let live=true;request("/api/interviews").then(d=>{if(live)setRows(d.interviews||[]);}).catch(e=>{if(live)setError(e.message);});return ()=>{live=false;};},[page,retry]);
  const [activity,setActivity]=useState(null);
  useEffect(()=>{if(!["career-goals","achievements"].includes(page))return;let live=true;
    Promise.all([request("/api/assessments"),request("/api/study-content/progress")]).then(([assessments,progress])=>{
      if(live)setActivity({assessments,progress});
    }).catch(e=>{if(live)setError(e.message);});return ()=>{live=false;};},[page,retry]);
  const titles={"career-profile":"Career Profile","career-goals":"Career Goals","star-stories":"STAR Story Builder",achievements:"Achievements",leaderboard:"Leaderboard"};
  return <main className="fw-page learning-workspace"><p className="fw-kicker">ACEVIA / GROWTH</p><h1>{titles[page]}</h1>
    {error&&<p className="fw-status" role="alert">{error} <button className="fw-button" onClick={()=>setRetry(n=>n+1)}>Retry</button></p>}
    {page==="career-profile"?<Profile onNavigate={onNavigate}/>:page==="star-stories"?<Stories/>:page==="leaderboard"?<Leaderboard/>:
      rows===null||!activity?<p>{error?"Activity unavailable.":"Loading activity…"}</p>:page==="achievements"?<Gallery rows={rows} activity={activity} onNavigate={onNavigate}/>:<Goals rows={rows} activity={{...activity.assessments,progress:activity.progress.data}} onNavigate={onNavigate}/>}
  </main>;
}

