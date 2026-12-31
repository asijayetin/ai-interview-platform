const express = require("express");
const auth = require("./middleware/authMiddleware");
const Attempt = require("./models/AssessmentAttempt");
const { assessmentLibrary } = require("./content/assessments");
const router = express.Router();
router.use(auth);
const configs = assessmentLibrary();
const describe = c => ({ id:c.id, title:c.title, difficulty:c.difficulty, minutes:c.minutes,
  count:c.questions.length, topics:[...new Set(c.questions.map(q=>q.topic))] });
function grade(a) {
  const groups = {}, difficulties = {};
  const review = a.questions.map((q,i) => {
    const selected = a.answers?.[i];
    const result = selected == null ? "unattempted" : selected === q.answer ? "correct" : "incorrect";
    const g = groups[q.topic] ||= { total:0, correct:0 };
    g.total++; if(result==="correct")g.correct++;
    const difficulty=q.difficulty||"Unspecified";
    const d=difficulties[difficulty] ||= {total:0,correct:0};
    d.total++;if(result==="correct")d.correct++;
    return { ...q, selected, result, seconds:a.questionSeconds?.[i]||0 };
  });
  const correct = review.filter(q=>q.result==="correct").length;
  const incorrect = review.filter(q=>q.result==="incorrect").length;
  const seconds=Math.max(0,Math.round((new Date(a.submittedAt)-new Date(a.createdAt))/1000));
  return { correct, incorrect, unattempted:review.length-correct-incorrect,
    total:review.length, accuracy:correct+incorrect ? Math.round(100*correct/(correct+incorrect)) : null,
    seconds, averageSeconds:Math.round(seconds/Math.max(1,review.length)), groups, difficulties, review };
}
function view(a) {
  const base = { id:a._id, configId:a.configId, title:a.title, status:a.status, deadline:a.deadline,
    index:a.index, marked:a.marked, answers:a.answers };
  return a.status==="submitted" ? {...base, report:grade(a)} : {...base,
    questions:a.questions.map(({id,topic,q,options})=>({id,topic,q,options}))};
}
async function expire(a) {
  if(a.status==="active" && new Date(a.deadline)<=new Date()) {
    return (await Attempt.findOneAndUpdate({_id:a._id,userId:a.userId,status:"active"},
      {$set:{status:"submitted",submittedAt:a.deadline}},{new:true})) || await Attempt.findById(a._id) || a;
  }
  return a;
}
router.get("/", async (req,res) => {
  try {
    const attempts = await Attempt.find({userId:req.user.userId}).sort({createdAt:-1}).limit(200).lean();
    const resolved = await Promise.all(attempts.map(expire));
    res.json({configs:configs.map(describe), attempts:resolved.map(a=>({
      id:a._id, configId:a.configId, title:a.title, status:a.status, createdAt:a.createdAt,
      score:a.status==="submitted"?grade(a).correct:null, total:a.questions.length
    }))});
  } catch { res.status(500).json({message:"Could not load assessments."}); }
});
router.post("/", async (req,res) => {
  const c=configs.find(x=>x.id===req.body?.configId);
  if(!c || !c.questions.length) return res.status(400).json({message:"Unknown assessment."});
  try {
    let a=await Attempt.findOne({userId:req.user.userId,configId:c.id,status:"active"}).sort({createdAt:-1});
    if(a) a=await expire(a);
    if(!a || a.status!=="active") a=await Attempt.create({userId:req.user.userId,configId:c.id,title:c.title,
      questions:c.questions.map(q=>{const options=q.options.map((text,i)=>({text,correct:i===q.answer}));for(let i=options.length-1;i>0;i--){const j=require("node:crypto").randomInt(i+1);[options[i],options[j]]=[options[j],options[i]];}return {...q,options:options.map(o=>o.text),answer:options.findIndex(o=>o.correct)};}),deadline:new Date(Date.now()+c.minutes*60000)});
    res.json({attempt:view(a)});
  } catch { res.status(500).json({message:"Could not start assessment."}); }
});
router.get("/:id", async (req,res) => {
  try {
    let a=await Attempt.findOne({_id:req.params.id,userId:req.user.userId});
    if(!a)return res.status(404).json({message:"Attempt not found."});
    a=await expire(a); res.json({attempt:view(a)});
  } catch {res.status(400).json({message:"Could not load attempt."});}
});
router.put("/:id", async (req,res) => {
  try {
    let a=await Attempt.findOne({_id:req.params.id,userId:req.user.userId});
    if(!a)return res.status(404).json({message:"Attempt not found."});
    a=await expire(a);
    if(a.status!=="active")return res.json({attempt:view(a)});
    const {answers,marked,index}=req.body||{};
    if(!answers || typeof answers!=="object" || Array.isArray(answers) ||
      Object.entries(answers).some(([k,v])=>!/^\d+$/.test(k)||!a.questions[Number(k)]||
        !Number.isInteger(v)||v<0||v>=a.questions[Number(k)].options.length) ||
      !Array.isArray(marked)||marked.some(i=>!Number.isInteger(i)||i<0||i>=a.questions.length)||
      !Number.isInteger(index)||index<0||index>=a.questions.length)
      return res.status(400).json({message:"Invalid responses."});
    const now=new Date();
    const times={...a.questionSeconds};
    if(index!==a.index){
      times[a.index]=(times[a.index]||0)+Math.max(0,Math.round((now-new Date(a.lastViewedAt||a.createdAt))/1000));
    }
    a=await Attempt.findOneAndUpdate({_id:a._id,userId:req.user.userId,status:"active",deadline:{$gt:now}},
      {$set:{answers,marked,index,questionSeconds:times,...(index!==a.index?{lastViewedAt:now}:{})}},{new:true});
    if(!a)return res.status(409).json({message:"Assessment has ended. Reload your attempt."});
    res.json({attempt:view(a)});
  } catch {res.status(500).json({message:"Could not save responses."});}
});
router.post("/:id/submit", async (req,res) => {
  try {
    let a=await Attempt.findOne({_id:req.params.id,userId:req.user.userId});
    if(!a)return res.status(404).json({message:"Attempt not found."});
    a=await expire(a);
    if(a.status==="active") {
      const now=new Date();
      const times={...a.questionSeconds};
      times[a.index]=(times[a.index]||0)+Math.max(0,Math.round((now-new Date(a.lastViewedAt||a.createdAt))/1000));
      a=(await Attempt.findOneAndUpdate({_id:a._id,userId:req.user.userId,status:"active"},
        {$set:{status:"submitted",submittedAt:new Date(Math.min(+now,+a.deadline)),questionSeconds:times}},{new:true})) || await Attempt.findById(a._id);
    }
    res.json({attempt:view(a)});
  } catch {res.status(500).json({message:"Could not submit assessment."});}
});
module.exports=router;
module.exports.grade=grade;


