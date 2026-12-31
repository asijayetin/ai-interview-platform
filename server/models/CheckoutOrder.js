const mongoose = require("mongoose");
module.exports = mongoose.model("CheckoutOrder", new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  orderId: { type: String, required: true, unique: true },
  paymentId: { type: String },
  amount: { type: Number, required: true },
  currency: { type: String, default: "INR" },
  plan: { type: String, default: "study-plan-monthly" },
  credits: { type: Number, required: true },
  status: { type: String, enum: ["created", "failed", "cancelled", "paid"], default: "created" },
  grantedUntil: Date,
}, { timestamps: true }));
