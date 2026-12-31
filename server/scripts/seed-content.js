require("dotenv").config({path:require("node:path").join(__dirname,"../.env"),quiet:true});
const mongoose=require("mongoose");
const {makeCatalog}=require("../content/catalog");
const {validateCatalog}=require("../content/validate");
const StudyContent=require("../models/StudyContent");
async function main() {
  const rows=makeCatalog();
  console.log("Validated",validateCatalog(rows),"resources");
  if (process.argv.includes("--check")) return;
  if (!process.env.MONGO_URI) throw Error("MONGO_URI is required.");
  const uri=process.env.MONGO_URI;
  try {
    await mongoose.connect(uri,{serverSelectionTimeoutMS:8000});
  } catch (error) {
    if (!uri.startsWith("mongodb+srv://")) throw error;
    const {resolveAtlasUri}=require("../localMongoDns");
    await mongoose.connect(await resolveAtlasUri(uri),{serverSelectionTimeoutMS:8000});
  }
  try {
    await StudyContent.createIndexes();
    const result=await StudyContent.bulkWrite(rows.map(r=>({updateOne:{filter:{id:r.id},update:{$set:r},upsert:true}})));
    console.log("Inserted",result.upsertedCount,"updated",result.modifiedCount);
  } finally { await mongoose.disconnect(); }
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
