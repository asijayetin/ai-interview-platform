import { useEffect, useId, useRef } from "react";
import { startDashboardMotion } from "./dashboardMotion";

// Each path has its own cubic control points in viewport coordinates.
// The open spaces between the paths keep the dashboard heading readable.
const curves = [
  [[-.08,.08],[.16,.04],[.21,.29],[.45,.32],[.56,.34],[.61,.29],[.72,.22]],
  [[1.08,.04],[.87,.03],[.80,.25],[.60,.30],[.49,.33],[.44,.26],[.38,.20]],
  [[1.06,.37],[.91,.33],[.86,.43],[.76,.55],[.69,.64],[.64,.66],[.55,.67]],
  [[-.07,.91],[.10,.90],[.18,.68],[.35,.59],[.43,.54],[.51,.54],[.59,.55]],
  [[1.07,.98],[.89,.98],[.83,.78],[.66,.72],[.58,.69],[.50,.71],[.43,.77]],
  [[.29,-.08],[.32,.08],[.39,.14],[.51,.17],[.62,.20],[.72,.15],[.81,.10]],
  [[.79,-.09],[.75,.05],[.68,.12],[.59,.15],[.49,.19],[.44,.18],[.39,.16]],
  [[-.06,.39],[.09,.34],[.18,.40],[.29,.49],[.36,.55],[.42,.59],[.48,.61]],
  [[-.04,1.08],[.15,1.04],[.25,.91],[.37,.81],[.45,.75],[.51,.73],[.56,.73]],
  [[1.08,.64],[.94,.59],[.85,.62],[.77,.69],[.70,.75],[.65,.82],[.62,.90]],
];
const labels = [
  [[.20,"JAVA"],[.69,"SYSTEM DESIGN"]], [[.18,"CLOUD COMPUTING"],[.69,"ALGORITHMS"]],
  [[.18,"NETWORKING"],[.65,"REST API"]], [[.23,"DATA STRUCTURES"],[.73,"PYTHON"]],
  [[.19,"MACHINE LEARNING"],[.70,"SQL"]], [[.36,"JAVASCRIPT"]],
  [[.32,"DEVOPS"]], [[.27,"PROBLEM SOLVING"],[.70,"REACT"]],
  [[.28,"INTERVIEW READINESS"]], [[.26,"DATABASES"],[.70,"COMMUNICATION"]],
];
const samples = 48;
const workspaceIndices = [0,1,2,3,4,5,7,8];
function sampleCurve(points, width, height) {
  return Array.from({ length: samples + 1 }, (_, i) => {
    const pos = i / samples * ((points.length - 1) / 3);
    const segment = Math.min((points.length - 1) / 3 - 1, Math.floor(pos));
    const t = pos - segment, u = 1 - t, p = points.slice(segment * 3, segment * 3 + 4);
    return [0, 1].map(axis => (u**3*p[0][axis]+3*u*u*t*p[1][axis]+3*u*t*t*p[2][axis]+t**3*p[3][axis]) * (axis ? height : width));
  });
}
function spline(points) {
  let d = `M ${points[0].join(" ")}`;
  for (let i=0; i<points.length-1; i++) {
    const a=points[i], b=points[i+1], prev=points[Math.max(0,i-1)], next=points[Math.min(points.length-1,i+2)];
    d += ` C ${a[0]+(b[0]-prev[0])/6} ${a[1]+(b[1]-prev[1])/6} ${b[0]-(next[0]-a[0])/6} ${b[1]-(next[1]-a[1])/6} ${b.join(" ")}`;
  }
  return d;
}
export default function DashboardFlow({workspace=false}) {
  const visible = workspace ? workspaceIndices : curves.map((_,i)=>i);
  const sceneLabels=visible.map(i=>labels[i]);
  const root=useRef(null), paths=useRef([]), labelPaths=useRef([]), dots=useRef([]), texts=useRef([]), highlights=useRef([]);
  const id=useId().replace(/[^a-zA-Z0-9_-]/g, "");
  useEffect(() => {
    if (!workspace) return;
    return startDashboardMotion({
      element: root.current, curves: workspaceIndices.map(i => curves[i]),
      sampleCurve, spline, paths, labelPaths, dots, texts, highlights
    });
  }, [workspace]);
  useEffect(() => {
    if (workspace) return;
    const el=root.current, media=matchMedia("(prefers-reduced-motion: reduce)");
    let base=[], offsets=[], width=0, height=0, frame=0, last=0, time=0;
    let mouse=null, hit=null, touching=false;
    const resize=() => {
      width=el.clientWidth; height=el.clientHeight;
      const indices=workspace?workspaceIndices:curves.map((_,i)=>i);
      base=indices.map(i=>sampleCurve(curves[i],width,height));
      offsets=base.map(c=>c.map(()=>[0,0]));
      draw(16);
    };
    const nearest=(x,y) => {
      let best={distance:Infinity, line:-1, index:0};
      base.forEach((c,line)=>c.forEach(([cx,cy],index)=>{
        const distance=Math.hypot(cx+offsets[line][index][0]-x,cy+offsets[line][index][1]-y);
        if(distance<best.distance) best={distance,line,index};
      }));
      return best;
    };
    const move=e=>{
      if(e.pointerType==="touch") return;
      mouse=[e.clientX,e.clientY];
      const near=nearest(...mouse);
      if(near.distance<12 && !touching) hit={x:mouse[0],y:mouse[1],time};
      touching=near.distance<12;
    };
    const leave=()=>{mouse=null;touching=false;};
    function draw(dt) {
      const ease=1-Math.exp(-dt/170);
      base.forEach((c,line)=>{
        let proximity=0, ripple=0;
        const points=c.map(([x,y],i)=>{
          const off=offsets[line][i];
          const dx=mouse?mouse[0]-x:0, dy=mouse?mouse[1]-y:0;
          const influence=mouse?Math.exp(-(dx*dx+dy*dy)/(85*85)):0;
          proximity=Math.max(proximity,influence);
          const length=Math.hypot(dx,dy)||1, pull=Math.min(length*.28,24)*influence;
          off[0]+=((dx/length*pull)-off[0])*ease;
          off[1]+=((dy/length*pull)-off[1])*ease;
          const drift=workspace?Math.sin(time*.35+line*.8+i/samples*3)*2:0;
          return [x+off[0],y+off[1]+drift];
        });
        const path=paths.current[line];
        if(!path) return;
        path.setAttribute("d",spline(points));
        labelPaths.current[line]?.setAttribute("d",spline(c[0][0] <= c[c.length-1][0] ? points : [...points].reverse()));
        const highlight=highlights.current[line];
        if(highlight) {
          highlight.setAttribute("d",path.getAttribute("d"));
          let strength=0, position=0;
          if(hit) {
            const age=time-hit.time;
            points.forEach(([x,y],i)=>{
              const distance=Math.hypot(x-hit.x,y-hit.y);
              const value=Math.exp(-Math.pow((distance-age*180)/38,2))*Math.exp(-age*1.8);
              if(value>strength){strength=value;position=i/samples*100;}
            });
          }
          ripple=strength;
          highlight.style.opacity=String(strength*.65);
          highlight.setAttribute("stroke-dashoffset",String(3-position));
        }
        path.style.opacity=String(.46+(line%3)*.09+proximity*.35+ripple*.25);
        texts.current[line]?.forEach(t=>{if(t)t.style.opacity=String(.35+proximity*.4);});
        const dot=dots.current[line];
        if(dot) {
          const raw=time*(.018+(line%4)*.004)+line*.137;
          const progress=(raw%1+1)%1, p=(line%2?1-progress:progress)*samples;
          const i=Math.min(samples-1,Math.floor(p)), f=p-i;
          dot.setAttribute("cx",points[i][0]*(1-f)+points[i+1][0]*f);
          dot.setAttribute("cy",points[i][1]*(1-f)+points[i+1][1]*f);
          dot.setAttribute("opacity",Math.min(1,progress*12,(1-progress)*12)*.75);
        }
      });
    }
    const tick=t=>{
      const dt=last?Math.min(100,t-last):16;
      if(!workspace || dt>=32 || !last){last=t; time+=dt/1000; draw(dt);}
      frame=requestAnimationFrame(tick);
    };
    const sync=()=>{
      cancelAnimationFrame(frame); last=0;
      if(!document.hidden&&!media.matches) frame=requestAnimationFrame(tick);
      else {mouse=null;hit=null; offsets.forEach(c=>c.forEach(o=>{o[0]=0;o[1]=0;})); draw(16);}
    };
    const observer=new ResizeObserver(resize); observer.observe(el); resize();
    window.addEventListener("pointermove",move,{passive:true});
    document.documentElement.addEventListener("pointerleave",leave);
    window.addEventListener("blur",leave);
    document.addEventListener("visibilitychange",sync); media.addEventListener("change",sync); sync();
    return()=>{
      cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener("pointermove",move);
      document.documentElement.removeEventListener("pointerleave",leave);window.removeEventListener("blur",leave);
      document.removeEventListener("visibilitychange",sync);media.removeEventListener("change",sync);
    };
  },[workspace]);
  return <div ref={root} className={"ambient-field dashboard-flow"+(workspace?" dashboard-workspace-flow":"")} aria-hidden="true">
    <svg width="100%" height="100%">
      <defs><linearGradient id={id+"-line"}><stop offset="0" stopColor="var(--flow-line)" stopOpacity=".12"/><stop offset=".25" stopColor="var(--flow-line)"/><stop offset=".72" stopColor="var(--flow-line)"/><stop offset="1" stopColor="var(--flow-line)" stopOpacity=".08"/></linearGradient></defs>
      {visible.map((_,i)=><g key={i}>
        <path ref={e=>{paths.current[i]=e;}} className="flow-path" stroke={`url(#${id}-line)`}/>
        <path ref={e=>{highlights.current[i]=e;}} className="flow-highlight" pathLength="100" strokeDasharray="6 94"/>
        <path ref={e=>{labelPaths.current[i]=e;}} id={id+"-label"+i} fill="none" stroke="none"/>
        {sceneLabels[i].map(([position,word],j)=><text key={word} ref={e=>{texts.current[i]??=[];texts.current[i][j]=e;}} className="flow-label"><textPath href={"#"+id+"-label"+i} startOffset={position*100+"%"}>{word}</textPath></text>)}
        {(workspace || i%3!==2)&&<circle ref={e=>{dots.current[i]=e;}} className="flow-particle" r="2"/>}
      </g>)}
    </svg>
  </div>;
}
