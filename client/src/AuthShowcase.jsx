import BrandMark from "./BrandMark";
import AnimatedFlowBackground from "./AnimatedFlowBackground";

export function AuthBrand() {
  return <div className="auth-brand-lockup"><span className="auth-brand-mark"><BrandMark/></span><span>Acevia</span></div>;
}

export default function AuthShowcase({signup = false}) {
  return <aside className={"auth-showcase " + (signup ? "auth-showcase-light" : "")}>
    <AnimatedFlowBackground panel/>
    <div className="auth-showcase-copy"><p className="auth-kicker">{signup ? "YOUR PRACTICE WORKSPACE" : "INTERVIEW PREPARATION"}</p>
      <h2>{signup ? "YOUR NEXT INTERVIEW BEGINS HERE." : "BUILD CONFIDENCE BEFORE THE REAL INTERVIEW."}</h2>
      <p>Practise technical, behavioural and coding interviews with AI-guided feedback tailored to your role.</p>
    </div>
    {!signup && <div className="auth-examples">
      <article><small>ILLUSTRATIVE EXAMPLE</small><h3>Interview readiness <b>78 / 100</b></h3>
        {[["Structure",78],["Technical accuracy",70],["Communication",84],["Delivery",75]].map(([label,n])=><div className="auth-example-meter" key={label}><span>{label}</span><i><b style={{width:n+"%"}}/></i></div>)}
      </article>
      <article><small>EXAMPLE CONVERSATION</small><p><b>Interviewer</b> Tell me about a project you led.</p><p><b>Candidate</b> I coordinated a small team to deliver a prototype.</p><p><b>Follow-up</b> How did you measure its impact?</p></article>
    </div>}
  </aside>;
}
