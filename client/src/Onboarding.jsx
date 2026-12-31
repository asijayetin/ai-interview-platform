import {SmartSelect} from "./SelectionControls";
import {useState} from "react";
import {getToken} from "./authStorage";
import {categories} from "./interviewCategories";
import {AuthBrand} from "./AuthShowcase";

const api=(import.meta.env.VITE_API_URL || (import.meta.env.DEV?"http://localhost:5000":"")).replace(/\/+$/,"").replace(/\/api$/i,"");
const read=()=>{try{return JSON.parse(localStorage.getItem("user") || "{}");}catch{return {};}};
export default function Onboarding({onDone}) {
  const [user,setUser]=useState(read);
  const p=user.candidateProfile || {};
  const key="acevia-onboarding:"+ (user.id || user.email);
  const [form,setForm]=useState(()=>{let draft={};try{draft=JSON.parse(localStorage.getItem(key)||"{}");}catch{/* empty */}
    return {level:"Student",role:"",skills:"",company:"",category:"General Interview",difficulty:"Intermediate",mode:"Voice",...p,...(p.skills?{skills:p.skills.join(", ")}:{}),...draft};});
  const [step,setStep]=useState(user.emailVerified ? user.onboardingStage==="interviewer"?2:1 : 0);
  const [otp,setOtp]=useState("");const [sent,setSent]=useState(false);const [until,setUntil]=useState(0);
  const [changing,setChanging]=useState(false),[newEmail,setNewEmail]=useState("");
  const [busy,setBusy]=useState(false);const [error,setError]=useState("");
  const [tick,setTick]=useState(0);
  // A timer only runs while the resend cooldown is active.
  const startCooldown=()=>{const end=Date.now()+60000;setUntil(end);setTick(Date.now());window.setTimeout(()=>setTick(end),60000);};
  const request=async(path,body,method="POST")=>{
    const r=await fetch(api+path,{method,headers:{"Content-Type":"application/json",Authorization:"Bearer "+getToken()},body:JSON.stringify(body)});
    const data=await r.json().catch(()=>({}));if(!r.ok)throw new Error(data.message || "Request failed.");return data;
  };
  const update=(k,v)=>setForm(f=>{const n={...f,[k]:v};localStorage.setItem(key,JSON.stringify(n));return n;});
  const saveUser=n=>{localStorage.setItem("user",JSON.stringify(n));setUser(n);};
  const changeEmail=async()=>{
    setBusy(true);setError("");
    try{const data=await request("/api/auth/onboarding-email",{email:newEmail},"PUT");
      saveUser({...user,email:data.email});setSent(false);setOtp("");setUntil(0);setTick(0);setChanging(false);
    }catch(e){setError(e.message);}finally{setBusy(false);}
  };
  const verify=async(check)=>{
    setBusy(true);setError("");
    try{
      await request(check?"/api/auth/verify-email-otp":"/api/auth/send-email-otp",{email:user.email,...(check?{otp}:{})});
      if(check){saveUser({...user,emailVerified:true,onboardingStage:"role"});setStep(1);}
      else{setSent(true);startCooldown();}
    }catch(e){setError(e.message);}finally{setBusy(false);}
  };
  const next=async()=>{setBusy(true);setError("");
    try{
      if(step===1){await request("/api/auth/onboarding-stage",{stage:"interviewer"},"PUT");saveUser({...user,onboardingStage:"interviewer"});setStep(2);}
      else {const data=await request("/api/auth/candidate-profile",{...form,skills:form.skills.split(",").map(s=>s.trim()).filter(Boolean)},"PUT");
        saveUser({...user,candidateProfile:data.candidateProfile,onboardingStage:"complete"});localStorage.removeItem(key);onDone();}
    }catch(e){setError(e.message);}finally{setBusy(false);}
  };
  return <main className="registration-page signup-theme"><div className="registration-inner"><AuthBrand/>
    <div className="auth-steps" aria-label="Registration progress">{["Account","Confirm email","Your role","Your interviewer"].map((s,i)=><span key={s} aria-current={i===step+1?"step":undefined} className={i<=step+1?"is-done":""}>{s}</span>)}</div>
    <p className="auth-step-label">STEP {step+2} OF 4</p>
    {step===0 ? <><h1>CONFIRM YOUR EMAIL.</h1><p>Enter the code sent to {user.email}.</p>
      {changing ? <form onSubmit={e=>{e.preventDefault();changeEmail();}}><label>New email<input type="email" required value={newEmail} onChange={e=>setNewEmail(e.target.value)}/></label>
        <div className="auth-actions"><button disabled={busy}>Save email</button><button type="button" onClick={()=>setChanging(false)}>Cancel</button></div></form> : <>
      {sent && <label>Verification code<input inputMode="numeric" autoComplete="one-time-code" value={otp} maxLength={6} onChange={e=>setOtp(e.target.value.replace(/\D/g,""))}/></label>}
      <div className="auth-actions"><button disabled={busy || tick<until} onClick={()=>verify(false)}>{sent?"Resend code":"Send code"}</button>
      {sent && <button disabled={busy || otp.length!==6} onClick={()=>verify(true)}>Confirm email</button>}</div>
      <button className="auth-text-link" onClick={()=>{setNewEmail(user.email);setChanging(true);setError("");}}>Change email</button></>}
      <button className="auth-text-link" onClick={()=>{localStorage.removeItem("user");sessionStorage.removeItem("token");localStorage.removeItem("token");window.location.reload();}}>Sign out to use another email</button>
    </> : step===1 ? <><h1>YOUR ROLE.</h1><p>Tell us what you’re preparing for.</p>
      <label>Experience<SmartSelect value={form.level} onChange={e=>update("level",e.target.value)}>{["Student","Early career","Mid-level","Senior"].map(x=><option key={x}>{x}</option>)}</SmartSelect></label>
      <label>Target role<input value={form.role} maxLength={100} onChange={e=>update("role",e.target.value)} placeholder="e.g. Java Developer"/></label>
      <label>Primary skills<input value={form.skills} onChange={e=>update("skills",e.target.value)} placeholder="Comma-separated skills"/></label>
      <label>Target company (optional)<input value={form.company} maxLength={100} onChange={e=>update("company",e.target.value)}/></label>
      <button className="registration-primary" disabled={busy || !form.role.trim()} onClick={next}>Continue →</button>
    </> : <><h1>YOUR INTERVIEWER.</h1><p>Set your practice preferences.</p>
      {[["category","Category",categories],["difficulty","Difficulty",["Beginner","Intermediate","Advanced"]],["mode","Mode",["Voice","Text"]]].map(([k,l,opts])=><label key={k}>{l}<SmartSelect value={form[k]} onChange={e=>update(k,e.target.value)}>{opts.map(x=><option key={x}>{x}</option>)}</SmartSelect></label>)}
      <div className="auth-actions"><button onClick={()=>setStep(1)}>Back</button><button className="registration-primary" disabled={busy} onClick={next}>{busy?"Saving…":"Finish setup →"}</button></div>
    </>}
    {error && <p role="alert">{error}</p>}
  </div></main>;
}
