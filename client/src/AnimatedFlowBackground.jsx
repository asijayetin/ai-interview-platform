import {useEffect,useId,useRef,useState} from "react";

const words=["JAVA","CLOUD COMPUTING","PROBLEM SOLVING","DATA STRUCTURES","SYSTEM DESIGN","ALGORITHMS","PYTHON","MACHINE LEARNING","DATABASES","COMMUNICATION","ROLE MATCH","INTERVIEW READY","DYNAMIC PROGRAMMING"];
// Horizontal contours narrow toward the middle and open out toward both edges.
const contours=[
 [-.10,-.03,.13,.22,.19,.08],[-.015,.055,.22,.30,.27,.15],
 [.075,.14,.30,.37,.34,.23],[.17,.23,.37,.425,.40,.32],
 [.27,.30,.43,.465,.45,.41],[.37,.39,.475,.49,.49,.49],
 [.48,.48,.50,.505,.51,.51],[.59,.57,.53,.52,.54,.59],
 [.70,.65,.57,.545,.59,.68],[.81,.74,.62,.58,.66,.78],
 [.93,.84,.69,.64,.74,.89],[1.05,.96,.78,.71,.83,1.01],
 [1.17,1.08,.88,.80,.94,1.14]
];
const xs=[-.08,.19,.37,.51,.73,1.08];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export default function AnimatedFlowBackground({panel=false,opacity=1}){
 const ref=useRef(null), paths=useRef([]), dots=useRef([]), id=useId().replace(/:/g,"");
 const [size,setSize]=useState([1440,900]);
 useEffect(()=>{
  const node=ref.current;if(!node)return;
  const measure=()=>{const r=node.getBoundingClientRect();const w=Math.max(1,r.width),h=Math.max(1,r.height);setSize(old=>old[0]===w&&old[1]===h?old:[w,h]);};
  const ro=new ResizeObserver(measure);ro.observe(node);measure();return()=>ro.disconnect();
 },[]);
 useEffect(()=>{
  const node=ref.current;if(!node)return;
  const media=matchMedia("(prefers-reduced-motion: reduce)");
  let frame=0,last=0,elapsed=0,energy=0,goal=0,mouseX=-1,mouseY=-1;
  const [w,h]=size;
  const updatePointer=e=>{
   const r=node.getBoundingClientRect();mouseX=e.clientX-r.left;mouseY=e.clientY-r.top;
   if(mouseX<0||mouseX>w||mouseY<0||mouseY>h){goal=0;return;}
   let distance=Infinity;
   contours.forEach(row=>{let i=0;while(i<xs.length-2&&mouseX/w>xs[i+1])i++;
    const t=clamp((mouseX/w-xs[i])/(xs[i+1]-xs[i]),0,1);
    distance=Math.min(distance,Math.abs((row[i]*(1-t)+row[i+1]*t)*h-mouseY));});
   goal=distance<35?1:0;
  };
  const leave=()=>{goal=0;mouseX=-1;mouseY=-1;};
  const render=()=>{
   node.style.setProperty("--flow-active",String(energy));
   contours.forEach((row,j)=>{
    const points=row.map((y,i)=>{
     const x=xs[i]*w;
     const drift=Math.sin(elapsed*.38+j*.65+i*.8)*Math.min(9,h*.012);
     const pull=mouseX<0?0:Math.exp(-Math.pow((x-mouseX)/Math.max(100,w*.16),2))*Math.exp(-Math.pow((y*h-mouseY)/65,2))*(mouseY-y*h)*.28*energy;
     return [x,y*h+drift+pull];
    });
    const tangents=points.map((p,i)=>{
     const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
     return (b[1]-a[1])/(b[0]-a[0]);
    });
    const segments=[];let d="M "+points[0].join(" ");
    for(let i=0;i<points.length-1;i++){
     const a=points[i],b=points[i+1],dx=(b[0]-a[0])/3;
     const c=[a[0]+dx,a[1]+dx*tangents[i]],e=[b[0]-dx,b[1]-dx*tangents[i+1]];
     segments.push([a,c,e,b]);d+=" C "+[...c,...e,...b].join(" ");
    }
    paths.current[j]?.setAttribute("d",d);
    const progress=(elapsed*(.014+(j%4)*.002)+j*.137)%1;
    const pos=progress*segments.length,si=Math.min(segments.length-1,Math.floor(pos)),t=pos-si,u=1-t;
    const [a,b,c,d2]=segments[si];
    const x=u**3*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t**3*d2[0];
    const y=u**3*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t**3*d2[1];
    const dot=dots.current[j];if(dot){dot.setAttribute("cx",x);dot.setAttribute("cy",y);dot.setAttribute("opacity",String(Math.min(1,progress*12,(1-progress)*12)*(.65+energy*.3)));}
   });
  };
  const tick=t=>{const dt=last?Math.min(50,t-last):16;last=t;elapsed+=dt/1000;
   energy+=(goal-energy)*(1-Math.exp(-dt/420));render();frame=requestAnimationFrame(tick);};
  const sync=()=>{cancelAnimationFrame(frame);last=0;if(!media.matches&&!document.hidden)frame=requestAnimationFrame(tick);else{energy=0;render();}};
  window.addEventListener("pointermove",updatePointer,{passive:true});document.documentElement.addEventListener("pointerleave",leave);
  window.addEventListener("blur",leave);document.addEventListener("visibilitychange",sync);media.addEventListener("change",sync);sync();
  return()=>{cancelAnimationFrame(frame);window.removeEventListener("pointermove",updatePointer);document.documentElement.removeEventListener("pointerleave",leave);window.removeEventListener("blur",leave);document.removeEventListener("visibilitychange",sync);media.removeEventListener("change",sync);};
 },[size]);
 const [w,h]=size;
 const initial=contours.map(row=>"M "+xs.map((x,i)=>[x*w,row[i]*h].join(" ")).join(" L "));
 return <div ref={ref} className={panel?"ambient-field ambient-panel":"ambient-field"} style={{opacity}} aria-hidden="true">
  <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
   <defs>
    <linearGradient id={id+"-stroke"}><stop offset="0" stopColor="var(--flow-line)" stopOpacity=".18"/><stop offset=".17" stopColor="var(--flow-line)" stopOpacity=".85"/><stop offset=".52" stopColor="var(--flow-line)" stopOpacity="1"/><stop offset=".85" stopColor="var(--flow-line)" stopOpacity=".7"/><stop offset="1" stopColor="var(--flow-line)" stopOpacity=".12"/></linearGradient>
    <filter id={id+"-glow"} x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2"/></filter>
   </defs>
   {initial.map((d,j)=><path key={j} id={id+"-path-"+j} ref={el=>{paths.current[j]=el;}} d={d} className="flow-path" stroke={`url(#${id}-stroke)`}/>)}
   {w>700&&initial.map((_,j)=>j%2===0&&<text key={j} className="flow-label"><textPath href={`#${id}-path-${j}`} startOffset={`${12+(j*19)%70}%`}>{words[j%words.length]}</textPath></text>)}
   {initial.map((_,j)=><circle key={j} ref={el=>{dots.current[j]=el;}} className="flow-particle" r="2.2" cx="0" cy="0"/>)}
  </svg>
 </div>;
}
