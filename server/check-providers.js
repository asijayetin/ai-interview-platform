// Run from any directory with: node server/check-providers.js
require("dotenv").config({path:require("path").join(__dirname,".env"),quiet:true});
const env=process.env;
const smtp=async()=>{
  if(!env.SMTP_HOST||!env.SMTP_USER||!env.SMTP_PASS||!env.SMTP_FROM) {
    console.log("SMTP: missing host, user, app password or sender.");return;
  }
  const transport=require("nodemailer").createTransport({
    host:env.SMTP_HOST,port:Number(env.SMTP_PORT||587),secure:env.SMTP_SECURE==="true",
    auth:{user:env.SMTP_USER,pass:env.SMTP_HOST==="smtp.gmail.com"?env.SMTP_PASS.replace(/\s/g,""):env.SMTP_PASS},
    connectionTimeout:8000,greetingTimeout:8000,socketTimeout:8000
  });
  try{await transport.verify();console.log("SMTP: connection and authentication verified.");}
  catch(e){console.log("SMTP: verification failed.",e.code||"SMTP_ERROR",e.responseCode||"");}
  finally{transport.close();}
};
const azure=async()=>{
  const missing=["AZURE_FOUNDRY_ENDPOINT","AZURE_FOUNDRY_API_KEY","AZURE_FOUNDRY_DEPLOYMENT"].filter(k=>!env[k]?.trim());
  if(missing.length){console.log("Azure: missing",missing.join(", "));return;}
  let url;
  try{url=new URL(env.AZURE_FOUNDRY_ENDPOINT.trim());if(url.protocol!=="https:"||/\/api\/projects(?:\/|$)/i.test(url.pathname))throw Error();}
  catch{console.log("Azure: use the HTTPS Azure OpenAI endpoint.");return;}
  if(!process.argv.includes("--azure-live")){console.log("Azure: settings present. Use --azure-live to send a small billable test request.");return;}
  const base=url.origin;
  try{
    const response=await fetch(base+"/openai/v1/chat/completions",{method:"POST",signal:AbortSignal.timeout(20000),
      headers:{"Content-Type":"application/json","api-key":env.AZURE_FOUNDRY_API_KEY.trim()},
      body:JSON.stringify({model:env.AZURE_FOUNDRY_DEPLOYMENT.trim(),messages:[{role:"user",content:"Reply OK"}],max_tokens:16})});
    console.log("Azure: HTTP",response.status,response.ok?"request succeeded.":"request failed; check endpoint, key, deployment and quota.");
  }catch{console.log("Azure: network request failed.");}
};
Promise.all([smtp(),azure()]).catch(()=>{console.log("Provider check failed.");process.exitCode=1;});
