import { useState } from "react";
import { categories } from "./interviewCategories";
import {SelectionGroup,SearchableChoice,difficultyOptions,modeOptions} from "./SelectionControls";
export default function InterviewSetup({ onStart, onBack, initialFile }) {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const profile = user.candidateProfile || {};
  const [context] = useState(() => {
    let resume = {};
    try { resume = JSON.parse(sessionStorage.getItem("acevia-resume-context") || "{}"); } catch { /* no context */ }
    let library = {};
    try { library = JSON.parse(sessionStorage.getItem("acevia-library-config") || "{}"); } catch { /* no library context */ }
    return { ...resume, ...library, topic: library.topics || sessionStorage.getItem("acevia-library-topic") || "" };
  });
  const [form, setForm] = useState({ category: context.category || profile.category || "General Interview", role: context.role || profile.role || "", level: profile.level || "Student",
    difficulty: context.difficulty || "Beginner", duration: 10, mode: profile.mode || "Voice", company: profile.company || "", description: context.description || "", topics: context.topic || "", goals: "" });
  const [step, setStep] = useState(0);
  const [customRole, setCustomRole] = useState(false);
  const [file, setFile] = useState(initialFile || null);
  const [fileError, setFileError] = useState("");
  const update = (key,value) => setForm(f => ({...f,[key]:value}));
  const labels = ["Category","Configuration","Context","Review"];
  return <main className="onboarding-page"><p className="overview-kicker">MOCK INTERVIEW</p><h1>Configure your round</h1>
    <div className="onboarding-progress">{labels.map((l,i) => <span key={l} className={i<=step ? "current" : ""}>{i+1} · {l}</span>)}</div>
    <section className="studio-panel">
      {step===0 && <><h2>Choose a category</h2><div className="category-options">{categories.map(c => <button key={c} aria-pressed={form.category===c} onClick={() => update("category",c)}>{c}</button>)}</div></>}
      {step===1 && <><h2>Configure your interview</h2><div className="interview-config-grid">
        <div className="custom-role-choice">
          {customRole ? <label className="custom-role-input">Your target role
            <input autoFocus maxLength={80} value={form.role} onChange={e=>update("role",e.target.value)} placeholder="e.g. Dentist, Doctor Assistant, Architect" />
            <small>Enter any profession or job title. Your AI interview will use this role.</small>
          </label> : <SearchableChoice label="Target role" value={form.role} onChange={v=>update("role",v.slice(0,80))} options={["Software Engineer","Frontend Developer","Backend Developer","Full Stack Developer","Data Analyst","Data Scientist","QA Engineer","Java Developer","Product Manager"]}/>}
          <button type="button" className="custom-role-toggle" aria-pressed={customRole} onClick={()=>{setCustomRole(!customRole);update("role","");}}>{customRole?"Choose a suggested role":"+ Other role · Type your own"}</button>
        </div>
        <SelectionGroup label="Experience" options={["Student","Early career","Mid-level","Senior"]} value={form.level} onChange={v=>update("level",v)}/>
        <div className="full"><SelectionGroup label="Difficulty" variant="cards" options={difficultyOptions} value={form.difficulty} onChange={v=>update("difficulty",v)}/></div>
        <SelectionGroup label="Practice duration" options={[5,10,15,30].map(n=>({value:n,label:n+" min"}))} value={form.duration} onChange={v=>update("duration",v)}/>
        <SelectionGroup label="Interview mode" options={modeOptions} value={form.mode} onChange={v=>update("mode",v)} description={form.mode==="Voice"?"The interviewer speaks and your answers are transcribed. Microphone permission is required.":"Read questions and type your answers."}/>
        </div>
      </>}
      {step===2 && <><h2>Additional context</h2>{[["company","Company"],["description","Job description"],["topics","Custom topics"],["goals","Interview goals"]].map(([k,label])=><label key={k}>{label} (optional)<textarea maxLength={k==="description"?3000:300} value={form[k]} onChange={e=>update(k,e.target.value)}/></label>)}
        <label>Resume (optional, PDF or DOCX, up to 5 MB)<input type="file" accept=".pdf,.docx" onChange={e=>{
          const selected = e.target.files?.[0] || null;
          if (selected && (selected.size > 5*1024*1024 || !/\.(pdf|docx)$/i.test(selected.name))) {
            setFile(null); setFileError("Choose a PDF or DOCX up to 5 MB."); e.target.value = "";
          } else { setFile(selected); setFileError(""); }
        }}/></label>
        {file && <button onClick={()=>setFile(null)}>Remove {file.name}</button>}
        {fileError && <p role="alert">{fileError}</p>}
        <p>Resume text is sent to the AI provider for this interview. Voice rounds may save relevant topic summaries for follow-up questions.</p></>}
      {step===3 && <><h2>Review your round</h2><p>{form.category} · {form.role}</p><p>{form.level} · {form.difficulty} · {form.mode}</p><p>Target duration {form.duration} minutes. You can end the round early.</p>{form.mode==="Voice" && <p>Next, check your microphone and speakers before starting.</p>}</>}
      <div className="onboarding-actions"><button onClick={()=>step?setStep(step-1):onBack()}>Back</button>
        <button className="overview-primary" disabled={step===1 && !form.role.trim()} onClick={()=>{ if (step===3) { sessionStorage.removeItem("acevia-resume-context"); sessionStorage.removeItem("acevia-library-topic"); sessionStorage.removeItem("acevia-library-config"); onStart(form, file); } else setStep(step+1); }}>{step===3?"Start practice →":"Continue →"}</button></div>
    </section>
  </main>;
}
