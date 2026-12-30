const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  feature: { type: String, required: true },
  data: { type: mongoose.Schema.Types.Mixed, required: true }
}, { timestamps: true });
schema.index({ userId: 1, feature: 1 }, { unique: true });
module.exports = mongoose.model("WorkspaceData", schema);
