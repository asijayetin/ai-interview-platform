// Shared budget for hosted executions, including optional background validation.
// Catalog requests are cached separately and do not execute code.
function createCompilerBudget({perMinute=40,concurrency=2,maxQueue=20,now=Date.now}={}){
  const starts=[],queue=[];
  let active=0,blockedUntil=0;
  const unavailable=()=>{
    const error=new Error("Compiler capacity is busy. Please try again shortly.");
    error.statusCode=429;
    error.retryAfter=Math.max(1,Math.ceil((Math.max(blockedUntil,(starts[0]||0)+60000)-now())/1000));
    return error;
  };
  function drain(){
    const time=now();
    while(starts.length&&starts[0]<=time-60000)starts.shift();
    if(time<blockedUntil||starts.length>=perMinute){
      while(queue.length)queue.shift().reject(unavailable());
      return;
    }
    while(queue.length&&active<concurrency){
      if(time<blockedUntil||starts.length>=perMinute){
        while(queue.length)queue.shift().reject(unavailable());
        return;
      }
      const job=queue.shift();
      starts.push(time); active++;
      Promise.resolve().then(job.run).then(job.resolve,job.reject).finally(()=>{active--;drain();});
    }
  }
  return {
    run(work){
      return new Promise((resolve,reject)=>{
        if(queue.length>=maxQueue){reject(unavailable());return;}
        queue.push({run:work,resolve,reject});drain();
      });
    },
    providerLimited(seconds=60){blockedUntil=Math.max(blockedUntil,now()+Math.max(1,seconds)*1000);drain();}
  };
}
module.exports={createCompilerBudget};
