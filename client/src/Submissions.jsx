import {SmartSelect} from "./SelectionControls";
import {useState} from "react";
import {getToken} from "./authStorage";
import {apiUrl,useCodingData,codingStats,Metrics,Heatmap} from "./codingData";
import CodeEditor from "./CodeEditor";
export default function Submissions({onNavigate}){
 const {rows,error,retry}=useCodingData(),stats=codingStats(rows||[]);
 const [query,setQuery]=useState(""),[status,setStatus]=useState("All"),[source,setSource]=useState("All"),[detail,setDetail]=useState(null),[detailError,setDetailError]=useState("");
 const visible=(rows||[]).filter(r=>(status==="All"||r.status===status)&&(source==="All"||r.source===source)&&[r.title,r.language,r.topic].join(" ").toLowerCase().includes(query.toLowerCase()));
 const distribution=["Accepted","Wrong Answer","Compile Error","Runtime Error","Time Limit Exceeded"].map(label=>[label,(rows||[]).filter(r=>r.status===label).length]);
 const open=async id=>{try{const r=await fetch(apiUrl+"/api/code/submissions/"+id,{headers:{Authorization:"Bearer "+getToken()}});if(!r.ok)throw Error("Could not load submission.");setDetail((await r.json()).submission);setDetailError("");}catch(e){setDetailError(e.message);}};
 return <main className="coding-dashboard"><header className="dashboard-heading"><div><h1>My Submissions</h1><p>Review your solutions, track your attempts, and improve your coding performance.</p></div><button onClick={()=>onNavigate("coding")}>Continue coding →</button></header>
 {error?<p role="alert">{error} <button onClick={retry}>Retry</button></p>:!rows?<p>Loading submissions…</p>:<>
 <Metrics items={[["Total submissions",rows.length,"▦"],["Accepted",stats.accepted.length,"✓"],["Acceptance rate",stats.rate==null?null:stats.rate+"%","◎"],["Problems solved",stats.solved.length,"◇"]]}/>
 <div className="coding-columns"><section className="coding-panel"><h2>Submission activity</h2><Heatmap days={stats.days}/></section>
 <section className="coding-panel"><h2>Language usage</h2>{[...new Set(rows.map(r=>r.language))].map(l=><div className="coding-meter" key={l}><span>{l} · {rows.filter(r=>r.language===l).length}</span><i><b style={{width:100*rows.filter(r=>r.language===l).length/rows.length+"%"}}/></i></div>)}{!rows.length&&<p>No language activity yet.</p>}</section></div>
 <div className="coding-columns"><section className="coding-panel"><h2>Submission status</h2><div className="status-chart"><div className="status-donut" style={{background:statusGradient(distribution.map(x=>x[1]))}}><b>{rows.length}</b></div><div>{distribution.map(([label,n])=><p key={label}>{label} · {n}</p>)}</div></div></section>
 <section className="coding-panel"><h2>Difficulty breakdown</h2>{["Easy","Medium","Hard"].map(d=>{const n=rows.filter(r=>r.difficulty===d),accepted=n.filter(r=>r.status==="Accepted").length;return <div className="coding-meter" key={d}><span>{d} · {accepted}/{n.length} accepted attempts</span><i><b style={{width:100*accepted/Math.max(1,n.length)+"%"}}/></i></div>;})}</section></div>
 <section className="coding-panel"><h2>Submission history</h2><div className="coding-actions"><input placeholder="Search problems or languages" value={query} onChange={e=>setQuery(e.target.value)}/>
 <SmartSelect value={status} onChange={e=>setStatus(e.target.value)}>{["All","Accepted","Wrong Answer","Compile Error","Runtime Error"].map(x=><option key={x}>{x}</option>)}</SmartSelect>
 <SmartSelect value={source} onChange={e=>setSource(e.target.value)}>{["All","DSA Sheet","Coding Practice","Coding Interview"].map(x=><option key={x}>{x}</option>)}</SmartSelect></div>
 <div className="table-scroll"><table><thead><tr>{["Problem","Difficulty","Language","Source","Result","Date","Action"].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{visible.map(r=><tr key={r._id}><td>{r.title}</td><td>{r.difficulty}</td><td>{r.language}</td><td>{r.source}</td><td>{r.status}</td><td>{new Date(r.createdAt).toLocaleDateString()}</td><td><button onClick={()=>open(r._id)}>View</button></td></tr>)}</tbody></table></div>
 {!visible.length&&<p>{rows.length?"No matching submissions.":"No submissions yet. Start coding to record your first attempt."} <button onClick={()=>onNavigate("dsa-sheet")}>Start coding →</button></p>}</section></>}
 {detailError&&<p role="alert">{detailError}</p>}
 {detail&&<div className="workspace-overlay" onMouseDown={()=>setDetail(null)}><section className="coding-panel submission-dialog" role="dialog" aria-modal="true" aria-label="Submission details" onMouseDown={e=>e.stopPropagation()}>
 <h2>{detail.title}</h2><p>{detail.status} · {detail.language} · {detail.runtime}</p>
 <CodeEditor language={detail.language} value={detail.code} onChange={()=>{}} readOnly ariaLabel="Submitted code"/>
 {detail.results.map((r,i)=><p key={i}>Case {i+1} · {r.status} {r.compileOutput||r.stderr||""}</p>)}
 <button onClick={()=>setDetail(null)}>Close</button> <button onClick={()=>{if(detail.source==="DSA Sheet")sessionStorage.setItem("acevia-dsa-target",detail.problemId);onNavigate(detail.source==="DSA Sheet"?"dsa-sheet":"coding");}}>Revisit workspace →</button></section></div>}
 </main>;
}
function statusGradient(values){const total=values.reduce((a,b)=>a+b,0);if(!total)return "#344743";let p=0;return "conic-gradient("+values.map((v,i)=>{const end=p+v*100/total,s=["#5eead4","#e5ad62","#d87676","#9d86ca","#628ca3"][i]+" "+p+"% "+end+"%";p=end;return s;}).join(",")+")";}
