import { useState, useEffect } from "react";
import { getToken } from "./authStorage";
import "./StudyLibrary.css";
const api=(import.meta.env.VITE_API_URL || (import.meta.env.DEV?"http://localhost:5000":"")).replace(/\/+$/,"").replace(/\/api$/i,"");
const auth=()=>({Authorization:"Bearer "+getToken(),"Content-Type":"application/json"});
function terms(text) {
  const stop=new Set("the and for with you your our that this from are will have has a an to in of is on as be by or we at it role work experience required preferred skills ability knowledge years".split(" "));
  return [...new Set((text.toLowerCase().match(/[a-z][a-z0-9+#.]{1,}/g)||[]).filter(t=>!stop.has(t)))];
}
export default function JobMatcher({onNavigate}) {
  const [resume,setResume]=useState(""),[job,setJob]=useState(""),[role,setRole]=useState(""),[company,setCompany]=useState("");
  const [file,setFile]=useState(""),[notice,setNotice]=useState(""),[result,setResult]=useState(null),[history,setHistory]=useState([]);
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    const c=new AbortController();
    fetch(api+"/api/workspace/jd-matcher",{headers:auth(),signal:c.signal}).then(r=>r.ok?r.json():null)
      .then(d=>{if(d)setHistory(d.data?.analyses||[]);}).catch(()=>{});
    return ()=>c.abort();
  },[]);
  const upload=async f=>{
    if(!f)return;
    if(!/\.(pdf|docx)$/i.test(f.name)||f.size>5*1024*1024){setNotice("Choose a PDF or DOCX up to 5 MB.");return;}
    setBusy(true);setNotice("Reading resume…");
    try {
      const body=new FormData();body.append("resume",f);
      const r=await fetch(api+"/api/workspace/resume-text",{method:"POST",headers:{Authorization:"Bearer "+getToken()},body});
      const d=await r.json();if(!r.ok)throw Error(d.message||"Could not read file.");
      setResume(d.text);setFile(f.name);setNotice("Resume loaded.");setResult(null);
    } catch(e){setNotice(e.message||"Upload failed.");} finally{setBusy(false);}
  };
  const useSaved=async()=>{
    try {
      const r=await fetch(api+"/api/workspace/resume-builder",{headers:auth()});if(!r.ok)throw Error();
      const v=(await r.json()).data?.values||{};const text=Object.entries(v).map(([k,x])=>k+": "+x).join("\n");
      if(!text)throw Error();setResume(text);setFile("Saved resume");setResult(null);setNotice("Saved resume loaded.");
    } catch {setNotice("No saved resume available.");}
  };
  const analyze=()=>{
    const required=terms(job), present=new Set(terms(resume));
    const matched=required.filter(t=>present.has(t)),missing=required.filter(t=>!present.has(t));
    setResult({matched,missing,score:required.length?Math.round(100*matched.length/required.length):0,role,company,date:new Date().toISOString()});
    setNotice("");
  };
  const save=async()=>{
    const next=[result,...history].slice(0,30);setBusy(true);
    try {
      const r=await fetch(api+"/api/workspace/jd-matcher",{method:"PUT",headers:auth(),body:JSON.stringify({data:{analyses:next}})});
      if(!r.ok)throw Error();setHistory(next);setNotice("Analysis saved.");
    } catch {setNotice("Could not save analysis.");} finally {setBusy(false);}
  };
  const exportReport=()=>{
    const blob=new Blob([JSON.stringify(result,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="acevia-match.json";a.click();URL.revokeObjectURL(url);
  };
  return <main className="fw-page"><p className="fw-kicker">ACEVIA / PREPARE</p><h1>Job Description Matcher</h1>
    <p className="fw-intro">Compare your resume against a role and identify terms worth reviewing.</p>
    {notice && <p className="fw-status" role="status">{notice}</p>}
    <div className="fw-grid fw-editor-grid">
      <section className="fw-card"><h2>Resume</h2>
        <label className="matcher-drop" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();upload(e.dataTransfer.files[0]);}}>
          <strong>Drop a PDF or DOCX here</strong><small>or choose a file · maximum 5 MB</small>
          <input type="file" accept=".pdf,.docx" onChange={e=>upload(e.target.files?.[0])}/>
        </label>
        <button className="fw-button" onClick={useSaved}>Use saved resume</button>
        <label>{file||"Resume text"}<textarea rows={9} value={resume} onChange={e=>{setResume(e.target.value);setResult(null);}} placeholder="Paste or edit your resume"/></label>
      </section>
      <section className="fw-card"><h2>Job details</h2><form onSubmit={e=>{e.preventDefault();analyze();}}>
        <label>Target role<input value={role} onChange={e=>setRole(e.target.value)}/></label>
        <label>Company<input value={company} onChange={e=>setCompany(e.target.value)}/></label>
        <label>Job description<textarea required rows={9} value={job} onChange={e=>{setJob(e.target.value);setResult(null);}}/></label>
        <button className="fw-primary" disabled={!resume.trim()||!job.trim()||busy}>Analyze match</button>
      </form></section>
    </div>
    {result && <section className="fw-card"><h2>Estimated keyword coverage</h2><div className="matcher-score">{result.score}%</div>
      <p>This is a text overlap estimate. It does not predict hiring decisions or verify experience.</p>
      <h3>Matching terms</h3><p>{result.matched.join(", ")||"None detected"}</p>
      <h3>Terms to review</h3><p>{result.missing.join(", ")||"None detected"}</p>
      <p>Review missing terms and add relevant experience only where it reflects your actual work.</p>
      <div className="study-actions"><button className="fw-button" onClick={()=>onNavigate("resume-builder")}>Improve resume</button>
        <button className="fw-button" onClick={()=>{sessionStorage.setItem("acevia-library-config",JSON.stringify({role,description:job.slice(0,1000),category:"General Interview"}));onNavigate("interview-setup");}}>Start mock interview</button>
        <button className="fw-button" disabled={busy} onClick={save}>Save analysis</button><button className="fw-button" onClick={exportReport}>Export report</button></div>
    </section>}
    <section className="fw-card"><h2>Previous analyses</h2>{history.length?history.map((h,i)=><button className="fw-button" key={i} onClick={()=>setResult(h)}>{h.role||"Analysis"} · {new Date(h.date).toLocaleDateString()} · {h.score}%</button>):<p>No saved analyses yet.</p>}</section>
  </main>;
}
