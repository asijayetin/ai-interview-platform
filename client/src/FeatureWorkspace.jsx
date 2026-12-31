import {SmartSelect} from "./SelectionControls";
import { useEffect, useState } from "react";
import { getToken } from "./authStorage";
import { routeEntries } from "./workspaceRoutes";
import "./FeatureWorkspace.css";

const api = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : "")).replace(/\/+$/, "").replace(/\/api$/i, "");
const title = id => routeEntries.find(e => e[0] === id)?.[1] || id;
const configs = {
  "resume-builder": { fields: ["Full name","Email","Professional summary","Education","Experience","Projects","Skills","Certifications"] },
  "jd-matcher": { fields: ["Resume text","Job description"] },
  "career-profile": { fields: ["Target roles","Education","Skills","Experience","Projects","Certifications","Career objectives"] },
  "career-goals": { fields: ["Target role","Preparation deadline","Weekly practice target","Notes"] },
  "star-stories": { fields: ["Story title","Situation","Task","Action","Result"], collection: true },
  jobs: { fields: ["Job title","Company","Job URL","Notes"], collection: true },
  applications: { fields: ["Job title","Company","Job URL","Stage","Interview date","Notes"], collection: true },
  "company-prep": { fields: ["Company","Target role","Research notes","Questions to practise"], collection: true },
  flashcards: { fields: ["Topic","Question","Answer"], collection: true },
  "learning-roadmap": { fields: ["Target role","Preparation weeks","Focus topics"] },
};
const questions = [
  { type:"Aptitude", q:"A price rises from 80 to 100. What is the percentage increase?", options:["20%","25%","30%","40%"], answer:1, why:"The increase is 20 divided by the original 80, or 25%." },
  { type:"Reasoning", q:"What comes next in the sequence 2, 4, 8, 16?", options:["18","24","32","34"], answer:2, why:"Each number doubles." },
  { type:"Technical", q:"Which structure provides average O(1) key lookup?", options:["Array scan","Hash map","Linked list","Binary search tree"], answer:1, why:"A hash map uses a hash function to locate a bucket." },
  { type:"Communication", q:"Which response best clarifies an ambiguous request?", options:["Assume the goal","Ask a focused clarifying question","Ignore the ambiguity","Repeat the request verbatim"], answer:1, why:"A focused question establishes a shared understanding." }
];
const stages = ["Saved","Applied","Screening","Interview","Offer","Rejected"];
const library = [
  ["HR interview","Behavioral","15 min","hr-prep","Beginner",["All roles","HR Manager","Product Manager","Software Engineer","Data Analyst"]],
  ["Technical interview","Technical","20 min","interview-setup","Intermediate",["All roles","Software Engineer","Data Analyst"]],
  ["Coding interview","Coding","3 problems","coding-interview","Intermediate",["All roles","Software Engineer"]],
  ["Question bank","Mixed","Self-paced","question-library","All levels",["All roles","Software Engineer","Data Analyst","Product Manager","HR Manager"]]
];
const blank = () => ({ items: [], values: {}, completed: [], attempts: [] });
const words = s => [...new Set((s || "").toLowerCase().match(/[a-z][a-z0-9+#.-]{1,}/g) || [])];
const skills = ["javascript","typescript","java","python","c++","c#","react","node","sql","mongodb","aws","azure","docker","kubernetes","git","excel","figma","communication","leadership","testing","agile","html","css","go","rust","machine learning","data analysis","statistics","tensorflow","pytorch"];
const hasSkill = (text, skill) => text.toLowerCase().includes(skill);

export default function FeatureWorkspace({ page, onNavigate }) {
  const [data,setData] = useState(blank);
  const [draft,setDraft] = useState({});
  const [status,setStatus] = useState("Loading workspace…");
  const [ready,setReady] = useState(false);
  const [busy,setBusy] = useState(false);
  const [flipped,setFlipped] = useState({});
  const [bookmarks,setBookmarks] = useState(false);
  const [filter,setFilter] = useState("All");
  const [search,setSearch] = useState("");
  const [session,setSession] = useState(null);
  const [now,setNow] = useState(() => Date.now());
  const [remote,setRemote] = useState(null);
  const [template,setTemplate] = useState("Classic");
  const [roleFilter,setRoleFilter] = useState("All roles");
  const [difficultyFilter,setDifficultyFilter] = useState("All levels");
  const config = configs[page];
  const writable = Boolean(config) || ["saved-jobs","daily-practice","assessments","aptitude","communication","leaderboard","notifications"].includes(page);
  const headers = { Authorization: "Bearer " + getToken(), "Content-Type": "application/json" };
  useEffect(() => {
    const controller = new AbortController();
    const url = writable ? "/api/workspace/" + page : "/api/interviews";
    if (page === "interview-library" || page === "hr-prep") {
      queueMicrotask(() => { if (!controller.signal.aborted) { setReady(true); setStatus(""); } });
      return () => controller.abort();
    }
    fetch(api + url, { headers: { Authorization: headers.Authorization }, signal: controller.signal })
      .then(r => { if (!r.ok) throw Error("Could not load workspace."); return r.json(); })
      .then(d => { setData({ ...blank(), ...d.data }); setRemote(d.interviews || []); setReady(true); setStatus(""); })
      .catch(e => { if (!controller.signal.aborted) setStatus(e.message || "Could not load workspace."); });
    return () => controller.abort();
  // Each destination mounts its own workspace.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);
  useEffect(() => {
    if (page !== "leaderboard" && page !== "notifications") return;
    const controller = new AbortController();
    fetch(api + (page === "leaderboard" ? "/api/leaderboard" : "/api/interviews"), {
      headers: { Authorization: "Bearer " + getToken() }, signal: controller.signal
    }).then(r=>{if(!r.ok) throw Error("Could not load activity."); return r.json();})
      .then(d=>setRemote(page==="leaderboard" ? d.rankings || [] : d.interviews || []))
      .catch(e=>{if(!controller.signal.aborted) setStatus(e.message);});
    return ()=>controller.abort();
  }, [page]);
  useEffect(() => {
    if (!session) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [session]);
  useEffect(() => {
    if (page !== "resume-builder" || !ready || !Object.keys(draft).length) return;
    const nextValues = { ...data.values, ...draft };
    if (JSON.stringify(nextValues) === JSON.stringify(data.values)) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(api + "/api/workspace/resume-builder", {
        method: "PUT", signal: controller.signal,
        headers: { Authorization: "Bearer " + getToken(), "Content-Type": "application/json" },
        body: JSON.stringify({ data: { ...data, values: nextValues } })
      }).then(r => { if (!r.ok) throw Error("Autosave failed."); return r.json(); })
        .then(result => { setData(result.data); setStatus("Autosaved to your account."); })
        .catch(e => { if (!controller.signal.aborted) setStatus(e.message); });
    }, 800);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [page, ready, draft, data]);
  const save = async next => {
    if (!ready || busy) return false;
    setBusy(true); setStatus("Saving…");
    try {
      const r = await fetch(api + "/api/workspace/" + page, { method:"PUT", headers, body:JSON.stringify({ data:next }) });
      if (!r.ok) throw Error("Could not save changes.");
      setData(next); setStatus("Saved to your account."); return true;
    } catch(e) { setStatus(e.message || "Could not save changes."); return false; }
    finally { setBusy(false); }
  };
  const setField = (key,value) => setDraft(d => ({...d,[key]:value}));
  const uploadResume = async file => {
    if (!file) return;
    setStatus("Reading resume…");
    try {
      const body = new FormData(); body.append("resume",file);
      const r = await fetch(api + "/api/workspace/resume-text", { method:"POST", headers:{ Authorization:headers.Authorization }, body });
      const result = await r.json();
      if (!r.ok) throw Error(result.message || "Could not read resume.");
      setField("Resume text",result.text); setStatus("Resume text loaded.");
    } catch(e) { setStatus(e.message || "Could not read resume."); }
  };
  const values = data.values || {};
  const items = data.items || [];
  const edit = (item,index) => setDraft({...item, _index:index});
  const submit = async e => {
    e.preventDefault();
    const { _index, ...fields } = draft;
    if (config.collection) {
      const next = items.slice();
      if (_index == null) next.push({...fields,id:crypto.randomUUID()});
      else next[_index] = fields;
      if (await save({...data,items:next})) setDraft({});
    } else if (await save({...data,values:fields})) setDraft({});
  };
  const remove = async index => { if (await save({...data,items:items.filter((_,i)=>i!==index)})) setDraft({}); };
  const fieldValue = key => draft[key] ?? (config?.collection ? "" : values[key] || "");
  const currentValues = {...values,...draft};
  const roadmap = page === "learning-roadmap" && values["Target role"] ?
    Array.from({length:Math.max(1,Math.min(12,Number(values["Preparation weeks"])||4))*5},(_,i)=>({
      id:i, title:`Week ${Math.floor(i/5)+1}, day ${i%5+1}`,
      task:`${["Review fundamentals","Practice questions","Apply concepts","Review mistakes","Complete a mock round"][i%5]} · ${(values["Focus topics"]||values["Target role"]).split(",")[Math.floor(i/5)%((values["Focus topics"]||values["Target role"]).split(",").length)].trim()}`
    })) : [];
  const match = () => {
    const resume = currentValues["Resume text"] || "", jd = currentValues["Job description"] || "";
    const required = skills.filter(s => hasSkill(jd,s));
    return { matched:required.filter(s=>hasSkill(resume,s)), missing:required.filter(s=>!hasSkill(resume,s)) };
  };
  const quiz = ["assessments","aptitude","communication"].includes(page);
  const quizSet = questions.filter(q => page === "aptitude" ? ["Aptitude","Reasoning"].includes(q.type) : page === "communication" ? q.type === "Communication" : filter === "All" || q.type === filter);
  const startQuiz = () => { const started = Date.now(); setNow(started); setSession({ questions:quizSet, answers:{}, index:0, deadline:started+180000 }); };
  const finishQuiz = async () => {
    const score = session.questions.filter((q,i)=>session.answers[i]===q.answer).length;
    if (await save({...data,attempts:[...(data.attempts||[]),{ date:new Date().toISOString(),score,total:session.questions.length,answers:session.answers,types:session.questions.map(q=>q.type) }]}))
      setSession({...session,finished:true});
  };
  const openLink = url => { try { const u = new URL(url); if (["https:","http:"].includes(u.protocol)) window.open(u.href,"_blank","noopener,noreferrer"); } catch { setStatus("Enter a valid http or https job URL."); } };
  const saveJob = async item => {
    try {
      const r = await fetch(api + "/api/workspace/saved-jobs", { headers });
      if (!r.ok) throw Error();
      const saved = (await r.json()).data || {};
      const list = saved.items || [];
      if (list.some(j=>j.id===item.id)) { setStatus("Job already saved."); return; }
      const response = await fetch(api + "/api/workspace/saved-jobs", { method:"PUT", headers,
        body:JSON.stringify({ data:{...saved,items:[...list,item]} }) });
      if (!response.ok) throw Error();
      setStatus("Job saved to your account.");
    } catch { setStatus("Could not save job."); }
  };
  const rows = remote || [];
  const scored = rows.filter(r=>r.score != null && Number.isFinite(Number(r.score)));
  const info = {
    "interview-library":"Browse interview formats and launch a practice round.",
    "hr-prep":"Prepare behavioral examples and practise an HR interview.",
    "daily-practice":"Complete a focused exercise each day.",
    flashcards:"Create and revise your own topic-based flashcards.",
    assessments:"Take a timed assessment and review explanations.",
    aptitude:"Practise quantitative aptitude and reasoning.",
    communication:"Practise clear professional communication.",
    jobs:"Manage real job links you find and want to explore.",
    "saved-jobs":"Review your saved opportunities.",
    applications:"Track applications through each hiring stage.",
    "company-prep":"Keep company research and interview questions together.",
    "jd-matcher":"Compare resume text with a job description using skill matching.",
    "resume-builder":"Edit your resume and print the live preview as a PDF.",
    "career-profile":"Maintain your professional career details.",
    "career-goals":"Set preparation targets and deadlines.",
    "star-stories":"Save structured behavioral interview stories.",
    "interview-history":"Review your saved interview sessions.",
    "skill-analysis":"Explore skills from your evaluated interviews.",
    "weekly-progress":"Review activity from your saved interview sessions.",
    "coding-analytics":"Review your coding interview results.",
    submissions:"Review coding interview submissions.",
    achievements:"Milestones based on your saved interview activity.",
    leaderboard:"Compare evaluated rounds with participants who choose to join.",
    notifications:"Account activity and notifications appear here."
  };
  const go = (id,label) => <button type="button" className="fw-button" onClick={()=>onNavigate(id)}>{label || title(id)} →</button>;
  const launch = (id, type) => {
    if (id === "interview-setup") {
      sessionStorage.setItem("acevia-library-config", JSON.stringify({
        ...(roleFilter !== "All roles" ? { role:roleFilter } : {}),
        category: type === "Behavioral" || page === "hr-prep" ? "HR Interview" : "Software Development"
      }));
    }
    onNavigate(id);
  };
  const card = (label,body) => <section className="fw-card"><h2>{label}</h2>{body}</section>;
  return <main className="fw-page">
    <p className="fw-kicker">ACEVIA / WORKSPACE</p><h1>{title(page)}</h1><p className="fw-intro">{info[page]}</p>
    {status && <p className="fw-status" role="status">{status}</p>}
    {["interview-library","hr-prep"].includes(page) && <>
      <div className="fw-filters"><input aria-label="Search formats" placeholder="Search formats" value={search} onChange={e=>setSearch(e.target.value)}/><SmartSelect aria-label="Interview type" value={filter} onChange={e=>setFilter(e.target.value)}>{["All","Behavioral","Technical","Coding","Mixed"].map(x=><option key={x}>{x}</option>)}</SmartSelect>
        <SmartSelect aria-label="Target role" value={roleFilter} onChange={e=>setRoleFilter(e.target.value)}>{["All roles","Software Engineer","Data Analyst","Product Manager","HR Manager"].map(x=><option key={x}>{x}</option>)}</SmartSelect>
        <SmartSelect aria-label="Difficulty" value={difficultyFilter} onChange={e=>setDifficultyFilter(e.target.value)}>{["All levels","Beginner","Intermediate"].map(x=><option key={x}>{x}</option>)}</SmartSelect></div>
      <div className="fw-grid">{library.filter(([n,t,,,level,roles])=>(page!=="hr-prep"||t==="Behavioral")&&(filter==="All"||filter===t)&&(roleFilter==="All roles"||roles.includes(roleFilter))&&(difficultyFilter==="All levels"||level===difficultyFilter)&&(n+" "+t).toLowerCase().includes(search.toLowerCase())).map(([n,t,d,id,level])=><section className="fw-card" key={n}><small>{t} · {d} · {level}</small><h2>{n}</h2><p>Prepare for a {t.toLowerCase()} round with guided practice.</p><button className="fw-button" onClick={()=>launch(id==="hr-prep"?"interview-setup":id,t)}>Start →</button></section>)}</div>
      {page==="hr-prep" && go("star-stories","Prepare STAR stories")}
    </>}
    {config && <div className="fw-grid fw-editor-grid">
      {card(draft._index != null ? "Edit entry" : config.collection ? "Add entry" : "Your details",
        <form onSubmit={submit}>
          {page==="jd-matcher" && <label>Upload resume (PDF or DOCX)<input type="file" accept=".pdf,.docx" onChange={e=>uploadResume(e.target.files?.[0])}/></label>}
          {page==="jd-matcher" && <button type="button" className="fw-button" onClick={async()=>{
            try { const r=await fetch(api+"/api/workspace/resume-builder",{headers}); if(!r.ok)throw Error();
              const v=(await r.json()).data?.values || {};
              const text=Object.entries(v).map(([k,x])=>k+": "+x).join("\n");
              if(!text)throw Error(); setField("Resume text",text);setStatus("Saved resume loaded.");
            } catch {setStatus("No saved resume available.");}
          }}>Use saved resume</button>}
          {config.fields.map((key,i)=><label key={key}>{key}
          {key==="Stage" ? <SmartSelect value={fieldValue(key)||"Saved"} onChange={e=>setField(key,e.target.value)}>{stages.map(s=><option key={s}>{s}</option>)}</SmartSelect>
          : (i===0 && key!=="Resume text") || ["Email","Job URL","Interview date","Preparation deadline"].includes(key)
            ? <input type={key==="Email"?"email":key==="Job URL"?"url":key.includes("date")||key.includes("deadline")?"date":"text"} required={i===0} value={fieldValue(key)} onChange={e=>setField(key,e.target.value)}/>
            : <textarea rows={3} value={fieldValue(key)} onChange={e=>setField(key,e.target.value)}/>}
        </label>)}
          <button className="fw-primary" disabled={!ready||busy}>Save {config.collection?"entry":"changes"}</button>
          {draft._index != null && <button type="button" className="fw-button" onClick={()=>setDraft({})}>Cancel</button>}
        </form>)}
      {page==="resume-builder" ? card("Live resume preview",<>
        <div className="fw-filters"><SmartSelect value={template} onChange={e=>setTemplate(e.target.value)}><option>Classic</option><option>Modern</option></SmartSelect><button className="fw-button" onClick={()=>window.print()}>Print / PDF</button></div>
        <article className={"fw-resume fw-resume-"+template}><h2>{currentValues["Full name"]||"Your name"}</h2><p>{currentValues.Email}</p>{config.fields.slice(2).map(k=><div key={k}><h3>{k}</h3><p>{currentValues[k]||"—"}</p></div>)}</article>
      </>) : page==="jd-matcher" ? card("Skill comparison",<><p>Enter both texts to compare recognized skills.</p><h3>Matching skills</h3><p>{match().matched.join(", ")||"None detected"}</p><h3>Skills to review</h3><p>{match().missing.join(", ")||"None detected"}</p><h3>Interview preparation</h3><p>{match().missing.map(s=>"Prepare an example of "+s).join(" · ")||"Prepare examples of your relevant experience."}</p><small>Keyword comparison using a limited skill vocabulary.</small></>)
      : config.collection ? card("Saved entries",<>{page==="flashcards" && <button className="fw-button" onClick={()=>setBookmarks(b=>!b)}>{bookmarks?"Show all cards":"Show bookmarks"}</button>}{items.length ? items.map((item,i)=>bookmarks && page==="flashcards" && !item.bookmarked ? null : <article className="fw-row" key={item.id||i}>
        <strong>{item[config.fields[0]]}</strong><p>{Object.entries(item).filter(([k])=>k!=="id"&&k!==config.fields[0]&&(page!=="flashcards"||!["Question","Answer"].includes(k))).map(([k,v])=>v&&<span key={k}>{k}: {String(v)} · </span>)}</p>
        {page==="flashcards" && <p>{flipped[i]?item.Answer:item.Question}</p>}
        <button className="fw-button" onClick={()=>edit(item,i)}>Edit</button> <button className="fw-button" onClick={()=>remove(i)} disabled={busy}>Delete</button>
        {item["Job URL"] && <button className="fw-button" onClick={()=>openLink(item["Job URL"])}>Open job</button>}
        {page==="flashcards" && <button className="fw-button" onClick={()=>setFlipped(f=>({...f,[i]:!f[i]}))}>{flipped[i]?"Show question":"Flip card"}</button>}
        {page==="flashcards" && <button className="fw-button" onClick={()=>save({...data,items:items.map((v,n)=>n===i?{...v,bookmarked:!v.bookmarked}:v)})}>{item.bookmarked?"Bookmarked":"Bookmark"}</button>}
        {page==="jobs" && <button className="fw-button" onClick={()=>saveJob(item)}>Save job</button>}
      </article>) : <p>No saved entries yet.</p>}</>) : card("Saved profile",<><p>{Object.values(values).some(Boolean)?"Your details are saved to your account.":"Add your details to get started."}</p>
        <button className="fw-button" onClick={()=>setDraft({...values})}>Edit saved details</button></>)}
    </div>}
    {page==="learning-roadmap" && roadmap.length>0 && card("Daily learning plan",roadmap.map(day=><article className="fw-row" key={day.id}>
      <strong>{day.title}</strong><p>{day.task}</p><label className="fw-option"><input type="checkbox" checked={Boolean(data.completed?.includes(day.id))} disabled={busy} onChange={()=>save({...data,completed:data.completed?.includes(day.id)?data.completed.filter(i=>i!==day.id):[...(data.completed||[]),day.id]})}/>Complete</label>
    </article>))}
    {page==="saved-jobs" && card("Saved opportunities",<>
      {items.length ? items.map((item,i)=><article className="fw-row" key={item.id||i}>
        <strong>{item["Job title"]}</strong><p>{item.Company}</p>
        <button className="fw-button" onClick={()=>openLink(item["Job URL"])}>Open job</button>{" "}
        <button className="fw-button" disabled={busy} onClick={()=>remove(i)}>Remove</button>
      </article>) : <p>No saved jobs yet.</p>}{go("jobs","Manage jobs")}
    </>)}
    {page==="daily-practice" && card("Today's exercises",questions.map((q,i)=><article className="fw-row" key={q.type}><small>{q.type}</small><h3>{q.q}</h3>
      <details><summary>Show explanation</summary><p>{q.options[q.answer]} · {q.why}</p></details>
      <button className="fw-button" disabled={!ready||busy} onClick={()=>save({...data,completed:[...new Set([...(data.completed||[]),new Date().toLocaleDateString()+":"+i])]})}>{data.completed?.includes(new Date().toLocaleDateString()+":"+i)?"Completed ✓":"Mark complete"}</button></article>))}
    {quiz && card("Timed practice",session ? session.finished ? <>
      <h3>Score {session.questions.filter((q,i)=>session.answers[i]===q.answer).length} / {session.questions.length}</h3>
      {session.questions.map((q,i)=><p key={q.q}><strong>{i+1}. {q.q}</strong><br/>{q.why}</p>)}
      <button className="fw-button" onClick={()=>setSession(null)}>Try again</button>
    </> : <>
      <p>Time left {Math.max(0,Math.ceil((session.deadline-now)/1000))} seconds</p>
      <h3>{session.questions[session.index].q}</h3>
      {session.questions[session.index].options.map((o,i)=><label className="fw-option" key={o}><input type="radio" checked={session.answers[session.index]===i} onChange={()=>setSession(s=>({...s,answers:{...s.answers,[s.index]:i}}))}/>{o}</label>)}
      {session.index<session.questions.length-1 && now<session.deadline ? <button className="fw-primary" onClick={()=>setSession(s=>({...s,index:s.index+1}))}>Next</button>
        : <button className="fw-primary" disabled={busy} onClick={finishQuiz}>Submit assessment</button>}
    </> : <>
      {page==="assessments" && <SmartSelect value={filter} onChange={e=>setFilter(e.target.value)}>{["All","Aptitude","Reasoning","Technical","Communication"].map(t=><option key={t}>{t}</option>)}</SmartSelect>}
      <button className="fw-primary" disabled={!ready} onClick={startQuiz}>Start 3-minute assessment</button>
      <h3>Attempt history</h3>{(data.attempts||[]).map((a,i)=><p key={i}>{new Date(a.date).toLocaleDateString()} · {a.score}/{a.total}</p>)}
    </>)}
    {["interview-history","submissions","coding-analytics","skill-analysis","weekly-progress","achievements"].includes(page) && card("Your activity",
      !remote ? <p>{status || "Loading activity…"}</p> : <>
        <p>{rows.length} saved interview sessions · {scored.length} evaluated</p>
        {page==="achievements" && <p>{scored.length?"✓ First evaluated interview":"○ First evaluated interview"} · {scored.length?"Unlocked":"Locked"}</p>}
        {page==="skill-analysis" && ["communicationScore","relevanceScore","clarityScore"].map(k=>{const v=scored.filter(r=>r[k]!=null);return <p key={k}>{k.replace("Score","")} · {v.length?(v.reduce((s,r)=>s+Number(r[k]),0)/v.length).toFixed(1)+"/10":"—"}</p>})}
        {rows.filter(r=>!["submissions","coding-analytics"].includes(page)||r.interviewType==="Coding").map(r=><article className="fw-row" key={r._id}>
          <strong>{r.role||r.interviewType||"Interview"}</strong><p>{new Date(r.createdAt).toLocaleDateString()} · {r.score??"—"}/10</p>
          <button className="fw-button" onClick={()=>{sessionStorage.setItem("reportSessionId",r._id);onNavigate("interview-report");}}>View reports</button>
        </article>)}
        {!rows.length && <p>No saved activity yet.</p>}{go("interview-hub","Start interview")}
      </>)}
    {page==="leaderboard" && <>{card("Participation",<>
      <label className="fw-option"><input type="checkbox" checked={Boolean(values.optIn)} disabled={!ready||busy} onChange={e=>save({...data,values:{...values,optIn:e.target.checked}})}/> Join the public leaderboard</label>
      <label>Public nickname<input value={fieldValue("nickname")} onChange={e=>setField("nickname",e.target.value)}/></label>
      <button className="fw-button" disabled={!ready||busy} onClick={()=>save({...data,values:{...values,...draft}})}>Save nickname</button>
      <p>Your nickname and average score are visible when you opt in.</p>
    </>)}{card("Rankings",remote?.length ? remote.map(r=><p key={r.rank}>#{r.rank} · {r.nickname} · {Number(r.average).toFixed(1)}/10 · {r.rounds} rounds</p>) : <p>No participating users with evaluated rounds yet.</p>)}</>}
    {page==="notifications" && card("Interview activity",<>
      {remote?.filter(r=>r.score!=null).length ? <button className="fw-button" disabled={busy} onClick={()=>save({...data,completed:remote.filter(r=>r.score!=null).map(r=>r._id)})}>Mark all as read</button> : <p>No evaluated interviews yet.</p>}
      {remote?.filter(r=>r.score!=null).map(r=><article className="fw-row" key={r._id}><strong>{data.completed?.includes(r._id)?"Read":"New"} · Report ready</strong><p>{r.role} · {new Date(r.createdAt).toLocaleDateString()}</p><button className="fw-button" onClick={()=>{sessionStorage.setItem("reportSessionId",r._id);onNavigate("interview-report");}}>View report</button></article>)}
    </>)}
    {page==="applications" && card("Pipeline",<div className="fw-pipeline">{stages.map(stage=><div key={stage}><strong>{stage}</strong>{items.map((item,i)=>(item.Stage||"Saved")===stage && <article className="fw-row" key={item.id||i}><p>{item["Job title"]} · {item.Company}</p><SmartSelect aria-label={"Move "+item["Job title"]} value={stage} disabled={busy} onChange={e=>save({...data,items:items.map((v,n)=>n===i?{...v,Stage:e.target.value}:v)})}>{stages.map(s=><option key={s}>{s}</option>)}</SmartSelect></article>)}</div>)}</div>)}
    {page==="jd-matcher" && <p className="fw-status">Detected terms {words(currentValues["Job description"]).length}</p>}
  </main>;
}

