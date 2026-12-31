const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  interviewId: { type: mongoose.Schema.Types.ObjectId, index: true },
  problemId: String, title: String, topic: String, difficulty: String, language: String,
  source: { type: String, enum: ["DSA Sheet", "Coding Practice", "Coding Interview"] },
  code: { type: String, select: false }, status: String, results: { type: Array, default: [] },
  runtime: String, requestId: String
}, { timestamps: true });
schema.index({ userId: 1, requestId: 1 }, { unique: true, partialFilterExpression: { requestId: { $type: "string" } } });
module.exports = mongoose.model("CodeSubmission", schema);
