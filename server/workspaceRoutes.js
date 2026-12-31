const express = require("express");
const WorkspaceData = require("./models/WorkspaceData");
const auth = require("./middleware/authMiddleware");
const router = express.Router();
const writable = new Set(["personal-decks","resume-builder","jd-matcher","daily-practice","flashcards","assessments",
  "aptitude","communication","jobs","saved-jobs","applications","company-prep","career-profile",
  "star-stories","career-goals","learning-roadmap","leaderboard","notifications","preparation-progress"]);
router.use(auth);
router.get("/:feature", async (req, res) => {
  if (!writable.has(req.params.feature)) return res.status(404).json({ message: "Unknown workspace." });
  try {
    const doc = await WorkspaceData.findOne({ userId: req.user.userId, feature: req.params.feature }).lean();
    res.json({ data: doc?.data || {} });
  } catch { res.status(500).json({ message: "Could not load workspace." }); }
});
router.put("/:feature", async (req, res) => {
  if (!writable.has(req.params.feature)) return res.status(404).json({ message: "Unknown workspace." });
  const data = req.body?.data;
  if (!data || typeof data !== "object" || Array.isArray(data) || Buffer.byteLength(JSON.stringify(data)) > 150000)
    return res.status(400).json({ message: "Invalid workspace data." });
  try {
    await WorkspaceData.findOneAndUpdate({ userId: req.user.userId, feature: req.params.feature },
      { $set: { data } }, { upsert: true, new: true, setDefaultsOnInsert: true });
    res.json({ data });
  } catch { res.status(500).json({ message: "Could not save workspace." }); }
});
module.exports = router;
