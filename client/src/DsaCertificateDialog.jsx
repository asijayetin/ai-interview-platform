import { useEffect, useRef } from "react";
import { Award, X, Download, LockKeyhole } from "lucide-react";
import { DSA_QUESTION_COUNT, printDsaCertificate } from "./dsaCertificate";
import CertificateCodeMark from "./CertificateCodeMark";
import "./DsaCertificateDialog.css";

const labels={java:"Java",cpp:"C++",python:"Python",javascript:"JavaScript",csharp:"C#"};
export default function DsaCertificateDialog({onClose,complete,studentName,language,doneCount,completedOn}) {
  const close=useRef(null);
  useEffect(()=>{
    const previous=document.activeElement;
    close.current?.focus();
    const key=e=>{if(e.key==="Escape")onClose();};
    document.addEventListener("keydown",key);
    return ()=>{document.removeEventListener("keydown",key);previous?.focus?.();};
  },[onClose]);
  return <div className="dsa-cert-overlay" onClick={onClose}>
    <section className="dsa-cert-dialog" role="dialog" aria-modal="true" aria-labelledby="dsa-cert-title" onClick={e=>e.stopPropagation()}>
      <header><div><p>ACEVIA · ACHIEVEMENTS</p><h2 id="dsa-cert-title">Completion certificate</h2></div>
        <button ref={close} type="button" className="dsa-cert-close" onClick={onClose} aria-label="Close certificate preview"><X size={20}/></button></header>
      <p className="dsa-cert-intro">{complete?"Your personalized certificate is ready to print or save as a PDF.":"Complete the DSA practice sheet to earn your personalized certificate. This preview shows the design."}</p>
      <div className="dsa-cert-paper">
        <div className="dsa-cert-frame">
          <span className="dsa-cert-brand">ACEVIA</span>
          <CertificateCodeMark/>
          <span className="dsa-cert-medal"><Award size={28}/></span>
          <small>Certificate of Completion</small>
          <h3>Data Structures & Algorithms</h3>
          <p>Presented to</p>
          <strong>{complete?(studentName||"Student"):"Your Name"}</strong>
          <p className="dsa-cert-description">In recognition of successful completion of the {labels[language]||language} DSA Practice Sheet, demonstrating proficiency in algorithmic problem-solving.</p>
          <b>ACEVIA LEARNING</b>
          {!complete && <em>SAMPLE PREVIEW</em>}
        </div>
      </div>
      <footer>{complete?<button type="button" className="dsa-cert-download" onClick={()=>printDsaCertificate({studentName,language,questionCount:DSA_QUESTION_COUNT,completedOn})}><Download size={17}/> Print / Save PDF</button>:
        <span><LockKeyhole size={16}/> {doneCount} of {DSA_QUESTION_COUNT} problems completed</span>}
        <button type="button" className="dsa-cert-dismiss" onClick={onClose}>Close</button></footer>
    </section>
  </div>;
}
