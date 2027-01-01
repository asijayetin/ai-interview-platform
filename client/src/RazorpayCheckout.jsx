import { useState } from "react";
import { getToken } from "./authStorage";
import { invalidateDsaWorkspace } from "./dsaWorkspaceData";

const api=(import.meta.env.VITE_API_URL||(import.meta.env.DEV?"http://localhost:5000":"")).replace(/\/+$/,"").replace(/\/api$/i,"");
const headers=()=>({"Content-Type":"application/json",Authorization:"Bearer "+getToken()});
let checkoutScript;
function loadCheckout(){
  if(window.Razorpay)return Promise.resolve();
  if(!checkoutScript)checkoutScript=new Promise((resolve,reject)=>{
    const script=document.createElement("script");
    script.src="https://checkout.razorpay.com/v1/checkout.js";
    script.onload=()=>window.Razorpay?resolve():reject(Error("Checkout could not load."));
    script.onerror=()=>{script.remove();reject(Error("Checkout could not load."));};
    document.head.appendChild(script);
  }).catch(e=>{checkoutScript=null;throw e;});
  return checkoutScript;
}
export default function RazorpayCheckout({onComplete,onStatus,children,className}){
  const [busy,setBusy]=useState(false);
  const pay=async()=>{
    if(busy)return;
    setBusy(true);onStatus?.("");
    let order;
    const cancel=()=>{if(order)fetch(api+"/api/checkout/cancel",{method:"POST",headers:headers(),body:JSON.stringify({orderId:order.orderId})}).catch(()=>{});};
    try{
      await loadCheckout();
      const response=await fetch(api+"/api/checkout/order",{method:"POST",headers:headers()});
      order=await response.json();
      if(!response.ok)throw Error(order.message||"Could not create order.");
      const widget=new window.Razorpay({
        key:order.keyId,amount:order.amount,currency:order.currency,order_id:order.orderId,
        name:"Acevia",description:"Study Plan Plus · test payment",prefill:order.prefill,
        handler:async result=>{
          try{
            const body=JSON.stringify({orderId:result.razorpay_order_id,paymentId:result.razorpay_payment_id,signature:result.razorpay_signature});
            let r;
            for(let attempt=0;attempt<4;attempt++){
              r=await fetch(api+"/api/checkout/verify",{method:"POST",headers:headers(),body});
              if(r.status!==409||attempt===3)break;
              await new Promise(resolve=>setTimeout(resolve,1500*(attempt+1)));
            }
            const data=await r.json();
            if(!r.ok)throw Error(data.message||"Verification failed.");
            invalidateDsaWorkspace();
            onStatus?.("Test payment verified.");onComplete?.();
            window.dispatchEvent(new Event("acevia-plan-updated"));
          }catch(e){onStatus?.(e.message+" Check billing history before retrying.");}
          finally{setBusy(false);}
        },
        modal:{ondismiss:()=>{cancel();setBusy(false);onStatus?.("Checkout cancelled.");}}
      });
      widget.on("payment.failed",()=>{setBusy(false);onStatus?.("Payment failed. Please try again.");});
      widget.open();
    }catch(e){setBusy(false);onStatus?.(e.message||"Checkout unavailable.");}
  };
  return <button type="button" className={className} disabled={busy} onClick={pay}>{busy?"Opening checkout…":children||"Pay ₹259 →"}</button>;
}
