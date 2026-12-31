const path=require("node:path");
require("dotenv").config({path:path.join(__dirname,"../.env"),quiet:true});
const mongoose=require("mongoose"),bcrypt=require("bcryptjs"),jwt=require("jsonwebtoken");
const User=require("../models/User"),Workspace=require("../models/WorkspaceData"),Attempt=require("../models/AssessmentAttempt");
async function connect(){try{await mongoose.connect(process.env.MONGO_URI,{serverSelectionTimeoutMS:8000});}catch(e){if(!process.env.MONGO_URI.startsWith("mongodb+srv://"))throw e;await mongoose.connect(await require("../localMongoDns").resolveAtlasUri(process.env.MONGO_URI),{serverSelectionTimeoutMS:8000});}}
async function main(){
 await connect();let user;
 try{
  const email="acevia-local-check-"+require("node:crypto").randomUUID()+"@example.com";
  user=await User.create({name:"Acevia Test",email,password:await bcrypt.hash("LocalTest-Only-4821",10),emailVerified:true,onboardingStage:"complete"});
  const token=jwt.sign({userId:String(user._id),passwordVersion:0},process.env.JWT_SECRET,{expiresIn:"10m"});
  const base=process.env.TEST_API_URL||"http://127.0.0.1:5098";
  async function call(p,method="GET",body){const r=await fetch(base+p,{method,headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});const d=await r.json();if(!r.ok)throw Error(p+" HTTP "+r.status);return d;}
  for(const feature of ["saved-jobs","applications","career-profile","star-stories","career-goals","preparation-progress","personal-decks","leaderboard"]){
   const p="/api/workspace/"+feature;await call(p,"PUT",{data:{items:[{id:"test",value:"saved"}]}});const d=await call(p);if(d.data.items[0].value!=="saved")throw Error("Persistence "+feature);
   await call(p,"PUT",{data:{items:[{id:"test",value:"updated"}]}});await call(p,"PUT",{data:{items:[]}});
  }
  const p=await call("/api/study-content/progress");await call("/api/study-content/progress","PUT",{data:{...p.data,bookmarks:["tech-1"],learned:[],recent:[],reviews:{},history:[],practice:[]}});
  const lib=await call("/api/assessments");const a=(await call("/api/assessments","POST",{configId:lib.configs[0].id})).attempt;
  if(a.questions.some(q=>"answer" in q||"why" in q))throw Error("Answer disclosure");
  await call("/api/assessments/"+a.id,"PUT",{answers:{0:0},marked:[0],index:1});
  const report=(await call("/api/assessments/"+a.id+"/submit","POST")).attempt.report;
  if(report.correct+report.incorrect+report.unattempted!==report.total)throw Error("Grading mismatch");
  const prep=await call("/api/study-content/preparation");
  if(!prep.companies.every(c=>c.practicePrompt&&c.topics.every(t=>t.resources.length)))throw Error("Incomplete company guide");
  await call("/api/study-content?type=Verbal");
  const lessons=await call("/api/study-content/lessons");
  const lesson=await call("/api/study-content/lessons/"+encodeURIComponent(lessons.lessons[0]));
  if(!lesson.lesson.example)throw Error("Missing lesson example");
  const item=await call("/api/study-content/item/tech-1");
  if(!item.item.id)throw Error("Missing linked resource");
  const progress=(await call("/api/study-content/progress")).data;
  await call("/api/study-content/progress","PUT",{data:{...progress,lastSession:{deck:"Java",index:2}}});
  if((await call("/api/study-content/progress")).data.lastSession.index!==2)throw Error("Study session persistence");
  await call("/api/interviews");
  console.log("Authenticated workspace CRUD, study progress, assessment grading and resource API checks passed.");
 }finally{if(user){await Workspace.deleteMany({userId:user._id});await Attempt.deleteMany({userId:user._id});await User.deleteOne({_id:user._id});}await mongoose.disconnect();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
