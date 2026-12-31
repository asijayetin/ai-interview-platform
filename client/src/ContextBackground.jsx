import {useEffect,useRef} from "react";

const scenes={
  code:["source","nodes","complexity"], structures:["tree","list","stack"],
  terminal:["terminal","source","pipeline"], submissions:["files","checks","pipeline"],
  codeAnalytics:["bars","source","radar"], assessment:["checklist","rings","pipeline"],
  math:["graph","formula","geometry"], flashcards:["cards","nodes","book"],
  voice:["wave","dialogue","mic"], dialogue:["dialogue","wave","words"],
  resume:["files","scan","checks"], matching:["files","network","checks"],
  timeline:["timeline","calendar","checks"], report:["files","graph","scan"],
  radar:["radar","network","graph"], growth:["growth","rings","timeline"],
  network:["network","briefcase","pipeline"], identity:["identity","rings","nodes"],
  learning:["book","nodes","cards"]
};
// Related routes share drawing primitives, while their compositions differ.
const routeScenes={
  coding:["source","network","complexity"], practice:["terminal","tree","complexity"],
  "dsa-sheet":["tree","list","stack"], assessments:["rings","checklist","pipeline"],
  aptitude:["formula","sequence","geometry"], flashcards:["cards","book","cards"],
  "coding-interview":["source","checklist","pipeline"],
  "interview-hub":["wave","mic","dialogue"], interview:["mic","wave","dialogue"],
  "voice-interview":["wave","dialogue","mic"], "text-interview":["dialogue","words","book"],
  "hr-prep":["words","dialogue","wave"], communication:["dialogue","wave","words"],
  "resume-review":["scan","files","checks"], "resume-builder":["files","book","scan"],
  "jd-matcher":["files","network","checks"], "interview-history":["timeline","calendar","checks"],
  "interview-report":["scan","graph","files"], analytics:["graph","radar","bars"],
  "skill-analysis":["radar","network","graph"], "coding-analytics":["bars","source","radar"],
  "weekly-progress":["calendar","growth","timeline"], achievements:["rings","checks","growth"],
  leaderboard:["bars","growth","rings"], "career-goals":["growth","timeline","checklist"],
  jobs:["network","careerWords","briefcase"], "saved-jobs":["files","briefcase","network"],
  "company-prep":["network","careerWords","book"], applications:["timeline","files","calendar"],
  "daily-practice":["book","cards","checklist"], "learning-roadmap":["pipeline","book","nodes"],
  "interview-library":["cards","book","dialogue"], "question-library":["book","checklist","cards"],
  profile:["identity"], settings:["rings"],
  "edit-profile":["identity"], privacy:["files"], notifications:["timeline"], upgrade:["briefcase"],
  "career-profile":["identity","files","rings"],
  "study-plan":["book","calendar","cards"], tutor:["book","network","dialogue"]
};
const labels={source:["const sum = (a, b) => a + b","for (const item of items) {","return result;"],terminal:["$ run main","> compiling source","process exited"],complexity:["O(n log n)","O(n)","O(1)"],formula:["a² + b² = c²","P(A ∪ B)","r = Δy / Δx"],sequence:["2, 4, 8, 16, …","3, 6, 9, 12, …","n(n + 1) / 2"],careerWords:["Career paths","Skills match","Professional network"],words:["Leadership","Teamwork","STAR Method","Problem Solving","Confidence"]};
function Scene({kind}){
  const line=(d,cls="")=><path d={d} className={cls}/>;
  const node=(x,y,r=5)=><circle cx={x} cy={y} r={r} className="scene-node"/>;
  const box=(x,y,w,h)=><rect x={x} y={y} width={w} height={h} rx="9"/>;
  if(labels[kind])return <g className="scene-type">{labels[kind].map((s,i)=><text key={s} x="0" y={20+i*24} className={kind==="source"&&i===1?"scene-syntax":undefined}>{s}</text>)}{kind==="terminal"&&<path className="scene-blink" d="M0 87h12"/>}</g>;
  if(kind==="tree")return <>{line("M90 18L45 60 20 105 M45 60l25 45 M90 18l45 42  -20 45 M135 60l30 45")}{[[90,18],[45,60],[135,60],[20,105],[70,105],[115,105],[165,105]].map(([x,y])=>node(x,y,8))}</>;
  if(kind==="list")return <>{[8,65,122].map(x=><g key={x}>{box(x,47,38,27)}{node(x+10,60,3)}{line(`M${x+19} 60h9`)}</g>)}{line("M46 60h19l-5-4m5 4l-5 4 M103 60h19l-5-4m5 4l-5 4 M160 60h18")}</>;
  if(kind==="timeline")return <>{line("M12 68H178","scene-travel")}{[24,70,116,162].map((x,i)=><g key={x}>{node(x,68,5)}{line(`M${x} 63v-12h12v-19h-15v19`)}{i%2===0&&line(`M${x-1} 38h6 M${x-1} 43h6`)}</g>)}</>;
  if(kind==="pipeline")return <>{line("M10 60H180","scene-travel")}{[15,65,115,165].map(x=><g key={x}>{node(x,60,8)}</g>)}</>;
  if(kind==="stack"||kind==="bars")return <>{[0,1,2,3].map((n)=><rect key={n} x={kind==="bars"?15+n*38:30} y={kind==="bars"?110-(n+1)*22:95-n*24} width={kind==="bars"?22:115} height={kind==="bars"?(n+1)*22:17} rx="3"/>)}</>;
  if(kind==="radar"||kind==="rings"||kind==="identity"||kind==="nodes")return <>{[20,38,56].map(r=><circle key={r} cx="90" cy="65" r={r}/>)}<g className="scene-rotate">{line("M90 65L133 29 M90 65L41 40 M90 65l20 49")}{node(133,29)}{node(41,40)}{node(110,114)}</g>{node(90,65)}</>;
  if(kind==="network")return <>{line("M20 30L82 60 155 20 M82 60l65 48 M82 60L30 105 M30 105l117 3")}{[[20,30],[82,60],[155,20],[147,108],[30,105]].map(([x,y])=>node(x,y,7))}</>;
  if(kind==="wave")return <g className="scene-wave">{[0,1,2,3].map(i=><path key={i} d={`M0 ${40+i*15} Q22 ${5+i*15} 45 ${40+i*15} T90 ${40+i*15} T135 ${40+i*15} T180 ${40+i*15}`}/>)}</g>;
  if(kind==="graph"||kind==="growth")return <>{line("M15 10v105h165")}{line(kind==="growth"?"M20 102 Q48 92 60 71 T100 64 T140 38 T175 16":"M20 88L50 68 80 82 115 35 145 53 175 18","scene-travel")}{[[60,71],[115,35],[175,18]].map(([x,y])=>node(x,y))}</>;
  if(kind==="geometry")return <>{line("M20 110L90 12 160 110Z M90 12v98 M77 110v-13h13")}</>;
  if(kind==="cards"||kind==="dialogue")return <><g transform="translate(12 12) rotate(-7 70 45)">{box(10,10,115,65)}</g><g className={kind==="cards"?"context-card-face":undefined}>{box(47,43,120,65)}{line("M62 61h84 M62 76h58 M62 91h70")}</g>{kind==="dialogue"&&line("M60 108l-9 13 28-13")}</>;
  if(kind==="mic")return <>{box(70,8,40,70)}{line("M55 53v8a35 35 0 0 0 70 0v-8 M90 96v19 M65 115h50")}</>;
  if(kind==="book")return <>{line("M90 28Q50 5 12 25v74q40-18 78 6 38-24 78-6V25q-38-20-78 3v77 M25 42q24-9 49 4 M106 46q25-13 49-4")}</>;
  if(kind==="calendar")return <>{box(25,20,130,92)}{line("M25 43h130 M55 10v22 M125 10v22 M48 63h20 M82 63h20 M116 63h20 M48 84h20")}</>;
  if(kind==="briefcase")return <>{box(18,38,144,70)}{line("M60 38V20h60v18 M18 62q72 26 144 0 M82 65h16v15H82z")}</>;
  if(kind==="checklist"||kind==="checks")return <>{box(24,8,132,110)}{[32,59,86].map(y=><g key={y}>{line(`M38 ${y}l5 5 10-12 M65 ${y}h72`)}</g>)}</>;
  // Documents, with an animated scanning line where appropriate.
  return <><g transform="translate(-9 -3)">{box(32,12,110,101)}</g>{box(43,20,110,101)}{line("M58 39h76 M58 53h62 M58 68h76 M58 83h50 M58 99h66")}{kind==="scan"&&<path className="scene-scan" d="M43 25h110"/>}</>;
}

export default function ContextBackground({variant,page}){
  const ref=useRef(null);
  useEffect(()=>{
    const el=ref.current,media=matchMedia("(prefers-reduced-motion: reduce)");
    let x=0,y=0,tx=0,ty=0,frame=0,last=0;
    const schedule=()=>{if(!frame&&!media.matches&&!document.hidden)frame=requestAnimationFrame(tick);};
    const move=e=>{if(e.pointerType==="touch")return;tx=(e.clientX/innerWidth-.5)*16;ty=(e.clientY/innerHeight-.5)*12;schedule();};
    const leave=()=>{tx=0;ty=0;schedule();};
    const tick=t=>{frame=0;const dt=last?Math.min(50,t-last):16;last=t;const k=1-Math.exp(-dt/260);x+=(tx-x)*k;y+=(ty-y)*k;el.style.setProperty("--scene-x",x+"px");el.style.setProperty("--scene-y",y+"px");if(Math.abs(tx-x)+Math.abs(ty-y)>.05)schedule();else last=0;};
    const sync=()=>{cancelAnimationFrame(frame);frame=0;last=0;if(media.matches||document.hidden){x=y=tx=ty=0;el.style.setProperty("--scene-x","0px");el.style.setProperty("--scene-y","0px");}};
    window.addEventListener("pointermove",move,{passive:true});document.documentElement.addEventListener("pointerleave",leave);
    window.addEventListener("blur",leave);document.addEventListener("visibilitychange",sync);media.addEventListener("change",sync);sync();
    return()=>{cancelAnimationFrame(frame);window.removeEventListener("pointermove",move);document.documentElement.removeEventListener("pointerleave",leave);window.removeEventListener("blur",leave);document.removeEventListener("visibilitychange",sync);media.removeEventListener("change",sync);};
  },[]);
  const kinds=routeScenes[page]||scenes[variant]||[];
  return <div ref={ref} className={"ambient-field context-field context-"+variant} aria-hidden="true">
    {kinds.map((kind,i)=><svg key={kind+"-"+i} className={"context-scene scene-position-"+i} viewBox="0 0 190 135" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><Scene kind={kind}/></svg>)}
  </div>;
}
