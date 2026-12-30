const mongoose = require("mongoose");
module.exports = mongoose.model("CheckoutOrder", new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  orderId: { type: String, required: true, unique: true },
  paymentId: { type: String, default: "" },
  amount: { type: Number, required: true },
  currency: { type: String, default: "INR" },
  status: { type: String, enum: ["created", "paid"], default: "created" },
  grantedUntil: Date,
}, { timestamps: true }));
