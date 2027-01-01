import {SmartSelect} from "./SelectionControls";
import {useEffect,useState} from "react";
import {getToken} from "./authStorage";
import {apiUrl,Metrics} from "./codingData";
import "./CodingDashboard.css";
export default function InterviewHistory({onNavigate}){
 const [now]=useState(()=>Date.now());
 const [rows,setRows]=useState(null),[error,setError]=useState(""),[retry,setRetry]=useState(0);
 const [query,setQuery]=useState(""),[type,setType]=useState("All"),[range,setRange]=useState("All time"),[sort,setSort]=useState("Newest");
 useEffect(()=>{const c=new AbortController();fetch(apiUrl+"/api/interviews",{headers:{Authorization:"Bearer "+getToken()},signal:c.signal})
 .then(r=>{if(!r.ok)throw Error("Could not load interview history.");return r.json();}).then(d=>{setRows(d.interviews||[]);setError("");}).catch(e=>{if(!c.signal.aborted)setError(e.message);});return()=>c.abort();},[retry]);
 const days=range==="Last 7 days"?7:range==="Last 30 days"?30:range==="Last 90 days"?90:Infinity;
 const visible=(rows||[]).filter(r=>(type==="All"||r.interviewType===type)&&now-new Date(r.createdAt).getTime()<=days*86400000&&[r.role,r.interviewType].join(" ").toLowerCase().includes(query.toLowerCase()))
 .sort((a,b)=>sort==="Highest score"?(b.score??-1)-(a.score??-1):sort==="Oldest"?new Date(a.createdAt)-new Date(b.createdAt):new Date(b.createdAt)-new Date(a.createdAt));
 const scored=visible.filter(r=>r.score!=null&&Number.isFinite(Number(r.score))),avg=scored.length?scored.reduce((s,r)=>s+Number(r.score),0)/scored.length:null;
 const roles=[...new Set(scored.map(r=>r.role))].map(role=>{const a=scored.filter(r=>r.role===role);return [role,a.reduce((s,r)=>s+Number(r.score),0)/a.length,a.length];}).sort((a,b)=>b[2]-a[2]).slice(0,6);
 const report=r=>{sessionStorage.setItem("reportSessionId",r._id);onNavigate("interview-report");};
 const status=r=>r.score!=null || r.voiceComplete?"Evaluated":r.evaluationStatus==="Evaluating"?"Evaluating":r.evaluationStatus==="Failed"?"Evaluation failed":"Incomplete";
 const resume=r=>{
   if(r.voicePendingAnswer){
     sessionStorage.setItem("reportSessionId",r._id);
     onNavigate("interview-report");
   } else {
     sessionStorage.setItem("acevia-active-voice",r._id);
     onNavigate("voice-interview");
   }
 };
 const distribution=["Evaluated","Evaluating","Incomplete"].map(label=>[label,visible.filter(r=>(label==="Incomplete" ? ["Incomplete","Evaluation failed"].includes(status(r)) : status(r)===label)).length]);
 const weeks=Array.from({length:8},(_,i)=>{const end=now-(7-i)*7*86400000;return [new Date(end).toLocaleDateString(undefined,{month:"short",day:"numeric"}),visible.filter(r=>{const age=end-new Date(r.createdAt).getTime();return age>=0&&age<7*86400000;}).length];});
 const chronological=scored.slice().sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt));
 return <main className="coding-dashboard"><header className="dashboard-heading"><div><h1>Interview History</h1><p>Review sessions and understand your performance over time.</p></div><button onClick={()=>onNavigate("interview-setup")}>Start new interview →</button></header>
 <div className="coding-actions"><SmartSelect value={range} onChange={e=>setRange(e.target.value)}>{["All time","Last 7 days","Last 30 days","Last 90 days"].map(x=><option key={x}>{x}</option>)}</SmartSelect>
 <SmartSelect value={type} onChange={e=>setType(e.target.value)}>{["All","HR","Technical","Coding"].map(x=><option key={x}>{x}</option>)}</SmartSelect></div>
 {error?<p role="alert">{error} <button onClick={()=>setRetry(n=>n+1)}>Retry</button></p>:!rows?<p>Loading history…</p>:<>
 <Metrics items={[["Total interviews",visible.length,"▦"],["Evaluated",scored.length,"✓"],["Average score",avg==null?null:avg.toFixed(1)+"/10","◎"],["Best score",scored.length?Math.max(...scored.map(r=>Number(r.score)))+"/10":null,"◇"]]}/>
 <div className="coding-columns"><section className="coding-panel"><h2>Performance trend</h2>{scored.length<2?<p>Two evaluated interviews are needed to show a trend.</p>:<svg viewBox="0 0 400 150" role="img" aria-label="Interview score trend">
 <path d={`M0 ${140-avg*12} H400`} stroke="#889a97" strokeDasharray="4 4"/><polyline fill="none" stroke="#5eead4" strokeWidth="3" points={chronological.map((r,i)=>[12+i*376/(scored.length-1),140-r.score*12].join(",")).join(" ")}/>
 {chronological.map((r,i)=><circle key={r._id} cx={12+i*376/(scored.length-1)} cy={140-r.score*12} r="4" fill="#5eead4"><title>{new Date(r.createdAt).toLocaleDateString()} · {r.score}/10</title></circle>)}</svg>}</section>
 <section className="coding-panel"><h2>Role performance</h2>{roles.length?roles.map(([role,n,count])=><div className="coding-meter" key={role}><span>{role} · {n.toFixed(1)}/10 · {count} evaluated</span><i><b style={{width:n*10+"%"}}/></i></div>):<p>No evaluated roles yet.</p>}</section></div>
 <div className="coding-columns"><section className="coding-panel"><h2>Interview status</h2><div className="status-chart"><div className="status-donut" style={{background:donut(distribution.map(x=>x[1]))}}><b>{visible.length}</b></div><div>{distribution.map(([label,n])=><p key={label}>{label} · {n}</p>)}</div></div></section>
 <section className="coding-panel"><h2>Weekly activity</h2><div className="activity-bars">{weeks.map(([label,n])=><div key={label} title={label+" · "+n+" sessions"}><i style={{height:Math.max(2,n/Math.max(1,...weeks.map(w=>w[1]))*90)+"px"}}/><small>{label}</small></div>)}</div></section></div>
 <section className="coding-panel"><h2>Session history</h2><div className="coding-actions"><input placeholder="Search role or type…" value={query} onChange={e=>setQuery(e.target.value)}/><SmartSelect value={sort} onChange={e=>setSort(e.target.value)}>{["Newest","Oldest","Highest score"].map(x=><option key={x}>{x}</option>)}</SmartSelect></div>
 <div className="table-scroll"><table><thead><tr>{["Role","Type","Date","Duration","Score","Status","Action"].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{visible.map(r=><tr key={r._id}><td>{r.role}</td><td>{r.interviewType}</td><td>{new Date(r.createdAt).toLocaleDateString()}</td><td>{r.configuration?.duration? r.configuration.duration+" min":"—"}</td><td>{r.score==null?"—":r.score+"/10"}</td><td>{status(r)}</td><td>{r.interviewMode==="Voice" && !r.voiceComplete && r.score==null ? <button onClick={()=>resume(r)}>Resume / finish report</button> : <button onClick={()=>report(r)}>View report</button>} <button onClick={()=>onNavigate(r.interviewType==="Coding"?"coding-interview":"interview-setup")}>Practice again</button></td></tr>)}</tbody></table></div>{!visible.length&&<p>No matching sessions.</p>}</section></>}
 </main>;
}
function donut(values){const total=values.reduce((a,b)=>a+b,0)||1;let start=0;return "conic-gradient("+values.map((v,i)=>{const end=start+100*v/total;const s=["#5eead4","#448b83","#344743"][i]+ " "+start+"% "+end+"%";start=end;return s;}).join(",")+")";}
