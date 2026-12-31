require("dotenv").config({path:require("node:path").join(__dirname,"../.env"),quiet:true});
const mongoose=require("mongoose");
const {makeCatalog}=require("../content/catalog");
const {validateCatalog}=require("../content/validate");
const StudyContent=require("../models/StudyContent");
async function main(){
  const local=makeCatalog();
  console.log("Bundled resources:",validateCatalog(local));
  if(!process.argv.includes("--database")){
    console.log("Database counts not queried. Use --database to query the configured database.");
    console.log(JSON.stringify(local.reduce((a,r)=>(a[r.type]=(a[r.type]||0)+1,a),{}),null,2));
    return;
  }
  if(!process.env.MONGO_URI)throw Error("MONGO_URI is required.");
  const uri=process.env.MONGO_URI;
  try {
    await mongoose.connect(uri,{serverSelectionTimeoutMS:8000});
  } catch (error) {
    if (!uri.startsWith("mongodb+srv://") || !["ECONNREFUSED","ENOTFOUND","ETIMEOUT","EAI_AGAIN"].includes(error.code)) throw error;
    const {resolveAtlasUri}=require("../localMongoDns");
    await mongoose.connect(await resolveAtlasUri(uri),{serverSelectionTimeoutMS:8000});
  }
  try {
    console.log("Database resources:",await StudyContent.countDocuments());
    console.log("By type:",JSON.stringify(await StudyContent.aggregate([{$group:{_id:"$type",count:{$sum:1}}}]),null,2));
    console.log("By difficulty:",JSON.stringify(await StudyContent.aggregate([{$group:{_id:"$difficulty",count:{$sum:1}}}]),null,2));
  } finally {await mongoose.disconnect();}
}
main().catch(()=>{console.error("Could not query the configured database.");process.exitCode=1;});
