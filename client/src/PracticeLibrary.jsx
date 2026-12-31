import {SmartSelect} from "./SelectionControls";
import {useState} from "react";
import {categories} from "./interviewCategories";

const rounds=[
  ["Introduction & pitch","General Interview","Practise introducing your experience and goals.","Beginner"],
  ["Technical fundamentals","Software Development","Explain concepts and reason through practical examples.","Intermediate"],
  ["Behavioral interview","Behavioral Interview","Describe real situations, actions and outcomes.","Intermediate"],
  ["HR interview","HR Interview","Explore motivation, collaboration and career goals.","Beginner"],
  ["Algorithms and data structures","Data Structures and Algorithms","Discuss approaches and their complexity.","Intermediate"],
  ["System design","System Design","Explore architecture and engineering trade-offs.","Advanced"],
  ["Data science interview","Data Science","Discuss modelling and evaluation decisions.","Intermediate"],
  ["Campus placement","Campus Placement","Prepare for an early-career interview.","Beginner"],
  ["Role-specific interview","General Interview","Tailor a round to any role you enter.","Intermediate"],
  ["Frontend accessibility","Software Development","Discuss accessible forms, keyboard navigation and interface testing.","Intermediate"],
  ["Backend API design","Software Development","Practise endpoint contracts, error handling and service boundaries.","Intermediate"],
  ["Full-stack delivery","Software Development","Explain how a feature moves from interface to API and storage.","Intermediate"],
  ["Java fundamentals","Software Development","Review object design, collections and exceptions.","Beginner"],
  ["Python fundamentals","Software Development","Discuss iterators, exceptions and practical data processing.","Beginner"],
  ["Database querying","Software Development","Explain joins, indexes and transaction trade-offs.","Intermediate"],
  ["Cloud fundamentals","System Design","Discuss deployment, availability and resource boundaries.","Beginner"],
  ["DevOps delivery","System Design","Explain build pipelines, containers and rollback planning.","Intermediate"],
  ["Security fundamentals","Software Development","Discuss identity, access checks and secure API design.","Intermediate"],
  ["Data analysis","Data Science","Explain data cleaning, visualization and interpreting results.","Beginner"],
  ["Machine learning evaluation","Data Science","Discuss train-test splits, metrics and leakage.","Intermediate"],
  ["Graph traversal","Data Structures and Algorithms","Compare breadth-first and depth-first traversal.","Intermediate"],
  ["Array problem solving","Data Structures and Algorithms","Explain a two-pointer or sliding-window approach.","Beginner"],
  ["Service scalability","System Design","Reason about caching, bottlenecks and failure recovery.","Advanced"],
  ["Project ownership","Behavioral Interview","Tell a structured story about owning a deliverable.","Intermediate"],
  ["Handling feedback","Behavioral Interview","Describe a difficult feedback conversation and its outcome.","Beginner"],
  ["Team conflict","Behavioral Interview","Explain how you resolved a disagreement over priorities.","Intermediate"],
  ["Internship introduction","Campus Placement","Connect a recent project to a placement role.","Beginner"],
  ["Career motivation","HR Interview","Explain your goals and interest in the role.","Beginner"]
];
export default function PracticeLibrary({onNavigate}){
  const [query,setQuery]=useState(""),[category,setCategory]=useState("All"),[level,setLevel]=useState("All");
  const visible=rounds.filter(([title,c,description,d])=>(category==="All"||c===category)&&(level==="All"||d===level)&&[title,c,description].join(" ").toLowerCase().includes(query.toLowerCase()));
  const start=([title,c,,d])=>{
    sessionStorage.setItem("acevia-library-config",JSON.stringify({category:c,difficulty:d,topics:title}));
    onNavigate("interview-setup");
  };
  return <main className="av-practice-library"><p className="av-label">PREPARE / PRACTICE LIBRARY</p>
    <h1>Practice library</h1><p>Choose a round and customise it for your target role.</p>
    <section className="av-next"><div><p className="av-label">START HERE</p><h2>Introduction & pitch</h2><p>Build confidence with a foundational conversation.</p></div>
      <button className="av-button av-button-primary" onClick={()=>start(rounds[0])}>Configure practice →</button></section>
    <div className="library-filters"><input aria-label="Search practice rounds" placeholder="Search rounds…" value={query} onChange={e=>setQuery(e.target.value)}/>
      <SmartSelect aria-label="Category" value={category} onChange={e=>setCategory(e.target.value)}>{["All",...categories].map(c=><option key={c}>{c}</option>)}</SmartSelect>
      <SmartSelect aria-label="Difficulty" value={level} onChange={e=>setLevel(e.target.value)}>{["All","Beginner","Intermediate","Advanced"].map(c=><option key={c}>{c}</option>)}</SmartSelect></div>
    <div className="av-library-rows">{visible.map(r=><article key={r[0]}><div><p className="av-label">{r[1]} · {r[3]}</p><h2>{r[0]}</h2><p>{r[2]}</p><small>Voice or text · Duration configurable</small></div>
      <button className="av-button" onClick={()=>start(r)}>Start practice →</button></article>)}</div>
    {!visible.length && <p>No matching rounds. Try changing your filters.</p>}
  </main>;
}
