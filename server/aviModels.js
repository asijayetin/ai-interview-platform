const mongoose = require("mongoose");
const message = new mongoose.Schema({
  role: { type: String, enum: ["user", "assistant"], required: true },
  content: { type: String, required: true, maxlength: 16000 },
  createdAt: { type: Date, default: Date.now }
}, { _id: false });
const conversation = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  title: { type: String, maxlength: 100, default: "New conversation" },
  messages: [message]
}, { timestamps: true });
const categories = ["Bug Report","Account and Login Issue","Interview Issue","Compiler and Coding Issue",
  "Assessment Issue","Incorrect Question or Answer","Resume Analysis Issue","Payment and Subscription Issue",
  "Performance Issue","UI and Layout Issue","Feature Request","Other"];
const statuses = ["Open","In Review","Resolved","Closed"];
const ticket = new mongoose.Schema({
  reference: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, index: true },
  name: { type: String, required: true, maxlength: 100 },
  email: { type: String, required: true, maxlength: 254 },
  category: { type: String, enum: categories, required: true },
  subject: { type: String, required: true, maxlength: 150 },
  description: { type: String, required: true, maxlength: 6000 },
  diagnostic: mongoose.Schema.Types.Mixed,
  attachment: { type: mongoose.Schema.Types.Mixed, select: false },
  hasAttachment: { type: Boolean, default: false },
  status: { type: String, enum: statuses, default: "Open" },
  notification: { type: String, enum: ["pending","sent","failed"], default: "pending" },
  replies: [{ text: { type: String, maxlength: 4000 }, createdAt: { type: Date, default: Date.now } }],
  notes: [{ text: { type: String, maxlength: 4000 }, createdAt: { type: Date, default: Date.now } }]
}, { timestamps: true });
module.exports = { AviConversation: mongoose.model("AviConversation", conversation),
  SupportTicket: mongoose.model("SupportTicket", ticket), categories, statuses };
