const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    candidateProfile: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    acceptedPolicyVersion: { type: String, default: "" },
    policyAcceptedAt: { type: Date, default: null },
    onboardingStage: { type: String, enum: ["", "email", "role", "interviewer", "complete"], default: "" },

    passwordResetHash: { type: String, default: '', select: false },
    passwordResetExpires: { type: Date, default: null, select: false },
    passwordResetSentAt: { type: Date, default: null, select: false },
    passwordChangedAt: { type: Date, default: null, select: false },
    passwordVersion: { type: Number, default: 0, select: false },

    googleId: {
      type: String,
      default: "",
      trim: true,
    },

    phone: {
      type: String,
      default: "",
      trim: true,
    },

    emailVerified: {
      type: Boolean,
      default: false,
    },
    verificationLoginCount: { type: Number, default: 0 },

    phoneVerified: {
      type: Boolean,
      default: false,
    },

    emailOtpHash: {
      type: String,
      default: "",
    },

    emailOtpExpires: {
      type: Date,
      default: null,
    },

    emailOtpSentAt: {
      type: Date,
      default: null,
    },
    deletionOtpHash: { type: String, default: "", select: false },
    deletionOtpExpires: { type: Date, default: null, select: false },
    deletionOtpSentAt: { type: Date, default: null, select: false },
    deletionOtpAttempts: { type: Number, default: 0, select: false },
    deletionProofHash: { type: String, default: "", select: false },
    deletionProofExpires: { type: Date, default: null, select: false },

    phoneOtpHash: {
      type: String,
      default: "",
    },

    phoneOtpExpires: {
      type: Date,
      default: null,
    },

    phoneOtpSentAt: {
      type: Date,
      default: null,
    },

    studyPlanAccessUntil: {
      type: Date,
      default: null,
    },
    // Test entitlements are isolated from manually approved paid access.
    razorpayTestAccessUntil: { type: Date, default: null },
    razorpayTestCredits: { type: Number, default: 0 },
    razorpayTestOrders: { type: [String], default: [], select: false },
    razorpayTestUsedInterviews: { type: [String], default: [], select: false },

    studyPlanLanguage: {
      type: String,
      enum: ["", "java", "cpp", "python", "javascript", "csharp"],
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

const User =
  mongoose.model("User", userSchema);

module.exports = User;
