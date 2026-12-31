import {useEffect,useRef} from "react";
const labels=["SYSTEM DESIGN","ALGORITHMS","DATA STRUCTURES","PROBLEM SOLVING","COMMUNICATION","ROLE MATCH","CAREER GROWTH","JAVA","PYTHON","DATABASES","REST API","MACHINE LEARNING","INTERVIEW READY","CLOUD COMPUTING","BACKEND ENGINEERING","DYNAMIC PROGRAMMING","TECHNICAL SKILLS"];
const paletteDefault={line:"45,212,191",glow:"153,246,228",accent:"34,211,238",highlight:"99,102,241"};
export default function AnimatedFlowBackground({panel=false,intensity="medium",lineCount=7,speed=1,palette=paletteDefault,keywords=true,mouseInteraction=true,opacity=1}){
 const canvas=useRef(null);
 useEffect(()=>{
  const el=canvas.current,ctx=el?.getContext("2d");if(!ctx||intensity==="off")return;
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  let w=0,h=0,frame=0,last=0,time=0,px=-9999,py=-9999,tx=-9999,ty=-9999,pull=0,target=0,highlight=-1,glow=0;
  const move=e=>{if(!mouseInteraction)return;const r=panel?el.getBoundingClientRect():{left:0,top:0};tx=e.clientX-r.left;ty=e.clientY-r.top;if(!pull){px=tx;py=ty;}target=1;};
  const leave=()=>{target=0;};
  const count=()=>Math.max(1,Math.min(w<700?5:9,lineCount));
  const yAt=(x,row)=>{
   const n=count(),base=(row+.42)/n;
   const u=x/Math.max(w,1)*4;
   const knot=i=>{
    const seed=Math.sin(row*12.71+i*7.13+1.8)*43758.5453;
    const variation=(seed-Math.floor(seed)-.5)*.21;
    const drift=Math.sin(time*.11+row*1.7+i*.8)*.018;
    return h*(base+variation+drift-(i/4-.5)*(.07+(row%3)*.025));
   };
   const i=Math.floor(u),t=u-i;
   const a=knot(i),b=knot(i+1);
   const m0=(b-knot(i-1))/2,m1=(knot(i+2)-a)/2;
   return (2*t**3-3*t**2+1)*a+(t**3-2*t**2+t)*m0+(-2*t**3+3*t**2)*b+(t**3-t**2)*m1;
  };
  const slopeAt=(x,row)=>(yAt(x+1,row)-yAt(x-1,row))/2;
  const draw=()=>{
   if(!w||!h)return;ctx.clearRect(0,0,w,h);
   const light=document.documentElement.dataset.theme==="light";
   let closest=-1,dist=32;
   if(pull>.01)for(let row=0;row<count();row++){const d=Math.abs(yAt(px,row)-py);if(d<dist){dist=d;closest=row;}}
   highlight=closest;glow+=((closest>=0?pull*(1-dist/32):0)-glow)*.18;
   for(let row=0;row<count();row++){
    const active=glow*(highlight<0?0:1-Math.abs(row-highlight)/Math.max(count(),1)*.65);
    const color=light?"24,107,100":palette.line;
    const gradient=ctx.createLinearGradient(0,0,w,0);
    gradient.addColorStop(0,"rgba("+color+",.09)");gradient.addColorStop(.48,"rgba("+color+","+(light?.24:.29)+")");gradient.addColorStop(1,"rgba("+color+",.11)");
    ctx.beginPath();const step=w/6;ctx.moveTo(-step,yAt(-step,row));
    for(let x=-step;x<w+step*.5;x+=step){const end=x+step;ctx.bezierCurveTo(x+step/3,yAt(x,row)+slopeAt(x,row)*step/3,end-step/3,yAt(end,row)-slopeAt(end,row)*step/3,end,yAt(end,row));}
    ctx.strokeStyle=gradient;ctx.lineWidth=1;ctx.stroke();
    if(active>.01){
     const g=ctx.createRadialGradient(px,yAt(px,row),0,px,yAt(px,row),Math.max(90,w*.17));
     g.addColorStop(0,"rgba("+color+","+(.85*active)+")");g.addColorStop(1,"rgba("+color+",0)");
     ctx.strokeStyle=g;ctx.lineWidth=1.8;ctx.stroke();
    }
    const progress=(row*.173+time*(.018+row*.0014))%1,x=-10+progress*(w+20),y=yAt(x,row);
    ctx.save();ctx.globalAlpha=Math.min(1,Math.min(progress,1-progress)*14)*(.62+active*.3);
    ctx.shadowColor="rgb("+palette.glow+")";ctx.shadowBlur=7;ctx.fillStyle="rgb("+color+")";ctx.beginPath();ctx.arc(x,y,1.8+active,0,Math.PI*2);ctx.fill();ctx.restore();
    if(keywords&&w>700&&row%2===0){
     const cycle=time/35+row*.31,part=cycle%1,label=labels[(Math.floor(cycle)+row*3)%labels.length];
     let lx=w*(.07+.7*part);const alpha=Math.sin(Math.PI*part)*(.42+active*.35);
     ctx.font="9px ui-monospace, Consolas, monospace";ctx.fillStyle="rgba("+(light?"42,87,80":"152,194,187")+","+alpha+")";
     for(const ch of label){const ly=yAt(lx,row);ctx.save();ctx.translate(lx,ly-5);ctx.rotate(Math.atan(slopeAt(lx,row)));ctx.fillText(ch,0,0);ctx.restore();lx+=6.2;}
    }
   }
  };
  const resize=()=>{const r=panel?el.getBoundingClientRect():null;w=r?.width||innerWidth;h=r?.height||innerHeight;const d=Math.min(devicePixelRatio||1,1.5);el.width=Math.round(w*d);el.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);draw();};
  const tick=t=>{const dt=last?Math.min(t-last,50):16;last=t;time+=dt/1000*speed;const ease=1-Math.exp(-dt/100);px+=(tx-px)*ease;py+=(ty-py)*ease;pull+=(target-pull)*ease;draw();frame=requestAnimationFrame(tick);};
  const update=()=>{cancelAnimationFrame(frame);last=0;if(!motion.matches&&!document.hidden)frame=requestAnimationFrame(tick);else{pull=0;draw();}};
  const observer=panel?new ResizeObserver(resize):null;observer?.observe(el);resize();update();
  window.addEventListener("resize",resize);window.addEventListener("pointermove",move,{passive:true});window.addEventListener("pointerdown",move,{passive:true});
  document.documentElement.addEventListener("pointerleave",leave);window.addEventListener("blur",leave);document.addEventListener("visibilitychange",update);motion.addEventListener("change",update);
  return()=>{cancelAnimationFrame(frame);observer?.disconnect();window.removeEventListener("resize",resize);window.removeEventListener("pointermove",move);window.removeEventListener("pointerdown",move);document.documentElement.removeEventListener("pointerleave",leave);window.removeEventListener("blur",leave);document.removeEventListener("visibilitychange",update);motion.removeEventListener("change",update);};
 },[panel,intensity,lineCount,speed,palette,keywords,mouseInteraction]);
 if(intensity==="off")return null;
 return <div className={panel?"ambient-field ambient-panel":"ambient-field"} data-intensity={intensity} style={{opacity}} aria-hidden="true"><canvas ref={canvas}/></div>;
}
