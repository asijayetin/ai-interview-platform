import { useEffect, useState } from "react";
import AviDialog from "./AviDialog";
import AviIcon from "./AviIcons";
import { aviFetch, aviJson, localProfile } from "./aviApi";
import { getToken } from "./authStorage";
import { gmailComposeUrl } from "./supportEmail";
const defaultEmail="acevia.support@gmail.com";
const categories=["Bug Report","Account and Login Issue","Interview Issue","Compiler and Coding Issue","Assessment Issue",
  "Incorrect Question or Answer","Resume Analysis Issue","Payment and Subscription Issue","Performance Issue","UI and Layout Issue","Feature Request","Other"];
const faqs=[
  ["How do I start a mock interview?","Open Prepare → AI Mock Interview, choose your interview settings and follow the device check."],
  ["How do I reset my password?","Choose Forgot password on the sign-in page and enter your account email to request a reset link."],
  ["Why is my microphone not working?","Check your browser's microphone permission and selected input device. Close other apps using the microphone, then retry the device check."],
  ["Where are my interview reports?","Open Insights → Interview Reports or Interview History to review saved feedback."],
  ["How do I practice coding?","Open Coding → DSA Sheet for topic practice, or Coding Practice for an assessment."],
  ["How do I report an incorrect question?","Choose Report an Issue here, select Incorrect Question or Answer and include the question title."],
  ["How do I use Resume Analyzer?","Open Prepare → Resume Analyzer and follow the upload and analysis prompts."],
  ["How do I contact support?","Email acevia.support@gmail.com or submit a report through this form."],
  ["What if a payment fails?","Check your payment status in Plans before retrying. If you were charged, report the issue with the payment reference, without sharing card details."],
  ["Where is my preparation progress?","Visit Dashboard or Insights → Weekly Progress to review saved activity."]
];
export default function HelpSupport({onClose,onAsk,initialMode="home",page,prefill}) {
  const profile=localProfile();
  const [mode,setMode]=useState(initialMode), [contact,setContact]=useState({name:profile.name || "",email:profile.email || ""});
  const [category,setCategory]=useState(initialMode==="suggest"?"Feature Request":"Bug Report");
  const [subject,setSubject]=useState(prefill?.subject || ""),[description,setDescription]=useState(prefill?.description || "");
  const [diagnostics,setDiagnostics]=useState(false),[file,setFile]=useState(null),[preview,setPreview]=useState("");
  const [includeChat,setIncludeChat]=useState(false);
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[ticket,setTicket]=useState(null);
  const [reports,setReports]=useState([]),[selected,setSelected]=useState(null),[admin,setAdmin]=useState(false);
  const [adminData,setAdminData]=useState(null),[filter,setFilter]=useState(""),[query,setQuery]=useState("");
  const [note,setNote]=useState(""),[reply,setReply]=useState(""),[status,setStatus]=useState("Open");
  const [copied,setCopied]=useState("");
  const [email,setEmail]=useState(defaultEmail),[adminCategory,setAdminCategory]=useState("");
  const diagnostic={page,browser:navigator.userAgent.slice(0,180),device:innerWidth<768?"Mobile":"Desktop",resolution:screen.width+" × "+screen.height};
  useEffect(()=>{let live=true;aviJson("/support/config").then(d=>{if(live){setAdmin(d.admin);if(d.email)setEmail(d.email);}}).catch(()=>{});return ()=>{live=false;};},[]);
  useEffect(()=>{if(!file)return;const url=URL.createObjectURL(file);const timer=setTimeout(()=>setPreview(url),0);return ()=>{clearTimeout(timer);URL.revokeObjectURL(url);};},[file]);
  const changeMode=m=>{setError("");setSelected(null);setMode(m);};
  const copy=async(value)=>{try{await navigator.clipboard.writeText(value);setCopied(value);}catch{setError("Could not copy. Please select the text manually.");}};
  const loadReports=async()=>{changeMode("reports");setBusy(true);try{setReports(await aviJson("/support/tickets"));}catch(e){setError(e.message);}finally{setBusy(false);}};
  const loadAdmin=async()=>{changeMode("admin");setBusy(true);try{setAdminData(await aviJson("/support/admin?"+new URLSearchParams({status:filter,category:adminCategory,q:query})));}catch(e){setError(e.message);}finally{setBusy(false);}};
  const submit=async e=>{
    e.preventDefault();setError("");setBusy(true);
    const form=new FormData();
    Object.entries({...contact,category,subject,description,website:""}).forEach(([k,v])=>form.append(k,v));
    if(diagnostics) form.append("diagnostic",JSON.stringify(diagnostic));
    if(file) form.append("screenshot",file);
    try {const r=await aviJson("/support/tickets",{method:"POST",body:form});setTicket(r);setMode("success");}
    catch(e){setError(e.message);}finally{setBusy(false);}
  };
  const updateAdmin=async(retry=false)=>{
    setBusy(true);setError("");
    try {
      if(retry) {const r=await aviJson("/support/admin/"+selected._id+"/retry",{method:"POST"});setError("Notification: "+r.notification);}
      else {const r=await aviJson("/support/admin/"+selected._id,{method:"PATCH",body:JSON.stringify({status,note,reply})});setSelected(r.ticket);setNote("");setReply("");}
    } catch(e){setError(e.message);}finally{setBusy(false);}
  };
  const download=async id=>{try {const blob=await (await aviFetch("/support/attachment/"+id)).blob();const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="screenshot";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){setError(e.message);}};
  return <AviDialog onClose={onClose} label="Help and Support" className="support-dialog">
    <header className="avi-dialog-head"><span className="avi-icon-tile"><AviIcon name="support" size={24}/></span>
      <div><small>ACEVIA SUPPORT</small><h2>{mode==="home"?"How can we help?":mode==="form"?"Report an issue":mode==="success"?"Report submitted":mode==="admin"?"Support management":"My support requests"}</h2></div>
      <button className="avi-icon-btn" title="Close support" aria-label="Close support" onClick={onClose}><AviIcon name="close"/></button>
    </header>
    <div className="support-body">
      {mode!=="home" && mode!=="success" && <button className="avi-text-btn" onClick={()=>changeMode("home")}>← Support home</button>}
      {error && <p className="avi-alert" role="status">{error}</p>}
      {mode==="home" && <>
        <p className="avi-muted">We're here to make your Acevia experience better.</p>
        <div className="support-contact"><AviIcon name="mail" size={22}/><div><strong>Contact Support</strong><span>{email}</span></div></div>
        <div className="support-actions">
          <a href={gmailComposeUrl(email)} target="_blank" rel="noopener noreferrer">Send an email <AviIcon name="arrow"/></a>
          <button onClick={()=>copy(email)}><AviIcon name="copy"/> {copied===email?"Copied":"Copy email"}</button>
        </div>
        <div className="support-grid">
          <button onClick={()=>{setCategory("Bug Report");changeMode("form");}}><AviIcon name="file"/><strong>Report an issue</strong><span>Tell us what went wrong</span></button>
          <button onClick={()=>{setCategory("Feature Request");changeMode("form");}}><AviIcon name="spark"/><strong>Suggest a feature</strong><span>Share an idea with us</span></button>
          <button onClick={onAsk}><AviIcon name="compass"/><strong>Ask Avi</strong><span>Get help exploring Acevia</span></button>
          {getToken() && <button onClick={loadReports}><AviIcon name="history"/><strong>My requests</strong><span>Track your reports</span></button>}
        </div>
        {admin && <button className="avi-text-btn" onClick={loadAdmin}>Manage support tickets</button>}
        <h3>Frequently asked questions</h3>
        <div className="support-faq">{faqs.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
      </>}
      {mode==="form" && <form className="support-form" onSubmit={submit}>
        <p className="avi-muted">Share the details below. You can review your contact information before submitting.</p>
        <label>Full name<input required maxLength={100} value={contact.name} onChange={e=>setContact({...contact,name:e.target.value})}/></label>
        <label>Email address<input required type="email" maxLength={254} value={contact.email} onChange={e=>setContact({...contact,email:e.target.value})}/></label>
        <label>Category<select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
        <label>Subject<input required maxLength={150} value={subject} onChange={e=>setSubject(e.target.value)}/></label>
        <label>Description<textarea required minLength={10} maxLength={6000} rows={4} value={description} onChange={e=>setDescription(e.target.value)}/></label>
        {prefill?.suggested && <label className="support-check"><input type="checkbox" checked={includeChat} onChange={e=>{
          setIncludeChat(e.target.checked);
          const checked=e.target.checked;
          setDescription(current=>checked?[current,prefill.suggested].filter(Boolean).join("\n").slice(0,6000):current.replace(prefill.suggested,"").trim());
        }}/> Include my last Avi message in this report</label>}
        <label>Screenshot (optional, up to 5 MB)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{
          const f=e.target.files?.[0];setError("");
          if(f && (!["image/png","image/jpeg","image/webp"].includes(f.type)||f.size>5*1024*1024)){setError("Choose a PNG, JPG or WebP under 5 MB.");e.target.value="";setFile(null);}else setFile(f || null);
        }}/></label>
        {file && <div className="support-preview">{preview && <img src={preview} alt="Screenshot preview"/>}<span>{file.name} · Ready to upload</span><button type="button" onClick={()=>{setFile(null);setPreview("");}}>Remove</button></div>}
        <label className="support-check"><input type="checkbox" checked={diagnostics} onChange={e=>setDiagnostics(e.target.checked)}/> Include diagnostic information</label>
        {diagnostics && <pre className="support-diagnostic">{JSON.stringify(diagnostic,null,2)}</pre>}
        <input className="avi-honeypot" tabIndex={-1} aria-hidden="true" autoComplete="off"/>
        <button className="avi-primary" disabled={busy}>{busy?"Submitting…":"Submit report"}</button>
      </form>}
      {mode==="success" && ticket && <div className="support-success"><span className="support-checkmark"><AviIcon name="check" size={30}/></span>
        <h3>Report submitted successfully.</h3><strong>{ticket.reference}</strong><p>{email}</p>
        <p className="avi-muted">{ticket.notification==="sent"?"Support notification sent.":"Your ticket is saved. Email notification is pending or failed."}</p>
        <div className="support-actions"><button onClick={()=>copy(ticket.reference)}>{copied===ticket.reference?"Copied":"Copy ticket ID"}</button>
          {getToken() && <button onClick={loadReports}>View my reports</button>}<button onClick={onClose}>Close</button></div></div>}
      {mode==="reports" && (busy?<p>Loading requests…</p>:reports.length?reports.map(t=><button className="support-ticket" key={t._id} onClick={()=>setSelected(t)}>
        <strong>{t.subject}</strong><span>{t.reference} · {t.status}</span><small>{t.category} · {new Date(t.createdAt).toLocaleDateString()}</small>
      </button>):<p className="avi-muted">No support requests yet.</p>)}
      {mode==="admin" && !selected && <>
        <div className="support-actions"><input placeholder="Search tickets" value={query} onChange={e=>setQuery(e.target.value)}/>
          <select value={filter} onChange={e=>setFilter(e.target.value)}><option value="">All statuses</option>{["Open","In Review","Resolved","Closed"].map(s=><option key={s}>{s}</option>)}</select>
          <select aria-label="Filter category" value={adminCategory} onChange={e=>setAdminCategory(e.target.value)}><option value="">All categories</option>{categories.map(c=><option key={c}>{c}</option>)}</select>
          <button onClick={loadAdmin}>Filter</button></div>
        <p className="avi-muted">{adminData?.counts?.map(c=>c._id+" "+c.count).join(" · ")}</p>
        {adminData?.tickets?.map(t=><button className="support-ticket" key={t._id} onClick={()=>{setSelected(t);setStatus(t.status);}}><strong>{t.subject}</strong><span>{t.reference} · {t.status}</span></button>)}
      </>}
      {selected && <div className="support-detail"><h3>{selected.subject}</h3><p>{selected.reference} · {selected.status} · {selected.category}</p>
        <p>{selected.description}</p>{selected.replies?.map((r,i)=><p key={i}><strong>Support</strong> {r.text}</p>)}
        {mode==="admin" && <>
          {selected.hasAttachment && <button onClick={()=>download(selected._id)}>Download attachment</button>}
          <label>Status<select value={status} onChange={e=>setStatus(e.target.value)}>{["Open","In Review","Resolved","Closed"].map(s=><option key={s}>{s}</option>)}</select></label>
          <label>Internal note<textarea value={note} onChange={e=>setNote(e.target.value)}/></label>
          <label>Reply by email<textarea value={reply} onChange={e=>setReply(e.target.value)}/></label>
          {selected.notes?.map((n,i)=><p key={i}>Note: {n.text}</p>)}
          <button disabled={busy} onClick={()=>updateAdmin()}>Save update</button> <button disabled={busy} onClick={()=>updateAdmin(true)}>Retry notification</button>
        </>}
        <button onClick={()=>setSelected(null)}>Back to list</button>
      </div>}
    </div>
  </AviDialog>;
}
