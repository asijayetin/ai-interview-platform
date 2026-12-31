import {SmartSelect} from "./SelectionControls";
import { useEffect, useState } from "react";
import { getToken } from "./authStorage";
import "./StudyLibrary.css";

const api=(import.meta.env.VITE_API_URL || (import.meta.env.DEV?"http://localhost:5000":"")).replace(/\/+$/,"").replace(/\/api$/i,"");
const empty=()=>({bookmarks:[],learned:[],recent:[]});
const types=["Technical","HR","Communication","Aptitude","Reasoning","Verbal"];

export default function StudyLibrary({ mode="library", onNavigate }) {
  const daily=mode==="daily";
  const incoming=()=>mode==="library"?sessionStorage.getItem("acevia-study-topic")||"":"";
  const [type,setType]=useState(mode==="aptitude"?"Aptitude":mode==="hr"?"HR":types.includes(incoming())?incoming():"");
  const [category,setCategory]=useState(()=>types.includes(incoming())?"":incoming());
  useEffect(()=>{sessionStorage.removeItem("acevia-study-topic");},[]);
  const [difficulty,setDifficulty]=useState("");
  const [search,setSearch]=useState(()=>mode==="library"?sessionStorage.getItem("acevia-study-search")||"":"");
  useEffect(()=>{sessionStorage.removeItem("acevia-study-search");},[]);
  const [page,setPage]=useState(1);
  const [filter,setFilter]=useState("All");
  const [items,setItems]=useState([]);
  const [facets,setFacets]=useState([]);
  const [total,setTotal]=useState(0);
  const [progress,setProgress]=useState(empty);
  const [error,setError]=useState("");
  const [loading,setLoading]=useState(true);
  const [retry,setRetry]=useState(0);
  const [busy,setBusy]=useState(false);
  const [progressReady,setProgressReady]=useState(false);
  const [answer,setAnswer]=useState({});
  const [checked,setChecked]=useState({});
  const [expanded,setExpanded]=useState({});
  const [focusedId]=useState(()=>mode==="library"?sessionStorage.getItem("acevia-study-item")||"":"");
  const [focused,setFocused]=useState(null);
  useEffect(()=>{
    if(!focusedId)return;
    sessionStorage.removeItem("acevia-study-item");
    const c=new AbortController();
    fetch(api+"/api/study-content/item/"+encodeURIComponent(focusedId),{headers:{Authorization:"Bearer "+getToken()},signal:c.signal})
      .then(r=>{if(!r.ok)throw Error("Could not open the linked resource.");return r.json();})
      .then(d=>setFocused(d.item)).catch(e=>{if(!c.signal.aborted)setError(e.message);});
    return ()=>c.abort();
  },[focusedId]);
  const headers={Authorization:"Bearer "+getToken()};
  useEffect(()=>{
    const c=new AbortController();
    Promise.all(["/facets","/progress"].map(path=>fetch(api+"/api/study-content"+path,{headers:{Authorization:"Bearer "+getToken()},signal:c.signal})
      .then(r=>{if(!r.ok)throw Error("Could not load study resources or progress.");return r.json();})))
      .then(([f,p])=>{setFacets(Array.isArray(f.facets)?f.facets:[]);setProgress({...empty(),...p.data});setProgressReady(true);})
      .catch(e=>{if(!c.signal.aborted)setError(e.message);});
    return ()=>c.abort();
  },[retry]);
  useEffect(()=>{
    const c=new AbortController();
    const params=new URLSearchParams({type,category,difficulty,search,page:String(page),progress:filter});
    fetch(api+"/api/study-content"+(mode==="daily"?"/daily":"?"+params),{headers:{Authorization:"Bearer "+getToken()},signal:c.signal})
      .then(r=>{if(!r.ok)throw Error("Could not load study content. Check the backend connection.");return r.json();})
      .then(d=>{setItems(Array.isArray(d.items)?d.items:[]);setTotal(d.total||0);setLoading(false);setError("");})
      .catch(e=>{if(!c.signal.aborted){setLoading(false);setError(e.message);}});
    return ()=>c.abort();
  },[type,category,difficulty,search,page,retry,mode,filter]);
  const update=async next=>{
    if(!progressReady||busy)return;
    setBusy(true);
    try {
      const r=await fetch(api+"/api/study-content/progress",{method:"PUT",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify({data:next})});
      if(!r.ok)throw Error();
      setProgress(next);setError("");
    } catch {setError("Could not save progress. Please retry.");}
    finally {setBusy(false);}
  };
  const toggle=(key,id)=>update({...progress,[key]:progress[key].includes(id)?progress[key].filter(x=>x!==id):[...progress[key],id]});
  const reveal=id=>{
    setExpanded(s=>({...s,[id]:!s[id]}));
    if(!progress.recent.includes(id))update({...progress,recent:[id,...progress.recent].slice(0,100)});
  };
  const categories=[...new Set(facets.filter(f=>!type||f.type===type).map(f=>f.category))].sort();
  const visible=focused?[focused]:items.filter(q=>(!daily||(!search||[q.title,q.category,q.answer].join(" ").toLowerCase().includes(search.toLowerCase()))&&(!category||q.category===category)&&(!difficulty||q.difficulty===difficulty))&&(filter==="All"||filter==="Bookmarked"&&progress.bookmarks.includes(q.id)||filter==="Learned"&&progress.learned.includes(q.id)||filter==="Unlearned"&&!progress.learned.includes(q.id)||filter==="Recent"&&progress.recent.includes(q.id)));
  const changeType=t=>{setType(t);setCategory("");setPage(1);};
  const title=mode==="hr"?"HR Interview Preparation":mode==="aptitude"?"Aptitude and Reasoning":daily?"Daily Practice":"Question Library";
  return <main className="fw-page study-library">
    <p className="fw-kicker">ACEVIA / STUDY</p><h1>{title}</h1>
    <p className="fw-intro">{daily?"Work through a focused set of exercises and review your answers.":"Explore original study resources, review explanations and track your learning."}</p>
    <div className="study-stats">
      {[["Resources",facets.reduce((s,f)=>s+f.count,0)],["Learned",progress.learned.length],["Bookmarks",progress.bookmarks.length]].map(([label,n])=><div key={label}><small>{label}</small><strong>{n}</strong></div>)}
    </div>
    {error && <div className="fw-status" role="alert">{error} <button className="fw-button" onClick={()=>setRetry(n=>n+1)}>Retry</button></div>}
    {mode==="library" && <div className="study-categories">{types.map(t=><button key={t} className={type===t?"active":""} onClick={()=>changeType(type===t?"":t)}>
      <strong>{t}</strong><small>{facets.filter(f=>f.type===t).reduce((s,f)=>s+f.count,0)} resources</small>
    </button>)}</div>}
    {mode==="aptitude" && <div className="study-tabs">{["Aptitude","Reasoning","Verbal"].map(t=><button key={t} className={t===type?"active":""} onClick={()=>changeType(t)}>{t}</button>)}</div>}
    <section className="fw-card">
      <h2>{daily?"Practice exercises":"Browse resources"}</h2>
      {focused&&<button className="fw-button" onClick={()=>setFocused(null)}>Browse all resources</button>}
      <div className="study-filters">
        <input aria-label="Search resources" placeholder="Search questions and answers" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/>
        {mode==="library" && <SmartSelect aria-label="Resource type" value={type} onChange={e=>changeType(e.target.value)}><option value="">All types</option>{types.map(t=><option key={t}>{t}</option>)}</SmartSelect>}
        <SmartSelect aria-label="Topic" value={category} onChange={e=>{setCategory(e.target.value);setPage(1);}}><option value="">All topics</option>{categories.map(c=><option key={c}>{c}</option>)}</SmartSelect>
        <SmartSelect aria-label="Difficulty" value={difficulty} onChange={e=>{setDifficulty(e.target.value);setPage(1);}}><option value="">All levels</option>{["Beginner","Intermediate","Advanced"].map(d=><option key={d}>{d}</option>)}</SmartSelect>
        <SmartSelect aria-label="Progress filter" value={filter} onChange={e=>{setFilter(e.target.value);setPage(1);}}>{["All","Bookmarked","Learned","Unlearned","Recent"].map(f=><option key={f}>{f}</option>)}</SmartSelect>
      </div>
      {loading && <p role="status">Loading resources…</p>}
      {!loading && !visible.length && <p>No matching resources on this page. Try another filter or page.</p>}
      {visible.map(q=><article className="study-question" key={q.id}>
        <div className="study-meta"><span>{q.type} · {q.category}</span><span>{q.difficulty}</span></div>
        <h3>{q.title}</h3>
        {q.options?.length>0 && <div className="study-options">{q.options.map((o,i)=><label key={o}><input type="radio" name={q.id} checked={answer[q.id]===i} onChange={()=>{setAnswer(a=>({...a,[q.id]:i}));setChecked(c=>({...c,[q.id]:false}));}}/> {o}</label>)}
          <button className="fw-button" disabled={answer[q.id]==null} onClick={()=>setChecked(c=>({...c,[q.id]:true}))}>Check answer</button>
          {checked[q.id] && <p>{answer[q.id]===q.correct?"Correct":"Incorrect"} · {q.explanation}</p>}
        </div>}
        <div className="study-actions">
          <button className="fw-button" onClick={()=>reveal(q.id)}>{expanded[q.id]?"Hide explanation":"Reveal answer"}</button>
          <button className="fw-button" disabled={!progressReady||busy} onClick={()=>toggle("bookmarks",q.id)}>{progress.bookmarks.includes(q.id)?"Bookmarked":"Bookmark"}</button>
          <button className="fw-button" disabled={!progressReady||busy} onClick={()=>toggle("learned",q.id)}>{progress.learned.includes(q.id)?"Learned ✓":"Mark learned"}</button>
          <button className="fw-button" onClick={()=>{sessionStorage.setItem("acevia-library-config",JSON.stringify({category:q.type==="HR"?"HR Interview":"Software Development",topics:q.title}));onNavigate("interview-setup");}}>Practise interview →</button>
        </div>
        {expanded[q.id] && <div className="study-explanation"><strong>Interview answer</strong><p>{q.answer}</p><strong>Explanation</strong><p>{q.explanation}</p>{q.example&&<p>Example: {q.example}</p>}{q.formula&&<p>{q.formula}</p>}</div>}
      </article>)}
      <div className="study-actions"><button className="fw-button" disabled={page===1} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page} · {total} resources</span><button className="fw-button" disabled={page*20>=total} onClick={()=>setPage(p=>p+1)}>Next</button></div>
    </section>
  </main>;
}

