const path=require("node:path");require("dotenv").config({path:path.join(__dirname,"../.env"),quiet:true});
const m=require("mongoose"),b=require("bcryptjs"),U=require("../models/User");
async function main(){try{await m.connect(process.env.MONGO_URI,{serverSelectionTimeoutMS:8000});}catch{await m.connect(await require("../localMongoDns").resolveAtlasUri(process.env.MONGO_URI),{serverSelectionTimeoutMS:8000});}
const email="acevia-browser-check@example.com";
if(process.argv.includes("--cleanup")){const u=await U.findOne({email});if(u){
  for(const collection of ["workspacedatas","assessmentattempts","codesubmissions","interviews"])
    await m.connection.collection(collection).deleteMany({userId:u._id});
  await U.deleteOne({_id:u._id});
}}
else{if(await U.exists({email}))throw Error("Test account already exists");await U.create({name:"Browser Check",email,password:await b.hash("LocalBrowserCheck-4821",10),emailVerified:true,onboardingStage:"complete"});}
await m.disconnect();console.log("Browser test account ready or cleaned.");}
main().catch(()=>{console.error("Browser test setup failed.");process.exitCode=1;});
