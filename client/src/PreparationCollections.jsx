import {SmartSelect} from "./SelectionControls";
import { useEffect, useState } from "react";
import { request, useWorkspace, WorkspaceStatus } from "./workspaceApi";
import "./LearningWorkspace.css";
function weeklyPlan(path,settings){
  if(!path||!settings)return [];
  const weeks=Math.max(1,Math.min(52,Number(settings.weeks)||1));
  const topics=path.phases.flatMap(p=>p.topics.map(t=>({...t,phase:p.title})));
  const weak=String(settings.weak||"").toLowerCase().split(",").map(s=>s.trim()).filter(Boolean);
  const known=String(settings.skills||"").toLowerCase().split(",").map(s=>s.trim()).filter(Boolean);
  const matches=(topic,terms)=>terms.some(w=>topic.toLowerCase().includes(w));
  const priority=topics.filter(t=>matches(t.topic,weak));
  const remaining=topics.filter(t=>!matches(t.topic,weak));
  const foundations=remaining.filter(t=>!matches(t.topic,known));
  const familiar=remaining.filter(t=>matches(t.topic,known)).map(t=>({...t,phase:"Knowledge check"}));
  const focus=settings.level==="Advanced"?foundations.map(t=>({...t,phase:"Applied challenge"})):foundations;
  const tasks=[...priority,...focus,...familiar,...priority.map(t=>({...t,phase:"Weak-topic review"}))];
  if(!tasks.length)return [];
  return Array.from({length:weeks},(_,i)=>{
    const start=Math.floor(i*tasks.length/weeks),end=Math.floor((i+1)*tasks.length/weeks);
    return {week:i+1,tasks:end>start?tasks.slice(start,end):[{...tasks[i%tasks.length],phase:"Revision"}]};
  });
}
export default function PreparationCollections({company=false,onNavigate}){
  const ws=useWorkspace("preparation-progress");
  const [today]=useState(()=>Date.now());
  const [data,setData]=useState(null),[selected,setSelected]=useState(""),[search,setSearch]=useState("");
  const [error,setError]=useState(""),[retry,setRetry]=useState(0),[plan,setPlan]=useState(null),[draft,setDraft]=useState(null);
  useEffect(()=>{let live=true;request("/api/study-content/preparation").then(d=>{if(live){setData(d);setError("");}}).catch(e=>{if(live)setError(e.message);});return ()=>{live=false;};},[retry]);
  const list=company?data?.companies||[]:data?.roadmaps||[];
  const item=list.find(x=>x.id===selected);
  const path=company?data?.roadmaps?.find(p=>p.id===item?.roadmapId):item;
  const completed=ws.data?.completed||[];
  const toggle=id=>ws.save({...ws.data,completed:completed.includes(id)?completed.filter(x=>x!==id):[...completed,id]});
  const study=r=>{if(r.id)sessionStorage.setItem("acevia-study-item",r.id);else sessionStorage.setItem("acevia-study-search",r.title);onNavigate("question-library");};
  const interview=()=>{sessionStorage.setItem("acevia-library-config",JSON.stringify({category:"Software Development",topics:company?item.name+" preparation":item.title}));onNavigate("interview-setup");};
  const savePlan=async()=>{if(await ws.save({...ws.data,plan:draft})){setPlan(draft);setDraft(null);}};
  const savedPlan=plan||ws.data?.plan;
  const savedPath=data?.roadmaps?.find(r=>r.id===savedPlan?.role);
  const weeks=weeklyPlan(savedPath,savedPlan);
  return <main className="fw-page learning-workspace"><p className="fw-kicker">ACEVIA / PREPARATION</p><h1>{company?"Company Preparation":"Learning Roadmaps"}</h1>
    <p className="fw-intro">{company?"Explore employer-focused preparation with original practice resources.":"Follow learning phases and track milestones toward your target role."}</p>
    {error&&<p className="fw-status" role="alert">{error} <button className="fw-button" onClick={()=>setRetry(n=>n+1)}>Retry</button></p>}
    <WorkspaceStatus workspace={ws}/>
    {!data?<p>Loading preparation resources…</p>:!item?<><div className="study-actions">
      <input aria-label="Search plans" placeholder={company?"Search companies":"Search roadmaps"} value={search} onChange={e=>setSearch(e.target.value)}/>
      {!company&&<button className="fw-button" disabled={!ws.data} onClick={()=>setDraft(savedPlan||{role:data.roadmaps[0].id,level:"Beginner",weeks:6,minutes:45,deadline:"",weak:""})}>Personalize plan</button>}</div>
      {!company&&savedPlan&&<section className="learn-card"><h2>Your saved plan</h2><p>{data.roadmaps.find(r=>r.id===savedPlan.role)?.title} · {savedPlan.weeks} weeks · {savedPlan.minutes} min/day</p>
      <button className="fw-button" onClick={()=>setSelected(savedPlan.role)}>Open roadmap</button> <button className="fw-button" onClick={()=>setDraft(savedPlan)}>Edit plan</button>
      <div className="roadmap-timeline">{weeks.map(w=><details key={w.week}><summary>Week {w.week} · {savedPlan.minutes} min/day</summary>
        {w.tasks.map((t,i)=>{const id=savedPlan.role+"-week-"+w.week+"-task-"+i;return <div className="insight-row" key={id}>
          <span>{t.topic} · {t.phase}</span><button className="fw-button" onClick={()=>study(t.resources[0]||{title:t.topic})}>Study</button>
          <button className="fw-button" disabled={ws.busy} onClick={()=>toggle(id)}>{completed.includes(id)?"Done ✓":"Mark done"}</button></div>;})}</details>)}</div></section>}
      <div className="learning-grid">{list.filter(x=>(x.name||x.title).toLowerCase().includes(search.toLowerCase())).map(x=><article className="learn-card" key={x.id}>
      <small>{company?"EMPLOYER PREPARATION":"LEARNING PATH"}</small><h2>{x.name||x.title}</h2><p>{company?x.overview:x.skills?.join(" · ")}</p>
      <button className="fw-button" onClick={()=>setSelected(x.id)}>Open {company?"guide":"roadmap"} →</button></article>)}</div></>:<>
      <button className="fw-button" onClick={()=>setSelected("")}>← All {company?"companies":"roadmaps"}</button>
      <section className="learn-card"><h2>{item.name||item.title}</h2>
      {company&&<><p>{item.overview}</p><p>Suggested roles · {item.roles.join(" · ")}</p>
        {item.practicePrompt&&<div className="insight-row"><strong>Practice prompt</strong><p>{item.practicePrompt}</p></div>}
        {item.careerUrl&&<a className="fw-button" href={item.careerUrl} target="_blank" rel="noreferrer">Official careers ↗</a>}
        {item.topics.map(t=><details key={t.topic}><summary>{t.topic} practice</summary>{t.resources.map(r=><button className="fw-button" key={r.id} onClick={()=>study(r)}>{r.title} →</button>)}</details>)}</>}
      <div className="study-actions"><button className="fw-primary" onClick={interview}>Configure mock interview</button><button className="fw-button" onClick={()=>onNavigate("assessments")}>Assessments</button>
      <button className="fw-button" onClick={()=>onNavigate("flashcards")}>Flashcards</button></div></section>
      <div className="roadmap-timeline">{path?.phases.map((phase,i)=>{const id=item.id+"-phase-"+i;return <section className="learn-card" key={id}>
        <small>PHASE {i+1} · {phase.hours} HOURS</small><h2>{phase.title}</h2>
        {phase.topics.map(t=><details key={t.topic}><summary>{t.topic}</summary>{t.resources.length?t.resources.map(r=><button key={r.id} className="fw-button" onClick={()=>study(r)}>{r.title} →</button>):<p>No linked resource yet.</p>}</details>)}
        <button className="fw-button" disabled={!ws.data||ws.busy} onClick={()=>toggle(id)}>{completed.includes(id)?"Completed ✓":"Complete milestone"}</button></section>;})}</div>
    </>}
    {draft&&<div className="workspace-overlay"><section className="learn-card workspace-dialog" role="dialog" aria-modal="true" aria-label="Personalize roadmap">
      <h2>Personalize roadmap</h2><div className="workspace-fields">
      <label>Target role<SmartSelect value={draft.role} onChange={e=>setDraft({...draft,role:e.target.value})}>{data.roadmaps.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</SmartSelect></label>
      <label>Experience<SmartSelect value={draft.level} onChange={e=>setDraft({...draft,level:e.target.value})}>{["Beginner","Intermediate","Advanced"].map(v=><option key={v}>{v}</option>)}</SmartSelect></label>
      <label>Existing skills<input value={draft.skills||""} onChange={e=>setDraft({...draft,skills:e.target.value})} placeholder="Comma-separated skills"/></label>
      {[[ "weeks","Preparation weeks",1,52],["minutes","Daily minutes",15,480]].map(([k,l,min,max])=><label key={k}>{l}<input type="number" min={min} max={max} value={draft[k]} onChange={e=>setDraft({...draft,[k]:Number(e.target.value)})}/></label>)}
      <label>Deadline<input type="date" value={draft.deadline} onChange={e=>setDraft({...draft,deadline:e.target.value})}/></label>
      <label>Weak topics<input value={draft.weak} onChange={e=>setDraft({...draft,weak:e.target.value})}/></label></div>
      <p>{draft.weeks} weeks · {Math.round(draft.weeks*7*draft.minutes/60)} available study hours. Weak topics move earlier and receive revision tasks. Existing skills receive knowledge checks.</p>
      {draft.deadline&&<p>Deadline · {new Date(draft.deadline+"T12:00:00").toLocaleDateString()} {new Date(draft.deadline+"T23:59:59")<new Date(today+draft.weeks*7*86400000)?"· Your planned schedule extends beyond this date.":""}</p>}
      <button className="fw-primary" disabled={ws.busy||draft.weeks<1||draft.weeks>52||draft.minutes<15||draft.minutes>480} onClick={savePlan}>Save plan</button> <button className="fw-button" onClick={()=>setDraft(null)}>Cancel</button>
    </section></div>}
  </main>;
}
