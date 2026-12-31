const express=require("express");
const auth=require("./middleware/authMiddleware");
const StudyContent=require("./models/StudyContent");
const WorkspaceData=require("./models/WorkspaceData");
const router=express.Router();
router.use(auth);
const {makeCatalog}=require("./content/catalog");
const local=makeCatalog();
router.get("/preparation",(_req,res)=>res.json(require("./content/preparation").preparation()));
router.get("/lessons",(_req,res)=>res.json({lessons:Object.keys(require("./content/placementLessons").lessons)}));
router.get("/lessons/:topic",(req,res)=>{
  const lesson=require("./content/placementLessons").getLesson(req.params.topic);
  return lesson?res.json({lesson}):res.status(404).json({message:"Lesson not found."});
});
router.get("/facets",async(req,res)=>{
  try {
    const count=await StudyContent.countDocuments();
    const rows=count ? await StudyContent.aggregate([{$group:{_id:{type:"$type",category:"$category",difficulty:"$difficulty"},count:{$sum:1}}}]) : null;
    if (rows) return res.json({facets:rows.map(r=>({...r._id,count:r.count}))});
    const groups=new Map();
    for(const r of local) {
      const key=JSON.stringify([r.type,r.category,r.difficulty]);
      const entry=groups.get(key)||{type:r.type,category:r.category,difficulty:r.difficulty,count:0};
      entry.count++;groups.set(key,entry);
    }
    res.json({facets:[...groups.values()]});
  } catch {res.status(500).json({message:"Could not load content categories."});}
});
router.get("/daily",async(req,res)=>{
  try {
    const stored=await StudyContent.find().sort({id:1}).lean();
    const source=stored.length?stored:local;
    const day=Math.floor(Date.now()/86400000);
    const items=[];
    for (const type of ["Aptitude","Reasoning","Technical","HR","Communication"]) {
      const pool=source.filter(r=>r.type===type);
      const count=Math.min(type==="Technical"?3:1,pool.length);
      for(let i=0;i<count;i++) items.push(pool[(day*3+i)%pool.length]);
    }
    res.json({items,total:items.length,page:1,limit:20});
  } catch {res.status(500).json({message:"Could not load daily practice."});}
});
router.get("/",async(req,res)=>{
  const type=String(req.query.type||"");
  const category=String(req.query.category||"");
  const difficulty=String(req.query.difficulty||"");
  const search=String(req.query.search||"").trim().slice(0,100);
  const page=Math.max(1,Math.min(10000,parseInt(req.query.page,10)||1));
  const limit=20;
  const filter={};
  if(type)filter.type=type;
  if(category)filter.category=category;
  if(difficulty)filter.difficulty=difficulty;
  try {
    const count=await StudyContent.countDocuments();
    if (!count) {
      const state=String(req.query.progress||"");
      const doc=["Bookmarked","Learned","Unlearned","Recent"].includes(state) ? await WorkspaceData.findOne({userId:req.user.userId,feature:"content-progress"}).lean() : null;
      const p=doc?.data||{};
      const ids=state==="Bookmarked"?p.bookmarks:state==="Recent"?p.recent:p.learned;
      const list=local.filter(r=>(!["Bookmarked","Learned","Recent"].includes(state)||(ids||[]).includes(r.id))&&(state!=="Unlearned"||!(ids||[]).includes(r.id))&&(!type||r.type===type)&&(!category||r.category===category)&&(!difficulty||r.difficulty===difficulty)&&
        (!search||[r.title,r.category,r.answer,...r.tags].join(" ").toLowerCase().includes(search.toLowerCase())));
      return res.json({items:list.slice((page-1)*limit,page*limit),total:list.length,page,limit,source:"bundled"});
    }
    if(search)filter.$text={$search:search};
    const state=String(req.query.progress||"");
    if (["Bookmarked","Learned","Unlearned","Recent"].includes(state)) {
      const doc=await WorkspaceData.findOne({userId:req.user.userId,feature:"content-progress"}).lean();
      const p=doc?.data||{};
      const ids=state==="Bookmarked"?p.bookmarks:state==="Recent"?p.recent:p.learned;
      filter.id=state==="Unlearned"?{$nin:ids||[]}:{$in:ids||[]};
    }
    const [items,total]=await Promise.all([StudyContent.find(filter).sort({id:1}).skip((page-1)*limit).limit(limit).lean(),StudyContent.countDocuments(filter)]);
    res.json({items,total,page,limit,source:"database"});
  } catch {res.status(500).json({message:"Could not load study content."});}
});
router.get("/progress",async(req,res)=>{
  try {
    const doc=await WorkspaceData.findOne({userId:req.user.userId,feature:"content-progress"}).lean();
    res.json({data:doc?.data||{bookmarks:[],learned:[],recent:[]}});
  } catch {res.status(500).json({message:"Could not load progress."});}
});
router.get("/item/:id",async(req,res)=>{
  try {
    const stored=await StudyContent.findOne({id:req.params.id}).lean();
    const item=stored||local.find(r=>r.id===req.params.id);
    if(!item)return res.status(404).json({message:"Study item not found."});
    res.json({item});
  } catch {res.status(500).json({message:"Could not load study item."});}
});
router.put("/progress",async(req,res)=>{
  const data=req.body?.data;
  if(!data || !["bookmarks","learned","recent"].every(k=>Array.isArray(data[k])&&data[k].length<=5000&&data[k].every(v=>typeof v==="string"&&v.length<=80)))
    return res.status(400).json({message:"Invalid progress."});
  try {
    const reviews = data.reviews && typeof data.reviews==="object" && !Array.isArray(data.reviews) ? data.reviews : {};
    const lastSession=data.lastSession;
    if(lastSession!==undefined&&(!lastSession||typeof lastSession.deck!=="string"||lastSession.deck.length>100||
      !Number.isInteger(lastSession.index)||lastSession.index<0||lastSession.index>5000))
      return res.status(400).json({message:"Invalid study session."});
    if (Object.keys(reviews).length>5000 || Object.entries(reviews).some(([id,v])=>
      !/^[a-z0-9-]{1,80}$/.test(id)||!v||!Number.isFinite(v.due)||!Number.isInteger(v.interval)||v.interval<0||v.interval>365))
      return res.status(400).json({message:"Invalid review schedule."});
    await WorkspaceData.findOneAndUpdate({userId:req.user.userId,feature:"content-progress"},
      {$set:{"data.bookmarks":data.bookmarks,"data.learned":data.learned,"data.recent":data.recent,
        ...(data.reviews!==undefined?{"data.reviews":reviews}:{}),
        ...(lastSession?{"data.lastSession":{deck:lastSession.deck,index:lastSession.index}}:{}),
        ...(Array.isArray(data.practice)?{"data.practice":data.practice.filter(h=>h&&typeof h.id==="string"&&/^[a-z0-9-]{1,80}$/.test(h.id)&&typeof h.correct==="boolean"&&Number.isFinite(h.seconds)&&Number.isFinite(h.time)).slice(0,1000)}:{}),
        ...(Array.isArray(data.history)?{"data.history":data.history.filter(h=>h&&typeof h.id==="string"&&/^[a-z0-9-]{1,80}$/.test(h.id)&&["Again","Hard","Good","Easy"].includes(h.rating)&&Number.isFinite(h.time)).slice(0,1000)}:{})}},{upsert:true});
    res.json({data});
  } catch {res.status(500).json({message:"Could not save progress."});}
});
module.exports=router;


