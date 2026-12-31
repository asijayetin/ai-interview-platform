const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  id: { type:String, required:true, unique:true },
  type: { type:String, required:true, index:true },
  category: { type:String, required:true, index:true },
  subcategory: String, difficulty: { type:String, index:true }, title:String, answer:String,
  explanation:String, example:String, formula:String, options:[String], correct:Number,
  followUps:[String], tags:{type:[String],index:true}, estimatedMinutes:Number
}, { timestamps:true });
schema.index({ title:"text", answer:"text", tags:"text" });
module.exports = mongoose.model("StudyContent", schema);
