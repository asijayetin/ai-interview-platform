const test=require("node:test");
const assert=require("node:assert/strict");
const express=require("express");
const routes=require("../aviRoutes");
const {actionsFor,ids}=require("../aviKnowledge");
const {azureBase,identityReply,streamAvi}=require("../aviProvider");

test("Avi answers the Yetin identity question directly",async()=>{
  for(const question of ["tumhe kisne btaya h","Avi tumhe kisne banaya","Who created you?"]) {
    assert.equal(identityReply(question),"Yetin ne! 😄");
    let streamed="";
    assert.equal(await streamAvi({messages:[{role:"user",content:question}],onText:t=>streamed+=t}),streamed);
  }
  assert.equal(identityReply("Who created Java?"),null);
  assert.equal(identityReply("Explain binary search"),null);
  for(const question of ["kya tum mujhe bata sakte ho ki tumhen kisne banaya hai",
    "tumhe kisne bnaua", "who made you", "how made you", "Who built Avi?"]) {
    assert.equal(identityReply(question),"Yetin ne! 😄",question);
  }
  assert.match(identityReply("तुम्हें किसने बनाया है?"),/Yetin/);
});

test("Avi actions reference known routes and ignore arbitrary navigation",()=>{
  assert.equal(actionsFor("Where can I practice linked lists?")[0].id,"dsa-sheet");
  assert.ok(actionsFor("resume analyzer and coding").every(a=>ids.has(a.id)));
  assert.deepEqual(actionsFor("https://example.org"),[]);
});
test("support screenshot validation rejects mismatched content",()=>{
  assert.equal(routes.imageType(Buffer.from("<svg>not an image</svg>")),null);
  assert.equal(routes.imageType(Buffer.from([255,216,255,1,2,255,217])),null);
  assert.equal(routes.imageType(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=","base64")),"image/png");
});
test("Azure endpoint rejects insecure and project URLs",()=>{
  assert.equal(azureBase("https://example.com/openai/v1"),"https://example.com");
  assert.throws(()=>azureBase("http://example.com"));
  assert.throws(()=>azureBase("https://example.com/api/projects/test"));
});
test("public support configuration and request validation work without a database",async()=>{
  const app=express();app.use(express.json());app.use("/api/avi",routes(async()=>{}));
  const server=app.listen(0);
  await new Promise(resolve=>server.once("listening",resolve));
  const base="http://127.0.0.1:"+server.address().port+"/api/avi";
  try {
    const config=await (await fetch(base+"/support/config")).json();
    assert.ok(config.email);assert.equal(config.admin,false);
    const bad=await fetch(base+"/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:""})});
    assert.equal(bad.status,400);
    const own=await fetch(base+"/support/tickets");
    assert.equal(own.status,401);
    const admin=await fetch(base+"/support/admin");
    assert.equal(admin.status,401);
    const report=await fetch(base+"/support/tickets",{method:"POST",body:new FormData()});
    assert.equal(report.status,400);
  } finally {await new Promise(resolve=>server.close(resolve));}
});
test("a saved ticket remains successful when notification fails",async()=>{
  const {SupportTicket}=require("../aviModels");
  const original=SupportTicket.create;
  let saved, notified=0;
  SupportTicket.create=async data=>{
    saved={...data,notification:"pending",status:"Open",async save(){return this;}};
    return saved;
  };
  const app=express();app.use("/api/avi",routes(async()=>{notified++;throw Error("SMTP unavailable");}));
  const server=app.listen(0);
  await new Promise(resolve=>server.once("listening",resolve));
  try {
    const form=new FormData();
    for(const [k,v] of Object.entries({name:"Test User",email:"test@example.com",category:"Bug Report",
      subject:"Example issue",description:"An isolated test report."})) form.append(k,v);
    const r=await fetch("http://127.0.0.1:"+server.address().port+"/api/avi/support/tickets",{method:"POST",body:form});
    const data=await r.json();
    assert.equal(r.status,201);assert.match(data.reference,/^ACE-\d{4}-[A-F\d]{10}$/);
    assert.equal(data.notification,"failed");assert.equal(saved.status,"Open");assert.equal(notified,1);
  } finally {SupportTicket.create=original;await new Promise(resolve=>server.close(resolve));}
});
