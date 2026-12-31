import {SmartSelect} from "./SelectionControls";
import { useEffect, useRef, useState } from "react";
import { request } from "./workspaceApi";
import "./LearningWorkspace.css";
import "./StudyLibrary.css";
const markStart=ref=>{ref.current=Date.now();};
export default function PlacementPractice({onNavigate}) {
  const [type,setType]=useState("Aptitude"),[topic,setTopic]=useState(""),[facets,setFacets]=useState([]);
  const [items,setItems]=useState([]),[index,setIndex]=useState(0),[page,setPage]=useState(1),[total,setTotal]=useState(0);
  const [selected,setSelected]=useState(null),[checked,setChecked]=useState(false),[error,setError]=useState(""),[retry,setRetry]=useState(0);
  const [progress,setProgress]=useState(null),[busy,setBusy]=useState(false),[timed,setTimed]=useState(false),[seconds,setSeconds]=useState(60);
  const [revision,setRevision]=useState(null);
  const [lesson,setLesson]=useState(null),[lessonError,setLessonError]=useState("");
  const previousPage=useRef(false);
  const started=useRef(0);
  useEffect(()=>{let live=true;Promise.all([request("/api/study-content/facets"),request("/api/study-content/progress")]).then(([f,p])=>{
    if(live){setFacets(f.facets);setProgress({bookmarks:[],learned:[],recent:[],...p.data});setError("");}
  }).catch(e=>{if(live)setError(e.message);});return ()=>{live=false;};},[retry]);
  useEffect(()=>{let live=true;
    request("/api/study-content?"+new URLSearchParams({type,category:topic,page:String(page)})).then(d=>{
      if(live){setItems(d.items);setIndex(previousPage.current?Math.max(0,d.items.length-1):0);previousPage.current=false;setSelected(null);setChecked(false);setSeconds(60);started.current=Date.now();setTotal(d.total);setError("");}
    }).catch(e=>{if(live)setError(e.message);});return ()=>{live=false;};
  },[type,topic,page,retry]);
  const q=revision||items[index];
  useEffect(()=>{let live=true;if(!topic)return;
    request("/api/study-content/lessons/"+encodeURIComponent(topic)).then(d=>{if(live){setLesson(d.lesson);setLessonError("");}})
      .catch(e=>{if(live){setLesson(null);setLessonError(e.message);}});
    return ()=>{live=false;};
  },[topic]);

  useEffect(()=>{if(!timed||checked||!q)return;const t=setInterval(()=>setSeconds(s=>Math.max(0,s-1)),1000);return ()=>clearInterval(t);},[timed,checked,q]);
  const persist=async next=>{setBusy(true);try{await request("/api/study-content/progress",{method:"PUT",body:JSON.stringify({data:next})});setProgress(next);setError("");}catch(e){setError(e.message);}finally{setBusy(false);}};
  const check=()=>{if(selected==null||!q||!progress)return;setChecked(true);
    const event={id:q.id,correct:selected===q.correct,seconds:Math.max(1,Math.round((Date.now()-started.current)/1000)),time:Date.now()};
    persist({...progress,practice:[event,...(progress.practice||[])].slice(0,1000),recent:[q.id,...progress.recent.filter(x=>x!==q.id)].slice(0,100)});
  };
  useEffect(()=>{if(timed&&seconds===0&&!checked&&q&&progress){const t=setTimeout(()=>{if(selected==null){setChecked(true);persist({...progress,practice:[{id:q.id,correct:false,seconds:60,time:Date.now()},...(progress.practice||[])].slice(0,1000)});}else check();},0);return ()=>clearTimeout(t);}},[seconds]); // eslint-disable-line react-hooks/exhaustive-deps
  const move=delta=>{if(delta>0&&index===items.length-1&&page*20<total){setPage(p=>p+1);return;}
    if(delta<0&&index===0&&page>1){previousPage.current=true;setPage(p=>p-1);return;}setSelected(null);setChecked(false);setSeconds(60);started.current=Date.now();setIndex(i=>Math.max(0,Math.min(items.length-1,i+delta)));};
  const mistakes=(progress?.practice||[]).filter(x=>!x.correct);
  const openMistake=async id=>{try{const d=await request("/api/study-content/item/"+encodeURIComponent(id));setRevision(d.item);setSelected(null);setChecked(false);setSeconds(60);setTimed(false);markStart(started);}catch(e){setError(e.message);}};
  return <main className="fw-page learning-workspace"><p className="fw-kicker">ACEVIA / PLACEMENT</p><h1>Placement Practice</h1>
    <p className="fw-intro">Build quantitative, reasoning and verbal skills with worked solutions.</p>
    <div className="study-tabs">{["Aptitude","Reasoning","Verbal"].map(t=><button key={t} className={type===t?"active":""} onClick={()=>{setType(t);setTopic("");setPage(1);}}>{t==="Aptitude"?"Quantitative":t}</button>)}</div>
    {error&&<p className="fw-status" role="alert">{error} <button className="fw-button" onClick={()=>setRetry(n=>n+1)}>Retry</button></p>}
    <div className="study-stats">{[["Topics",new Set(facets.filter(f=>f.type===type).map(f=>f.category)).size],["Practised",progress?.practice?.length||0],["Accuracy",progress?.practice?.length?Math.round(100*progress.practice.filter(x=>x.correct).length/progress.practice.length)+"%":"—"],["To revise",new Set(mistakes.map(x=>x.id)).size]].map(([k,v])=><div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>
    <section className="learn-card"><div className="study-filters"><SmartSelect aria-label="Topic" value={topic} onChange={e=>{setTopic(e.target.value);setPage(1);}}>
      <option value="">All topics</option>{[...new Set(facets.filter(f=>f.type===type).map(f=>f.category))].sort().map(t=><option key={t}>{t}</option>)}</SmartSelect>
      <button className="fw-button" onClick={()=>{setTimed(t=>!t);setSeconds(60);}}>Timer {timed?"on":"off"}</button></div>
      {topic&&lesson?.topic===topic&&<details className="study-explanation" open><summary>Concept and formula guide</summary>
        <p>{lesson.introduction}</p><p><strong>Key rule</strong> · {lesson.formula}</p><p><strong>Shortcut</strong> · {lesson.trick}</p><p><strong>Worked example</strong> · {lesson.example}</p></details>}
      {topic&&lessonError&&<p role="status">Lesson unavailable for this topic.</p>}
      {q?<><small>{q.category} · {q.difficulty} · {revision?"Revision":((page-1)*20+index+1)+"/"+total} {timed&&" · "+seconds+"s"}</small>
      <h2>{q.title}</h2>{q.options?.map((o,i)=><label className="exam-option" key={o}><input type="radio" disabled={checked} checked={selected===i} onChange={()=>setSelected(i)}/>{o}</label>)}
      {checked&&<div className="study-explanation"><strong>{selected===q.correct?"Correct":"Review the solution"}</strong><p>{q.explanation}</p>{q.formula&&<p>{q.formula}</p>}</div>}
      <div className="study-actions">{revision?<button className="fw-button" onClick={()=>{setRevision(null);setSelected(null);setChecked(false);started.current=Date.now();}}>Back to practice</button>:<button className="fw-button" disabled={page===1&&index===0} onClick={()=>move(-1)}>Previous</button>}
      <button className="fw-primary" disabled={selected==null||checked||busy||!progress} onClick={check}>Check answer</button>
      {!revision&&<button className="fw-button" disabled={(page-1)*20+index+1>=total} onClick={()=>move(1)}>Next</button>}
      <button className="fw-button" disabled={!progress||busy} onClick={()=>persist({...progress,bookmarks:progress.bookmarks.includes(q.id)?progress.bookmarks.filter(x=>x!==q.id):[...progress.bookmarks,q.id]})}>{progress?.bookmarks.includes(q.id)?"Bookmarked":"Bookmark"}</button></div></>:<p>{error?"Resources unavailable.":"Loading questions…"}</p>}
    </section>
    <section className="learn-card"><h2>Revision notebook</h2><p>{new Set(mistakes.map(x=>x.id)).size} questions answered incorrectly in saved practice.</p>
      {[...new Set(mistakes.map(x=>x.id))].slice(0,30).map((id,i)=><button key={id} className="fw-button" onClick={()=>openMistake(id)}>Review mistake {i+1}</button>)}
      <button className="fw-button" onClick={()=>onNavigate("flashcards")}>Review flashcards →</button> <button className="fw-button" onClick={()=>onNavigate("assessments")}>Open assessments →</button></section>
  </main>;
}

