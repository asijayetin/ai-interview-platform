export default function InterviewHub({onNavigate}) {
  const options = [
    ["coding-interview","Coding interview","Solve a programming problem in your supported language.","Start coding round","02"],
    ["resume-review","Resume-based interview","Analyse your resume and prepare for a role using its context.","Analyse resume","03"],
    ["interview-report","Interview reports","Review saved scores and answer-by-answer feedback.","View reports","04"]
  ];
  return <main className="av-hub">
    <p className="av-label">PREPARE / INTERVIEWS</p>
    <h1>Mock interviews</h1><p>Choose a practice format and build a round around your target role.</p>
    <section className="av-next av-hub-feature"><div><p className="av-label">LIVE PRACTICE</p>
      <h2>Role-specific mock interview</h2><p>Configure your role, difficulty and interview mode, then practise with your AI interviewer.</p></div>
      <button className="av-button av-button-primary" onClick={()=>onNavigate("interview-setup")}>Configure interview ↗</button>
    </section>
    <section><p className="av-label">MORE OPTIONS</p>
      {options.map(([id,title,description,action,n])=><article className="av-hub-row" key={id}>
        <small>{n}</small><div><h2>{title}</h2><p>{description}</p></div>
        <button className="av-button" onClick={()=>onNavigate(id)}>{action} →</button>
      </article>)}
    </section>
  </main>;
}
