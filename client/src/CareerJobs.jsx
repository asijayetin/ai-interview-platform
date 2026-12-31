import {SmartSelect} from "./SelectionControls";
import { useState } from "react";
import { useWorkspace, WorkspaceStatus, request } from "./workspaceApi";
import "./LearningWorkspace.css";
const stages=["Saved","Applied","Screening","Interview","Offer","Rejected"];
const fields=["Job title","Company","Job URL","Location","Experience","Employment type","Work mode","Skills","Description","Responsibilities","Required qualifications","Preferred qualifications","Application date","Interview date","Follow-up date","Priority","Notes"];
const safeUrl=s=>{try{const u=new URL(s);return ["https:","http:"].includes(u.protocol)?u.href:"";}catch{return "";}};
const uuid=()=>crypto.randomUUID();
const discovery=[
  ["National Career Service","Jobs & job fairs","https://ncs.gov.in/","Search India’s public career portal for jobs and career events."],
  ["Devfolio","Hackathons","https://devfolio.co/hackathons/open","Explore open hackathons and check eligibility on the organizer page."]
];
function JobEditor({initial={},onSave,onClose,disabled,application}) {
  const [draft,setDraft]=useState(initial);
  const choices={"Employment type":["Full-time","Internship"," Contract"],"Work mode":["Remote","Hybrid","Onsite"],Experience:["Entry level","0–3 years","3–5 years","5+ years"],Priority:["Low","Medium","High"],Stage:stages};
  return <div className="workspace-overlay" onMouseDown={onClose}><section className="learn-card workspace-dialog" role="dialog" aria-modal="true" aria-label="Job details" onMouseDown={e=>e.stopPropagation()}>
    <h2>{initial.id?"Edit":"Add"} {application?"application":"job link"}</h2>
    <form onSubmit={e=>{e.preventDefault();onSave(draft);}}>
      <div className="workspace-fields">{[...fields,...(application?["Stage"]:[])].map(k=><label key={k}>{k}
        {choices[k]?<SmartSelect value={draft[k]||""} onChange={e=>setDraft({...draft,[k]:e.target.value})}><option value="">Select</option>{choices[k].map(x=><option key={x}>{x.trim()}</option>)}</SmartSelect>:
        ["Notes","Description","Responsibilities","Required qualifications","Preferred qualifications"].includes(k)?<textarea value={draft[k]||""} onChange={e=>setDraft({...draft,[k]:e.target.value})}/>:
        <input required={["Job title","Company"].includes(k)} type={k==="Job URL"?"url":k.endsWith("date")?"date":"text"} value={draft[k]||""} onChange={e=>setDraft({...draft,[k]:e.target.value})}/>}</label>)}</div>
      <div className="study-actions"><button className="fw-primary" disabled={disabled}>Save</button><button type="button" className="fw-button" onClick={onClose}>Cancel</button></div>
    </form></section></div>;
}
export default function CareerJobs({page,onNavigate}) {
  const feature=page==="applications"?"applications":page==="jobs"?"jobs":"saved-jobs";
  const ws=useWorkspace(feature);
  const saved=useWorkspace("saved-jobs");
  const [edit,setEdit]=useState(null),[search,setSearch]=useState(""),[mode,setMode]=useState("Board"),[stage,setStage]=useState("All"),[work,setWork]=useState("All"),[sort,setSort]=useState("Recent"),[detail,setDetail]=useState(null);
  const [location,setLocation]=useState("All"),[experience,setExperience]=useState("All"),[employment,setEmployment]=useState("All");
  const items=ws.data?.items||[];
  const filtered=items.filter(x=>[x["Job title"],x.Company,x.Location,x.Skills].join(" ").toLowerCase().includes(search.toLowerCase())&&(stage==="All"||(x.Stage||"Saved")===stage)&&(work==="All"||x["Work mode"]===work)&&
    (location==="All"||x.Location===location)&&(experience==="All"||x.Experience===experience)&&(employment==="All"||x["Employment type"]===employment))
    .slice().sort((a,b)=>sort==="Company"?String(a.Company).localeCompare(String(b.Company)):0);
  const persist=async item=>{
    const row={...item,id:item.id||uuid()};
    const next=items.some(x=>x.id===row.id)?items.map(x=>x.id===row.id?row:x):[row,...items];
    if(await ws.save({...ws.data,items:next})){setEdit(null);setDetail(null);}
  };
  const remove=async item=>{if(window.confirm("Remove this entry?")&&await ws.save({...ws.data,items:items.filter(x=>x!==item)}))setDetail(null);};
  const move=async (id,s)=>{if(stages.includes(s))await ws.save({...ws.data,items:items.map(x=>x.id===id?{...x,Stage:s}:x)});};
  const prepare=x=>{sessionStorage.setItem("acevia-library-config",JSON.stringify({category:"Software Development",topics:x["Job title"]+" at "+x.Company+" "+(x.Skills||"")}));onNavigate("interview-setup");};
  const saveJob=async x=>{
    if(!saved.data)return;
    const list=saved.data.items||[];
    if(list.some(r=>r.id===x.id||(x["Job URL"]&&r["Job URL"]===x["Job URL"])))return;
    await saved.save({...saved.data,items:[x,...list]});
  };
  const card=x=><article className="learn-card job-card" key={x.id} draggable={page==="applications"} onDragStart={e=>e.dataTransfer.setData("text/plain",x.id)}>
    <small>{x.Company}</small><h2>{x["Job title"]}</h2><p>{[x.Location,x["Work mode"],x["Employment type"]].filter(Boolean).join(" · ")||"Location not specified"}</p>
    {x.Skills&&<p>{x.Skills}</p>}<div className="study-actions"><button className="fw-button" onClick={()=>setDetail(x)}>Details</button>
    {page==="applications"&&<SmartSelect aria-label="Application stage" value={x.Stage||"Saved"} disabled={ws.busy} onChange={e=>move(x.id,e.target.value)}>{stages.map(s=><option key={s}>{s}</option>)}</SmartSelect>}</div></article>;
  const month=new Date().toISOString().slice(0,7);
  const interviews=items.filter(x=>["Interview","Offer"].includes(x.Stage)).length;
  return <main className="fw-page learning-workspace career-workspace"><p className="fw-kicker">ACEVIA / OPPORTUNITIES</p>
    <h1>{page==="applications"?"Application Tracker":page==="jobs"?"Explore Jobs":"Saved Jobs"}</h1>
    <p className="fw-intro">{page==="jobs"?"Organize official job links you discover and prepare for each role. No live job feed is connected.":page==="applications"?"Track your applications from discovery to offer.":"Your saved opportunities, notes and preparation links."}</p>
    <WorkspaceStatus workspace={ws}/>
    {page==="jobs"&&<section className="learn-card career-sources"><p className="fw-kicker">EXTERNAL DISCOVERY</p><h2>Explore public sources</h2><p>Browse these portals, then add a listing using its official URL. Availability and deadlines are set by the organizer.</p>
      <div className="learning-grid">{discovery.map(([name,type,url,description])=><article className="learn-card" key={name}><small>{type}</small><h3>{name}</h3><p>{description}</p><a className="fw-button" href={url} target="_blank" rel="noreferrer">Visit source ↗</a></article>)}</div></section>}
    {ws.data&&<>
      {page==="applications"&&<><div className="study-stats">{[["Applications",items.length],["This month",items.filter(x=>x["Application date"]?.startsWith(month)).length],["Interviews / offers",interviews],["Offers",items.filter(x=>x.Stage==="Offer").length],["Interview share",items.length?Math.round(100*interviews/items.length)+"%":"—"]].map(([k,v])=><div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>
        <section className="learn-card"><h2>Application stages</h2>{stages.map(s=><div className="learn-meter" key={s}><span>{s} · {items.filter(x=>(x.Stage||"Saved")===s).length}</span><i><b style={{width:(items.length?100*items.filter(x=>(x.Stage||"Saved")===s).length/items.length:0)+"%"}}/></i></div>)}</section></>}
      <div className="career-filter-panel"><div className="career-filter-grid">
        <label>Sort by<select value={sort} onChange={e=>setSort(e.target.value)}><option>Recent</option><option>Company</option></select></label>
        <label className="career-search">Search<input placeholder="Role, company or skills" value={search} onChange={e=>setSearch(e.target.value)}/></label>
        <label>Work mode<select value={work} onChange={e=>setWork(e.target.value)}>{["All","Remote","Hybrid","Onsite"].map(x=><option key={x}>{x}</option>)}</select></label>
        {[["Location",location,setLocation],["Experience",experience,setExperience],["Employment type",employment,setEmployment]].map(([label,value,set])=><label key={label}>{label}<select value={value} onChange={e=>set(e.target.value)}>
          <option value="All">All {label.toLowerCase()}</option>{[...new Set(items.map(x=>x[label]).filter(Boolean))].sort().map(v=><option key={v}>{v}</option>)}</select></label>)}
        {page==="applications"?<><label>Stage<select value={stage} onChange={e=>setStage(e.target.value)}>{["All",...stages].map(x=><option key={x}>{x}</option>)}</select></label></>:null}
      </div><div className="career-filter-actions">
        {page==="applications"?<>
          <button className="fw-button" onClick={()=>setMode(mode==="Board"?"List":"Board")}>{mode} view</button></>:
          <button className="fw-button" onClick={()=>onNavigate(page==="jobs"?"saved-jobs":"jobs")}>{page==="jobs"?"Saved jobs":"Explore jobs"}</button>}
        <button className="fw-primary" onClick={()=>setEdit({})}>+ Add {page==="applications"?"application":"job link"}</button></div></div>
      {page==="applications"&&mode==="Board"?<div className="job-board">{stages.filter(s=>stage==="All"||s===stage).map(s=><section key={s} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();move(e.dataTransfer.getData("text/plain"),s);}}>
        <h3>{s} · {filtered.filter(x=>(x.Stage||"Saved")===s).length}</h3>{filtered.filter(x=>(x.Stage||"Saved")===s).map(card)}</section>)}</div>:
        <div className="learning-grid">{filtered.map(card)}</div>}
      {!items.length&&<section className="learn-card career-empty"><h2>Start your workspace</h2><p>Add a real job listing URL or application to keep your preparation organized.</p>
        <button className="fw-primary" onClick={()=>setEdit({})}>+ Add {page==="applications"?"application":"job link"}</button></section>}
      {!!items.length&&!filtered.length&&<section className="learn-card career-empty"><h2>No matching jobs</h2><p>Try changing your search or filters.</p>
        <button className="fw-button" onClick={()=>{setSearch("");setSort("Recent");setStage("All");setWork("All");setLocation("All");setExperience("All");setEmployment("All");}}>Clear filters</button></section>}
    </>}
    {edit&&<JobEditor key={edit.id||"new"} initial={edit} onSave={persist} onClose={()=>setEdit(null)} disabled={ws.busy} application={page==="applications"}/>}
    {detail&&<div className="workspace-overlay" onMouseDown={()=>setDetail(null)}><section className="learn-card workspace-dialog" role="dialog" aria-modal="true" aria-label="Job details" onMouseDown={e=>e.stopPropagation()}>
      <h2>{detail["Job title"]} · {detail.Company}</h2>{fields.slice(3).filter(k=>detail[k]).map(k=><p key={k}><strong>{k}</strong> · {detail[k]}</p>)}
      <div className="study-actions">{safeUrl(detail["Job URL"])&&<a className="fw-button" href={safeUrl(detail["Job URL"])} target="_blank" rel="noreferrer">Open listing ↗</a>}
      <button className="fw-button" onClick={()=>prepare(detail)}>Prepare interview</button>
      {page==="jobs"&&<button className="fw-button" disabled={!saved.data||saved.busy} onClick={()=>saveJob(detail)}>{(saved.data?.items||[]).some(r=>r.id===detail.id||(detail["Job URL"]&&r["Job URL"]===detail["Job URL"]))?"Saved ✓":"Save job"}</button>}
      {page!=="applications"&&<button className="fw-button" disabled={ws.busy} onClick={async()=>{
        try{const app=await request("/api/workspace/applications");const row={...detail,id:uuid(),Stage:"Saved"};await request("/api/workspace/applications",{method:"PUT",body:JSON.stringify({data:{...app.data,items:[row,...(app.data.items||[])]}})});onNavigate("applications");}catch(e){window.alert(e.message);}
      }}>Track application</button>}
      <button className="fw-button" onClick={()=>{setEdit(detail);setDetail(null);}}>Edit</button><button className="fw-button" onClick={()=>remove(detail)}>Remove</button>
      <button className="fw-button" onClick={()=>setDetail(null)}>Close</button></div></section></div>}
  </main>;
}

