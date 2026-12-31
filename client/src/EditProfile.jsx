import {SmartSelect} from "./SelectionControls";
import { useEffect, useState } from "react";
import { getToken } from "./authStorage";
import { categories } from "./interviewCategories";

const api = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : "")).replace(/\/+$/, "").replace(/\/api$/i, "");
export default function EditProfile({onDone}) {
  const [user] = useState(() => JSON.parse(localStorage.getItem("user") || "{}"));
  const p = user.candidateProfile || {};
  const [form, setForm] = useState({name:user.name || "", role:p.role || "", level:p.level || "Student", skills:(p.skills || []).join(", "), company:p.company || "", category:p.category || "General Interview", difficulty:p.difficulty || "Intermediate", mode:p.mode || "Voice"});
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [initial] = useState(()=>JSON.stringify(form));
  const dirty=JSON.stringify(form)!==initial;
  useEffect(()=>{
    if(!dirty)return;
    const warn=e=>{e.preventDefault();e.returnValue="";};
    window.addEventListener("beforeunload",warn);
    return ()=>window.removeEventListener("beforeunload",warn);
  },[dirty]);
  const update = (key,value) => setForm(f => ({...f,[key]:value}));
  const save = async e => {
    e.preventDefault(); setBusy(true); setError("");
    const headers = {"Content-Type":"application/json", Authorization:"Bearer "+getToken()};
    try {
      const r = await fetch(api+"/api/auth/profile",{method:"PUT",headers,body:JSON.stringify({name:form.name.trim()})});
      const identity = await r.json();
      if (!r.ok) throw new Error(identity.message || "Could not save your name.");
      const updated = {...user,...identity.user,name:form.name.trim()};
      localStorage.setItem("user",JSON.stringify(updated));
      if (form.role.trim()) {
        const response = await fetch(api+"/api/auth/candidate-profile",{method:"PUT",headers,body:JSON.stringify({...form,skills:form.skills.split(",").map(s=>s.trim()).filter(Boolean)})});
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Name saved. Could not save career preferences.");
        localStorage.setItem("user",JSON.stringify({...updated,candidateProfile:data.candidateProfile}));
      }
      onDone();
    } catch(err) {setError(err.message || "Could not save changes.");} finally {setBusy(false);}
  };
  return <main className="av-edit-profile"><p className="av-label">ACCOUNT / PROFILE</p><h1>Edit profile</h1><p>Update your identity and interview preferences.</p>
    <form onSubmit={save}>
      <section><h2>Personal information</h2><div className="av-form-grid">
        <label>Full name<input required minLength={2} maxLength={60} value={form.name} onChange={e=>update("name",e.target.value)}/></label>
        <label>Email address<input value={user.email || ""} readOnly/><small>Your sign-in email.</small></label>
      </div></section>
      <section><h2>Career information</h2><div className="av-form-grid">
        <label>Target role<input maxLength={100} value={form.role} onChange={e=>update("role",e.target.value)} placeholder="e.g. Product analyst"/></label>
        <label>Experience<SmartSelect value={form.level} onChange={e=>update("level",e.target.value)}>{["Student","Early career","Mid-level","Senior"].map(x=><option key={x}>{x}</option>)}</SmartSelect></label>
        <label>Skills<input value={form.skills} onChange={e=>update("skills",e.target.value)} placeholder="Comma-separated skills"/></label>
        <label>Target company<input maxLength={100} value={form.company} onChange={e=>update("company",e.target.value)}/></label>
      </div></section>
      <section><h2>Preparation preferences</h2><div className="av-form-grid">
        {[["category","Category",categories],["difficulty","Difficulty",["Beginner","Intermediate","Advanced"]],["mode","Mode",["Voice","Text"]]].map(([key,label,values])=><label key={key}>{label}<SmartSelect value={form[key]} onChange={e=>update(key,e.target.value)}>{values.map(x=><option key={x}>{x}</option>)}</SmartSelect></label>)}
      </div></section>
      {error && <p role="alert">{error}</p>}
      <div className="av-form-actions"><button className="av-button av-button-primary" disabled={busy || !dirty}>{busy?"Saving…":"Save changes"}</button><button type="button" className="av-button" onClick={()=>{if(!dirty || window.confirm("Discard unsaved changes?"))onDone();}}>Cancel</button></div>
    </form>
  </main>;
}
