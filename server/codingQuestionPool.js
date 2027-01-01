const crypto=require("node:crypto");
const {Pool,Exposure,Lease}=require("./models/CodingQuestionPool");

// Stable across languages and sessions. Deduplicate normalized titles as well
// as rejecting duplicates within each generated batch.
const fingerprint=title=>crypto.createHash("sha256").update(String(title).toLowerCase().replace(/[^a-z0-9]/g,"")).digest("hex");
const TARGET=Number(process.env.CODING_POOL_TARGET)||1000;
const languages=["Java","C++","Python","JavaScript","C#"];

const {buildCatalog,catalog}=require("./codingCatalogPrograms");
const catalogFingerprints=catalog.map(q=>fingerprint("leetcode:"+q.id));
const CATALOG_VERSION=2;
const canonicalByLanguage=new Map();
function canonicalProblem(language,id){
  if(!languages.includes(language))return null;
  if(!canonicalByLanguage.has(language))canonicalByLanguage.set(language,
    new Map(buildCatalog(language).map(p=>[p.leetcodeId,p])));
  return canonicalByLanguage.get(language).get(id)||null;
}
async function seedBundled(language){
  const rows=buildCatalog(language).map(problem=>{
    const fp=fingerprint("leetcode:"+problem.leetcodeId);
    return {language,fingerprint:fp,validatedAt:new Date(),problem:{...problem,id:fp,catalogVersion:CATALOG_VERSION}};
  });
  const existing=new Set(await Pool.distinct("fingerprint",{language,"problem.catalogVersion":CATALOG_VERSION}));
  const missing=rows.filter(row=>!existing.has(row.fingerprint));
  for(let i=0;i<missing.length;i+=100){
    await Pool.bulkWrite(missing.slice(i,i+100).map(row=>({updateOne:{
      filter:{language,fingerprint:row.fingerprint},update:{$set:row},upsert:true
    }})),{ordered:false});
  }
}

// Legacy timed pool retained for compatibility with older maintenance scripts.
async function seedTimed(language){
  const {tasks,program}=require("./codingSessions");
  const rows=tasks.map(t=>{
    const tests=[[3,-2,7,0],[],[4,4,-5]].map(a=>({input:a.join(" "),output:String(t[5](a))}));
    const fp=fingerprint(t[0]);
    return {language,fingerprint:fp,validatedAt:new Date(),problem:{id:fp,title:t[0],difficulty:t[1],category:t[2],
      question:t[3]+" Input is a space-separated sequence of integers (each between -1000 and 1000).",functionName:"solve",
      starterCode:program(tasks.indexOf(t),language,false),referenceCode:program(tasks.indexOf(t),language,true),
      exampleInput:tests[0].input,exampleOutput:tests[0].output,testCases:tests}};
  });
  if(language==="Java")for(const q of require("./content/dsa-extended.json")){
    if(!["Easy","Medium"].includes(q.difficulty)||!q.typed)continue;
    const name=q.typed.signature.match(/(\w+)\(/)?.[1];
    if(!name)continue;
    const make=body=>`import java.util.*;\nimport static java.util.Arrays.sort;\nclass Solution {\n  ${q.typed.signature} {\n    // BEGIN SOLUTION\n    ${body}\n    // END SOLUTION\n  }\n  // BEGIN HELPERS\n  // END HELPERS\n}\n// BEGIN DRIVER\nclass Main {\n  static int[] readInts(Scanner sc,int n){int[] a=new int[n];for(int i=0;i<n;i++)a[i]=sc.nextInt();return a;}\n  public static void main(String[] args){Scanner sc=new Scanner(System.in);${q.typed.driver}}\n}\n// END DRIVER\n`;
    const fp=fingerprint(q.title);
    rows.push({language,fingerprint:fp,validatedAt:new Date(),problem:{id:fp,title:q.title,difficulty:q.difficulty,category:q.topic,
      question:q.description+" "+q.format,functionName:name,starterCode:make(q.typed.stub),referenceCode:make(q.typed.solution),
      exampleInput:q.tests[0].input,exampleOutput:q.tests[0].output,testCases:q.tests}});
  }
  for(const problem of require("./codingPracticeBank").buildBank(language)){
    const fp=fingerprint(problem.title);
    rows.push({language,fingerprint:fp,validatedAt:new Date(),problem:{...problem,id:fp}});
  }
  const existing=new Set(await Pool.distinct("fingerprint",{language}));
  const missing=rows.filter(r=>!existing.has(r.fingerprint));
  for(let i=0;i<missing.length;i+=100)await Pool.bulkWrite(missing.slice(i,i+100).map(row=>({
    updateOne:{filter:{language,fingerprint:row.fingerprint},update:{$setOnInsert:row},upsert:true}
  })),{ordered:false});
}
// Exposure is recorded at assignment time, including abandoned sessions.
// Unique indexes prevent two concurrent sessions from assigning the same task.
async function reserveQuestions(userId,language,interviewId,previousTitles=[]){
  const reserved=[];
  try{
    const priorNames=new Set(previousTitles.map(fingerprint));
    const seen=[...new Set([...(await Exposure.distinct("fingerprint",{userId})),...priorNames,
      ...catalog.filter(q=>priorNames.has(fingerprint(q.title))).map(q=>fingerprint("leetcode:"+q.id))])];
    for(const difficulty of ["Easy","Easy","Medium"]){
      const candidates=await Pool.aggregate([{$match:{language,"problem.difficulty":difficulty,"problem.leetcodeId":{$exists:true},fingerprint:{$in:catalogFingerprints,$nin:seen}}},{$sample:{size:12}}]);
      let found=false;
      for(const row of candidates){
        if(seen.includes(row.fingerprint))continue;
        try{
          await Exposure.create({userId,language,interviewId,fingerprint:row.fingerprint});
          const problem={...row.problem,id:row.fingerprint};
          seen.push(row.fingerprint); reserved.push(problem); found=true; break;
        }catch(error){if(error.code!==11000)throw error;seen.push(row.fingerprint);}
      }
      if(!found)throw Object.assign(new Error("You have completed or been assigned all available questions of this difficulty. No unused questions remain."),{statusCode:503});
    }
    return reserved;
  }catch(error){await Exposure.deleteMany({userId,language,interviewId,fingerprint:{$in:reserved.map(p=>p.id)}});throw error;}
}

// The generator and compiler are injected so no provider calls happen in the
// request path. A Mongo lease prevents multiple servers filling the same pool.
async function replenish(language,{generate,validate}){
  if(!languages.includes(language)||!generate||!validate)return;
  const owner=crypto.randomUUID();
  let lease;
  try{
    lease=await Lease.findOneAndUpdate({_id:language,$or:[{until:{$lt:new Date()}},{until:{$exists:false}}]},
      {$set:{owner,until:new Date(Date.now()+120000)}},{upsert:true,returnDocument:"after"});
  }catch(error){if(error.code===11000)return;throw error;}
  if(!lease||lease.owner!==owner)return;
  const heartbeat=setInterval(()=>{void Lease.updateOne({_id:language,owner},{$set:{until:new Date(Date.now()+120000)}}).catch(()=>{});},30000);
  heartbeat.unref();
  try{
    // Limit each worker pass. Subsequent passes continue filling toward target.
    for(let batch=0;batch<4;batch++){
      const easyTarget=Math.ceil(TARGET*2/3), mediumTarget=TARGET-easyTarget;
      const [easy,medium]=await Promise.all([Pool.countDocuments({language,"problem.difficulty":"Easy"}),Pool.countDocuments({language,"problem.difficulty":"Medium"})]);
      if(easy>=easyTarget&&medium>=mediumTarget)break;
      const titles=await Pool.find({language}).select("problem.title").limit(1500).lean();
      const problems=await generate(language,titles.map(r=>r.problem.title));
      if(!Array.isArray(problems))break;
      const rows=[];
      for(const p of problems){
        if((p.difficulty==="Easy"&&easy+rows.filter(r=>r.updateOne.update.$setOnInsert.problem.difficulty==="Easy").length>=easyTarget)||
          (p.difficulty==="Medium"&&medium+rows.filter(r=>r.updateOne.update.$setOnInsert.problem.difficulty==="Medium").length>=mediumTarget))continue;
        if(!["Easy","Medium"].includes(p.difficulty)||!(await validate(p,language)))continue;
        const fp=fingerprint(p.title);
        rows.push({updateOne:{filter:{language,fingerprint:fp},update:{$setOnInsert:{language,fingerprint:fp,problem:{...p,id:fp},validatedAt:new Date()}},upsert:true}});
      }
      if(rows.length)await Pool.bulkWrite(rows,{ordered:false});
      await Lease.updateOne({_id:language,owner},{$set:{until:new Date(Date.now()+120000)}});
    }
  }finally{clearInterval(heartbeat);await Lease.deleteOne({_id:language,owner});}
}
module.exports={fingerprint,seedBundled,seedTimed,reserveQuestions,replenish,canonicalProblem,languages,TARGET};
