const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  configId: { type: String, required: true },
  title: String,
  questions: { type: [mongoose.Schema.Types.Mixed], required: true },
  answers: { type: mongoose.Schema.Types.Mixed, default: {} },
  marked: { type: [Number], default: [] },
  index: { type: Number, default: 0 },
  questionSeconds: { type: mongoose.Schema.Types.Mixed, default: {} },
  lastViewedAt: { type: Date, default: Date.now },
  deadline: { type: Date, required: true },
  submittedAt: { type: Date, default: null },
  status: { type: String, enum: ["active", "submitted"], default: "active" }
}, { timestamps: true });
schema.index({ userId: 1, configId: 1, status: 1 });
module.exports = mongoose.model("AssessmentAttempt", schema);
