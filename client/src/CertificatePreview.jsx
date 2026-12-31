import { useState } from "react";
import { printDsaCertificate, DSA_QUESTION_COUNT } from "./dsaCertificate";
import CertificateCodeMark from "./CertificateCodeMark";
import "./CertificatePreview.css";

export default function CertificatePreview() {
  const [name,setName]=useState("Alex Morgan");
  const [language,setLanguage]=useState("java");
  return <section className="organizer-card certificate-preview">
    <p className="organizer-eyebrow">CERTIFICATE DESIGN</p>
    <h2>Completion certificate preview</h2>
    <p>Explore the certificate layout with sample details. This preview does not award a certificate or change learner progress.</p>
    <div className="certificate-preview-controls">
      <label>Sample learner name<input value={name} maxLength={80} onChange={e=>setName(e.target.value)} placeholder="Enter a sample name"/></label>
      <label>Language<select value={language} onChange={e=>setLanguage(e.target.value)}>
        {[["java","Java"],["cpp","C++"],["python","Python"],["javascript","JavaScript"],["csharp","C#"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}
      </select></label>
    </div>
    <div className="certificate-preview-paper">
      <div className="certificate-preview-frame">
        <span className="certificate-preview-brand">ACEVIA</span>
        <CertificateCodeMark/>
        <span className="certificate-preview-seal">✓</span>
        <small>Certificate of Completion</small>
        <h3>DSA Practice Sheet</h3>
        <p>This certificate is proudly presented to</p>
        <strong>{name.trim() || "Sample learner"}</strong>
        <p>In recognition of completing all {DSA_QUESTION_COUNT} questions in the {{java:"Java",cpp:"C++",python:"Python",javascript:"JavaScript",csharp:"C#"}[language]} DSA Practice Sheet and demonstrating proficiency in algorithmic problem-solving.</p>
        <b>COURSE COMPLETED SUCCESSFULLY</b>
        <em>SAMPLE PREVIEW</em>
      </div>
    </div>
    <button className="organizer-refresh" type="button" onClick={()=>printDsaCertificate({studentName:name.trim() || "Sample learner",language,questionCount:DSA_QUESTION_COUNT,preview:true})}>Print sample preview</button>
  </section>;
}
