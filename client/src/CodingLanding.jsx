import {useCodingData,codingStats,Metrics,Heatmap} from "./codingData";
import {QUESTIONS} from "./dsaQuestions";
import {useEffect,useState} from "react";
import {getToken} from "./authStorage";
import {apiUrl} from "./codingData";
import "./CodingDashboard.css";
export default function CodingLanding({onNavigate}){
  const {rows,error,retry}=useCodingData(),s=codingStats(rows||[]);
  const [completedInterviews,setCompletedInterviews]=useState(null);
  useEffect(()=>{
    const controller=new AbortController();
    fetch(apiUrl+"/api/interviews",{headers:{Authorization:"Bearer "+getToken()},signal:controller.signal})
      .then(r=>{if(!r.ok)throw Error();return r.json();})
      .then(d=>setCompletedInterviews((d.interviews||[]).filter(r=>r.interviewType==="Coding"&&r.score!=null).length))
      .catch(()=>{});
    return ()=>controller.abort();
  },[]);
  const topics=[...new Set(QUESTIONS.map(q=>q.topic))];
  const next=QUESTIONS.find(q=>!s.solved.some(r=>r.problemId===q.id));
  const dsaSolved=s.solved.filter(r=>r.source==="DSA Sheet").length;
  const difficultyCounts=["Easy","Medium","Hard"].map(d=>[d,QUESTIONS.filter(q=>q.difficulty===d).length]);
  const cards=[
    ["DSA Sheet","Structured topic-wise problems and learning assistance.","Explore Problems","dsa-sheet","⌘",<div className="feature-visual"><small>{dsaSolved} of {QUESTIONS.length} completed</small><i className="feature-progress"><b style={{width:100*dsaSolved/QUESTIONS.length+"%"}}/></i><small>{difficultyCounts.map(([d,n])=>d+" "+n).join(" · ")}</small></div>],
    ["Coding Practice","Three fresh problems, two Easy and one Medium.","Start Practice","practice","▦",<div className="feature-visual feature-levels"><span>Easy</span><span>Easy</span><span>Medium</span></div>],
    ["Online Compiler","Experiment with code across supported languages.","Launch Compiler","compiler","⌨",<div className="feature-visual"><code>Java · Python · JavaScript · C++ · C#</code></div>],
    ["Coding Interview","Independent technical assessment without hints.","Start Interview","coding-interview","◇",<div className="feature-visual"><small>Technical assessment</small><code>3 problems · Interview mode</code></div>]
  ];
  return <main className="coding-dashboard">
    <section className="coding-hero"><div><small>CODING WORKSPACE</small><h1>Build skills. Write code. Ace interviews.</h1><p>Practise algorithms, experiment in the compiler and track your technical progress.</p><div className="coding-actions"><button onClick={()=>onNavigate("practice")}>Start Coding Practice →</button><button onClick={()=>onNavigate("dsa-sheet")}>Explore DSA Sheet</button></div></div>
      <div className="hero-code" aria-hidden="true"><i>● ● ●</i><pre>{'function solve(input) {\n  const seen = new Set();\n  for (const value of input) {\n    seen.add(value);\n  }\n  return seen.size;\n}'}</pre></div></section>
    {error&&<p role="alert">{error} <button onClick={retry}>Retry</button></p>}
    <Metrics items={[["Problems solved",rows?s.solved.length:null,"✓"],["Acceptance rate",s.rate==null?null:s.rate+"%","◎"],["Current coding streak",rows?s.streak+" days":null,"▥"],["Coding interviews completed",completedInterviews,"◇"]]}/>
    <h2>Choose your workspace</h2><div className="coding-cards">{cards.map(([title,desc,action,id,icon,visual])=><article key={id}><span className="metric-icon">{icon}</span><h3>{title}</h3><p>{desc}</p>{visual}<button onClick={()=>onNavigate(id)}>{action} →</button></article>)}</div>
    <div className="coding-columns"><section className="coding-panel"><h2>Coding activity</h2><p>Recorded submissions over the last 91 days · longest streak {s.longest} days</p><Heatmap days={s.days}/><small>Less ▪ ▪ ▪ ▪ More</small></section>
    <section className="coding-panel"><h2>Difficulty breakdown</h2>{["Easy","Medium","Hard"].map(d=>{const total=QUESTIONS.filter(q=>q.difficulty===d).length,n=s.solved.filter(r=>r.difficulty===d&&r.source==="DSA Sheet").length;return <div className="coding-meter" key={d}><span>{d} · {n}/{total}</span><i><b style={{width:100*n/Math.max(total,n,1)+"%"}}/></i></div>;})}</section></div>
    <section className="coding-panel"><h2>Topic progress</h2><div className="topic-grid">{topics.map(t=>{const total=QUESTIONS.filter(q=>q.topic===t).length,n=s.solved.filter(r=>r.topic===t&&r.source==="DSA Sheet").length;return <div className="coding-meter" key={t}><span>{t} · {n}/{total}</span><i><b style={{width:100*n/total+"%"}}/></i></div>;})}</div></section>
    <section className="coding-panel"><h2>Recent activity</h2>{rows?.length?rows.slice(0,5).map(r=><div className="coding-row" key={r._id}><strong>{r.title}</strong><span>{r.topic} · {r.difficulty} · {r.status} · {new Date(r.createdAt).toLocaleDateString()}</span><button onClick={()=>{if(r.source==="DSA Sheet")sessionStorage.setItem("acevia-dsa-target",r.problemId);onNavigate(r.source==="DSA Sheet"?"dsa-sheet":"submissions");}}>{r.source==="DSA Sheet"?"Revisit →":"Review →"}</button></div>):<p>No recorded submissions yet.</p>}<button onClick={()=>onNavigate("submissions")}>View submissions →</button></section>
    {next&&<section className="coding-panel"><h2>Recommended next</h2><p>{next.title} · {next.topic} · {next.difficulty}</p><button onClick={()=>{sessionStorage.setItem("acevia-dsa-target",next.id);onNavigate("dsa-sheet");}}>Explore DSA Sheet →</button></section>}
  </main>;
}
