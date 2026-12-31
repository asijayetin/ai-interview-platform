const mongoose = require("mongoose");

const poolSchema = new mongoose.Schema({
  language: {type:String, required:true}, fingerprint:{type:String, required:true},
  problem:{type:mongoose.Schema.Types.Mixed, required:true}, validatedAt:{type:Date, required:true}
}, {timestamps:true});
poolSchema.index({language:1,fingerprint:1},{unique:true});
const exposureSchema = new mongoose.Schema({
  userId:{type:mongoose.Schema.Types.ObjectId,required:true}, language:{type:String,required:true},
  fingerprint:{type:String,required:true}, interviewId:{type:mongoose.Schema.Types.ObjectId,required:true}
},{timestamps:true});
exposureSchema.index({userId:1,fingerprint:1},{unique:true});
exposureSchema.index({interviewId:1});
const leaseSchema=new mongoose.Schema({_id:String,owner:String,until:Date});
module.exports={Pool:mongoose.model("CodingQuestionPool",poolSchema),
  Exposure:mongoose.model("CodingQuestionExposure",exposureSchema),
  Lease:mongoose.model("CodingPoolLease",leaseSchema)};
