import {useEffect,useState} from "react";

export function useMicrophone(enabled,deviceId="") {
  const [devices,setDevices]=useState([]);
  const [level,setLevel]=useState(0);
  const [status,setStatus]=useState("Permission required");
  useEffect(()=>{
    if(!enabled)return;
    let stopped=false,stream,ctx,frame;
    const start=async()=>{
      try{
        if(!navigator.mediaDevices?.getUserMedia)throw new Error("Microphone access requires a supported browser and HTTPS or localhost.");
        setStatus("Requesting permission");
        stream=await navigator.mediaDevices.getUserMedia({audio:{...(deviceId?{deviceId:{exact:deviceId}}:{}),echoCancellation:true,noiseSuppression:true}});
        if(stopped){stream.getTracks().forEach(t=>t.stop());return;}
        const list=await navigator.mediaDevices.enumerateDevices();if(stopped)return;
        setDevices(list.filter(d=>d.kind==="audioinput"));setStatus("Microphone detected");
        const Audio=window.AudioContext || window.webkitAudioContext;
        if(!Audio)return;
        ctx=new Audio();await ctx.resume();
        if(stopped){ctx.close();return;}
        const analyser=ctx.createAnalyser();analyser.fftSize=256;
        ctx.createMediaStreamSource(stream).connect(analyser);
        const data=new Uint8Array(analyser.fftSize);
        const sample=()=>{if(stopped)return;analyser.getByteTimeDomainData(data);
          const rms=Math.sqrt(data.reduce((sum,n)=>sum+((n-128)/128)**2,0)/data.length);
          setLevel(Math.min(1,rms*5));frame=requestAnimationFrame(sample);};
        sample();
      }catch(e){if(!stopped){setLevel(0);setStatus(e.name==="NotAllowedError"?"Microphone permission blocked. Allow access in browser settings.":e.message || "Microphone unavailable.");}}
    };
    start();
    return ()=>{stopped=true;cancelAnimationFrame(frame);stream?.getTracks().forEach(t=>t.stop());if(ctx && ctx.state!=="closed")ctx.close().catch(()=>{});setLevel(0);};
  },[enabled,deviceId]);
  return {devices,level,status};
}

