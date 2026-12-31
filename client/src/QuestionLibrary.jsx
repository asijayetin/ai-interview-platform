import {SmartSelect} from "./SelectionControls";
import { useState } from "react";
const questions = [
  ["DSA","Beginner","When would you use a hash map instead of an array?","Compare lookup cost, ordering, and memory overhead."],
  ["DSA","Intermediate","How would you detect a cycle in a linked list?","Explain the two-pointer approach and its complexity."],
  ["Java","Beginner","How do abstract classes differ from interfaces?","Discuss state, inheritance and default methods."],
  ["Python","Beginner","What is the difference between a list and a tuple?","Cover mutability and use cases."],
  ["JavaScript","Intermediate","How does the event loop handle promises?","Describe the call stack, tasks and microtasks."],
  ["React","Intermediate","When should an effect have a dependency array?","Explain synchronization and cleanup."],
  ["Backend Development","Intermediate","How would you make a retryable API operation idempotent?","Discuss idempotency keys and stored outcomes."],
  ["SQL and DBMS","Intermediate","When can an index slow down a database?","Consider write costs, storage and query selectivity."],
  ["Operating Systems","Intermediate","What is a deadlock and how can it be prevented?","Explain the necessary conditions and prevention strategies."],
  ["Computer Networks","Beginner","What happens during a TCP handshake?","Describe SYN, SYN-ACK and ACK."],
  ["System Design","Advanced","How would you design a rate limiter for a distributed API?","Discuss algorithms, shared state and failure modes."],
  ["HR","Beginner","Why are you interested in this role?","Connect your experience and goals to the role."],
  ["Behavioral","Intermediate","Tell me about a time you resolved a disagreement.","Structure the answer around situation, action and result."],
];
export default function QuestionLibrary({ onNavigate }) {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const key = "acevia-question-bookmarks:" + (user.id || user.email || "user");
  const [saved,setSaved] = useState(() => { try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; } });
  const [search,setSearch] = useState("");
  const [category,setCategory] = useState("All");
  const [level,setLevel] = useState("All");
  const [only,setOnly] = useState(false);
  const toggle = q => { const next = saved.includes(q) ? saved.filter(x=>x!==q) : [...saved,q]; setSaved(next); localStorage.setItem(key,JSON.stringify(next)); };
  const filtered = questions.filter(([c,l,q]) => (category==="All" || c===category) && (level==="All" || l===level) && q.toLowerCase().includes(search.toLowerCase()) && (!only || saved.includes(q)));
  return <main className="library-page"><p className="overview-kicker">PREPARE</p><h1>Question library</h1>
    <div className="library-filters"><input aria-label="Search questions" placeholder="Search questions…" value={search} onChange={e=>setSearch(e.target.value)}/>
      <SmartSelect aria-label="Category" value={category} onChange={e=>setCategory(e.target.value)}>{["All",...new Set(questions.map(q=>q[0]))].map(x=><option key={x}>{x}</option>)}</SmartSelect>
      <SmartSelect aria-label="Difficulty" value={level} onChange={e=>setLevel(e.target.value)}>{["All","Beginner","Intermediate","Advanced"].map(x=><option key={x}>{x}</option>)}</SmartSelect>
      <label><input type="checkbox" checked={only} onChange={e=>setOnly(e.target.checked)}/> Bookmarked</label></div>
    {!filtered.length && <p>No matching questions.</p>}
    {filtered.map(([c,l,q,a])=><article className="studio-panel" key={q}><small>{c} · {l}</small><h2>{q}</h2>
      <details><summary>Reveal explanation</summary><p>{a}</p></details><div className="onboarding-actions">
        <button onClick={()=>toggle(q)}>{saved.includes(q)?"Remove bookmark":"Bookmark"}</button>
        <button onClick={()=>{ sessionStorage.setItem("acevia-library-topic",q); onNavigate("interview-setup"); }}>Practise topic →</button>
      </div></article>)}
    <button className="overview-text-button" onClick={()=>onNavigate("dsa-sheet")}>Open full DSA sheet →</button>
  </main>;
}
