import {useEffect,useRef} from "react";
export default function ScrollProgress() {
  const line=useRef(null);
  useEffect(()=>{
    let frame=0;
    const update=()=>{frame=0;const el=document.scrollingElement || document.documentElement;
      const max=el.scrollHeight-el.clientHeight;
      if(line.current){line.current.style.transform="scaleX("+ (max>0?Math.min(1,Math.max(0,el.scrollTop/max)):0) +")";line.current.style.visibility=max>0?"visible":"hidden";}
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(update);};
    const observer=new ResizeObserver(schedule);observer.observe(document.documentElement);observer.observe(document.body);
    window.addEventListener("scroll",schedule,{passive:true});window.addEventListener("resize",schedule);update();
    return ()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener("scroll",schedule);window.removeEventListener("resize",schedule);};
  },[]);
  return <div className="av-scroll-progress" ref={line} aria-hidden="true"/>;
}
