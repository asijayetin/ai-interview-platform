import {useEffect, useRef} from "react";
import {createPortal} from "react-dom";
export default function CodingDialog({title,onClose,actions,children}) {
  const dialog=useRef(null), close=useRef(onClose);
  useEffect(()=>{close.current=onClose;},[onClose]);
  useEffect(()=>{
    const previous=document.activeElement;
    const node=dialog.current;
    const focusable=()=>Array.from(node.querySelectorAll("button:not(:disabled), [href], input:not(:disabled), [tabindex='0']"));
    focusable()[0]?.focus();
    const key=e=>{
      if(e.key==="Escape"){e.preventDefault();e.stopPropagation();close.current();}
      if(e.key==="Tab"){
        const items=focusable(),first=items[0],last=items.at(-1);
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
      }
    };
    document.addEventListener("keydown",key,true);
    return()=>{document.removeEventListener("keydown",key,true);previous?.focus?.();};
  },[]);
  return createPortal(<div className="cw-dialog-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}>
    <section className="cw-dialog" role="dialog" aria-modal="true" aria-labelledby="cw-dialog-title" ref={dialog}>
      <h2 id="cw-dialog-title">{title}</h2>{children}<div className="cw-dialog-actions">{actions}</div>
    </section>
  </div>,document.body);
}
