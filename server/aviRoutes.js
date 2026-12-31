const express = require("express");
const multer = require("multer");
const crypto = require("node:crypto");
const { AviConversation, SupportTicket, categories, statuses } = require("./aviModels");
const { entries, ids, actionsFor } = require("./aviKnowledge");
const { streamAvi } = require("./aviProvider");
const WorkspaceData = require("./models/WorkspaceData");
const mongoose = require("mongoose");
const CodeSubmission = require("./models/CodeSubmission");
const AssessmentAttempt = require("./models/AssessmentAttempt");
const auth = require("./middleware/authMiddleware");
const { isValidEmail } = require("./emailAddress");
const supportEmail = () => process.env.SUPPORT_EMAIL?.trim() || "acevia.support@gmail.com";
const optionalAuth = (req,res,next) => req.headers.authorization ? auth(req,res,next) : next();
const admin = (req,res,next) => {
  const email = (process.env.SUPPORT_ADMIN_EMAIL || process.env.MANUAL_PAYMENT_ADMIN_EMAIL || "").trim().toLowerCase();
  if (!email || !req.user?.emailVerified || req.user.email?.toLowerCase() !== email)
    return res.status(403).json({message:"Administrator access required."});
  next();
};
function limiter(max, windowMs) {
  const buckets = new Map();
  const timer = setInterval(()=>{ for (const [key,b] of buckets) if (b.until < Date.now()) buckets.delete(key); },windowMs);
  timer.unref();
  return (req,res,next) => {
    const key = req.user?.userId || req.ip;
    let b = buckets.get(key);
    if (!b || b.until <= Date.now()) { b = {count:0,until:Date.now()+windowMs}; buckets.set(key,b); }
    if (++b.count > max) { res.set("Retry-After",String(Math.ceil((b.until-Date.now())/1000))); return res.status(429).json({message:"Please wait before trying again."}); }
    if (buckets.size > 20000) buckets.delete(buckets.keys().next().value);
    next();
  };
}
const clean = (v,n) => typeof v === "string" ? v.trim().slice(0,n) : "";
const validId = id => /^[a-f\d]{24}$/i.test(id || "");
const publicTicket = doc => {
  const t = doc.toObject ? doc.toObject() : {...doc};
  delete t.attachment; delete t.notes; delete t.__v;
  return t;
};
function imageType(b) {
  if (!b || b.length < 24) return null;
  if (b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) && b.toString("ascii",12,16)==="IHDR") {
    let pos=8, hasData=false;
    while(pos+12<=b.length) {
      const size=b.readUInt32BE(pos), type=b.toString("ascii",pos+4,pos+8);
      if(size>b.length-pos-12) return null;
      if(type==="IDAT") hasData=true;
      if(type==="IEND") return size===0 && hasData && pos+12===b.length ? "image/png" : null;
      pos+=size+12;
    }
    return null;
  }
  if (b[0]===255 && b[1]===216 && b[2]===255 && b.at(-2)===255 && b.at(-1)===217) {
    let pos=2;
    while(pos+4<b.length && b[pos]===255) {
      const marker=b[pos+1], size=b.readUInt16BE(pos+2);
      if([0xc0,0xc1,0xc2,0xc3].includes(marker) && size>=8) return "image/jpeg";
      if(size<2) break;
      pos+=size+2;
    }
    return null;
  }
  if (b.toString("ascii",0,4)==="RIFF" && b.toString("ascii",8,12)==="WEBP" && b.readUInt32LE(4)+8===b.length &&
      ["VP8 ","VP8L","VP8X"].includes(b.toString("ascii",12,16))) return "image/webp";
  return null;
}
async function notify(ticket, sendMail) {
  try {
    await sendMail({to:supportEmail(),replyTo:ticket.email,subject:"["+ticket.reference+"] "+ticket.subject.replace(/[\r\n]/g," "),
      text:"Ticket: "+ticket.reference+"\nCategory: "+ticket.category+"\nContact: "+ticket.email+"\n\n"+ticket.description});
    ticket.notification = "sent";
  } catch { ticket.notification = "failed"; }
  await ticket.save();
}
module.exports = function createAviRoutes(sendMail) {
  const router = express.Router();
  const upload = multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024,files:1,fields:12,fieldSize:12000}}).single("screenshot");
  router.get("/support/config",optionalAuth,(req,res)=>res.json({email:supportEmail(),categories,
    admin:!!(req.user?.emailVerified && (process.env.SUPPORT_ADMIN_EMAIL || process.env.MANUAL_PAYMENT_ADMIN_EMAIL || "").trim().toLowerCase()===req.user.email?.toLowerCase())}));
  router.post("/support/tickets",optionalAuth,limiter(8,3600000),upload,async(req,res)=>{
    try {
      const b=req.body || {}, name=clean(b.name,100), email=clean(b.email,254).toLowerCase(),
        subject=clean(b.subject,150), description=clean(b.description,6000), category=clean(b.category,100);
      if (b.website || !name || !isValidEmail(email) || /[\r\n]/.test(email) || !subject || description.length<10 || !categories.includes(category))
        return res.status(400).json({message:"Enter a valid name, email, category, subject and a description of at least 10 characters."});
      let attachment;
      if (req.file) {
        const mime=imageType(req.file.buffer);
        if (!mime || mime!==req.file.mimetype) return res.status(400).json({message:"Upload a valid PNG, JPG or WebP image."});
        attachment={data:req.file.buffer,mime,name:clean(req.file.originalname,120).replace(/[^\w. -]/g,"_")};
      }
      let diagnostic;
      if (b.diagnostic) {
        let d; try { d=JSON.parse(b.diagnostic); } catch { return res.status(400).json({message:"Invalid diagnostics."}); }
        diagnostic={page:ids.has(d.page)?d.page:"other",browser:clean(d.browser,180),device:clean(d.device,30),
          resolution:clean(d.resolution,30),submittedAt:new Date().toISOString()};
      }
      const reference="ACE-"+new Date().getUTCFullYear()+"-"+crypto.randomBytes(5).toString("hex").toUpperCase();
      const ticket=await SupportTicket.create({reference,userId:req.user?.userId,name,email,subject,description,category,attachment,hasAttachment:!!attachment,diagnostic});
      await notify(ticket,sendMail).catch(()=>{}); // The saved ticket remains available if delivery fails.
      res.status(201).json({reference:ticket.reference,status:ticket.status,notification:ticket.notification});
    } catch { res.status(500).json({message:"Could not save your report. Please try again."}); }
  });
  router.get("/support/tickets",auth,async(req,res)=>{
    const rows=await SupportTicket.find({userId:req.user.userId}).sort({createdAt:-1}).limit(100).lean();
    res.json(rows.map(publicTicket));
  });
  router.get("/support/admin",auth,admin,async(req,res)=>{
    const filter={};
    if (statuses.includes(req.query.status)) filter.status=req.query.status;
    if (categories.includes(req.query.category)) filter.category=req.query.category;
    const q=clean(req.query.q,80).replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
    if(q) filter.$or=["reference","subject","email"].map(k=>({[k]:{$regex:q,$options:"i"}}));
    const [rows,counts]=await Promise.all([SupportTicket.find(filter).sort({createdAt:-1}).limit(100).lean(),
      SupportTicket.aggregate([{$group:{_id:"$status",count:{$sum:1}}}])]);
    res.json({tickets:rows.map(d=>{const t=publicTicket(d); t.notes=d.notes; return t;}),counts});
  });
  router.patch("/support/admin/:id",auth,admin,async(req,res)=>{
    if(!validId(req.params.id)) return res.sendStatus(400);
    const t=await SupportTicket.findById(req.params.id);
    if(!t) return res.sendStatus(404);
    if(req.body.status && !statuses.includes(req.body.status)) return res.status(400).json({message:"Invalid status."});
    if(req.body.status) t.status=req.body.status;
    const note=clean(req.body.note,4000);
    if(note) t.notes.push({text:note});
    const reply=clean(req.body.reply,4000);
    if(reply) {
      try { await sendMail({to:t.email,subject:"Re: "+t.reference,text:reply}); }
      catch { return res.status(502).json({message:"Reply email could not be sent."}); }
      t.replies.push({text:reply});
    }
    await t.save(); res.json({ticket:{...publicTicket(t),notes:t.notes}});
  });
  router.post("/support/admin/:id/retry",auth,admin,async(req,res)=>{
    if(!validId(req.params.id)) return res.sendStatus(400);
    const t=await SupportTicket.findById(req.params.id);
    if(!t) return res.sendStatus(404);
    if(t.notification!=="sent") await notify(t,sendMail);
    res.json({notification:t.notification});
  });
  router.get("/support/attachment/:id",auth,async(req,res)=>{
    if(!validId(req.params.id)) return res.sendStatus(404);
    const t=await SupportTicket.findById(req.params.id).select("+attachment");
    const adminEmail=(process.env.SUPPORT_ADMIN_EMAIL || process.env.MANUAL_PAYMENT_ADMIN_EMAIL || "").trim().toLowerCase();
    if(!t || !(String(t.userId)===String(req.user.userId) || (req.user.emailVerified && adminEmail && req.user.email?.toLowerCase()===adminEmail)) || !t.attachment) return res.sendStatus(404);
    res.set({"Content-Type":t.attachment.mime,"Content-Disposition":"attachment; filename=\"screenshot\"","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"});
    const bytes=t.attachment.data;
    res.send(Buffer.isBuffer(bytes)?bytes:Buffer.from(bytes.buffer || bytes));
  });
  router.post("/chat",optionalAuth,limiter(Math.max(1,Math.min(500,Number(process.env.AVI_REQUESTS_PER_HOUR)||40)),3600000),async(req,res)=>{
    const {message,page,conversationId,history,regenerate}=req.body || {};
    if(typeof message!=="string" || !message.trim() || message.length>3000 || (conversationId && !validId(conversationId)))
      return res.status(400).json({message:"Invalid message."});
    if(req.user) {
      try {
        const [assessment,coding]=await Promise.all([
          AssessmentAttempt.exists({userId:req.user.userId,status:"active",deadline:{$gt:new Date()}}),
          mongoose.model("Interview").exists({userId:req.user.userId,interviewType:"Coding",
            codingAssessmentUntil:{$gt:new Date()},codingAssessmentFinished:{$ne:true}})
        ]);
        if(assessment || coding) return res.status(403).json({message:"Your assessment is in progress. Avi can help with explanations after you finish or exit."});
      } catch { return res.status(503).json({message:"Could not check assessment status. Please try again."}); }
    }
    let convo, messages=[];
    try {
      if(req.user && conversationId) {
        convo=await AviConversation.findOne({_id:conversationId,userId:req.user.userId});
        if(!convo) return res.status(404).json({message:"Conversation not found."});
        messages=convo.messages.map(m=>({role:m.role,content:m.content}));
      } else if(!req.user && Array.isArray(history)) {
        messages=history.filter(m=>m && ["user","assistant"].includes(m.role) && typeof m.content==="string")
          .map(m=>({role:m.role,content:m.content.slice(0,6000)}));
      }
      if(regenerate && messages.at(-1)?.role==="assistant") messages.pop();
      if(messages.at(-1)?.role!=="user" || messages.at(-1)?.content!==message.trim()) messages.push({role:"user",content:message.trim()});
      messages=messages.slice(-12);
      let context={};
      if(req.user && /my (score|progress|performance|weak|skill|assessment)|personaliz|recommend.*for me/i.test(message)) {
        const [rows, interviews, codingCount, assessmentCount]=await Promise.all([
          WorkspaceData.find({userId:req.user.userId,feature:{$in:["preparation-progress","flashcards","assessments","learning-roadmap","career-goals"]}}).select("feature data").lean(),
          mongoose.model("Interview").find({userId:req.user.userId,score:{$type:"number",$gte:0,$lte:10}})
            .select("score communicationScore relevanceScore clarityScore").sort({createdAt:-1}).limit(10).lean(),
          CodeSubmission.countDocuments({userId:req.user.userId,status:"Accepted"}),
          AssessmentAttempt.countDocuments({userId:req.user.userId,status:"submitted"})
        ]);
        context={availableWorkspaceFeatures:rows.map(r=>r.feature)};
        if(interviews.length) {
          const average=k=>{const values=interviews.map(i=>i[k]).filter(n=>typeof n==="number" && n>=0 && n<=10);
            return values.length?Math.round(values.reduce((a,b)=>a+b,0)/values.length*10)/10:undefined;};
          context.recentInterviews={count:interviews.length,averageScore:average("score"),
            communication:average("communicationScore"),relevance:average("relevanceScore"),clarity:average("clarityScore")};
        }
        context.acceptedCodingSubmissions=codingCount; context.submittedAssessments=assessmentCount;
        // Only aggregate counts; never forward resumes, identifiers or free-form private content.
        for(const r of rows) {
          if(r.feature==="flashcards" && Array.isArray(r.data?.decks)) context.flashcardDeckCount=r.data.decks.length;
          if(r.feature==="assessments" && Array.isArray(r.data?.attempts)) context.assessmentAttemptCount=r.data.attempts.length;
        }
      }
      const controller=new AbortController();
      const timeout=setTimeout(()=>controller.abort(),45000);
      res.on("close",()=>controller.abort());
      res.set({"Content-Type":"application/x-ndjson","Cache-Control":"no-store","X-Accel-Buffering":"no"});
      const write=data=>{if(!res.destroyed) res.write(JSON.stringify(data)+"\n");};
      try {
        const answer=await streamAvi({messages,page:ids.has(page)?page:"home",context,signal:controller.signal,onText:text=>write({type:"text",text})});
        if(req.user) {
          if(!convo) convo=new AviConversation({userId:req.user.userId,title:message.trim().slice(0,80)});
          if(regenerate && convo.messages.at(-1)?.role==="assistant") convo.messages.pop();
          if(convo.messages.at(-1)?.role!=="user" || convo.messages.at(-1)?.content!==message.trim()) convo.messages.push({role:"user",content:message.trim()});
          convo.messages.push({role:"assistant",content:answer}); convo.messages=convo.messages.slice(-100);
          await convo.save();
        }
        write({type:"done",id:convo?._id,actions:actionsFor(message),support:/support|error|payment|login|broken|report.*issue/i.test(message)});
      } catch { write({type:"error",message:"Avi could not finish the response. Please try again."}); }
      finally {clearTimeout(timeout);res.end();}
    } catch { if(!res.headersSent) res.status(500).json({message:"Could not start the conversation."}); }
  });
  router.get("/conversations",auth,async(req,res)=>res.json(await AviConversation.find({userId:req.user.userId}).select("title updatedAt").sort({updatedAt:-1}).limit(100).lean()));
  router.delete("/conversations",auth,async(req,res)=>{await AviConversation.deleteMany({userId:req.user.userId});res.json({ok:true});});
  router.get("/conversations/:id",auth,async(req,res)=>{
    if(!validId(req.params.id)) return res.sendStatus(404);
    const c=await AviConversation.findOne({_id:req.params.id,userId:req.user.userId}).lean();
    if(!c) return res.sendStatus(404); res.json(c);
  });
  router.patch("/conversations/:id",auth,async(req,res)=>{
    const title=clean(req.body?.title,100);
    if(!validId(req.params.id) || !title) return res.status(400).json({message:"Enter a conversation name."});
    const c=await AviConversation.findOneAndUpdate({_id:req.params.id,userId:req.user.userId},{title},{new:true}).select("title");
    if(!c) return res.sendStatus(404); res.json(c);
  });
  router.delete("/conversations/:id",auth,async(req,res)=>{
    if(!validId(req.params.id)) return res.sendStatus(404);
    await AviConversation.deleteOne({_id:req.params.id,userId:req.user.userId}); res.json({ok:true});
  });
  router.use((err,_req,res,_next)=>{
    if(err instanceof multer.MulterError) return res.status(400).json({message:"Screenshot must be a single image under 5 MB."});
    res.status(500).json({message:"The request could not be completed."});
  });
  return router;
};
module.exports.imageType=imageType;
