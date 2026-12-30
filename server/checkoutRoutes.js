const crypto = require("crypto");
const { signatureMatches, testCheckoutEnabled } = require("./paymentSecurity");
const Order = require("./models/CheckoutOrder");
const User = require("./models/User");

module.exports = function checkoutRoutes(app, auth) {
  const id = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  const enabled = testCheckoutEnabled(id, secret, process.env.NODE_ENV, process.env.RAZORPAY_TEST_CHECKOUT_ENABLED);
  const amount = Number(process.env.RAZORPAY_STUDY_AMOUNT_PAISE || 25900);
  const validAmount = Number.isSafeInteger(amount) && amount >= 100 && amount <= 10000000;
  const provider = async (path, options = {}) => {
    const response = await fetch("https://api.razorpay.com/v1/" + path, {
      ...options, signal: AbortSignal.timeout(15000),
      headers: { Authorization: "Basic " + Buffer.from(id + ":" + secret).toString("base64"), "Content-Type": "application/json" },
    });
    if (!response.ok) throw new Error("Payment provider unavailable.");
    return response.json();
  };
  app.get("/api/checkout/status", auth, async (req, res) => {
    const payments = await Order.find({ userId: req.user.userId, status: "paid" }).sort({ createdAt: -1 }).limit(30).select("amount currency createdAt grantedUntil");
    res.json({ enabled: enabled && validAmount, amount: validAmount ? amount : null, currency: "INR", payments });
  });
  app.post("/api/checkout/order", auth, async (req, res) => {
    if (!enabled || !validAmount) return res.status(503).json({ message: "Razorpay test checkout is not configured." });
    try {
      const order = await provider("orders", { method: "POST", body: JSON.stringify({ amount, currency: "INR", receipt: crypto.randomBytes(12).toString("hex") }) });
      await Order.create({ userId: req.user.userId, orderId: order.id, amount, currency: "INR" });
      res.json({ orderId: order.id, amount, currency: "INR", keyId: id });
    } catch { res.status(502).json({ message: "Could not create a checkout order." }); }
  });
  async function grant(orderId, paymentId) {
    const payment = await provider("payments/" + encodeURIComponent(paymentId));
    const order = await Order.findOne({ orderId });
    if (!order || payment.order_id !== orderId || payment.amount !== order.amount || payment.currency !== order.currency || payment.status !== "captured") return false;
    // A fixed expiry makes retries idempotent, including concurrent webhook delivery.
    const until = new Date(order.createdAt.getTime() + 30 * 86400000);
    // Test payments never unlock production entitlements.
    if (process.env.NODE_ENV !== "production") {
      await User.updateOne({ _id: order.userId, $or: [{ studyPlanAccessUntil: null }, { studyPlanAccessUntil: { $lt: until } }] }, { $set: { studyPlanAccessUntil: until } });
    }
    await Order.updateOne({ _id: order._id }, { $set: { status: "paid", paymentId, grantedUntil: until } });
    return true;
  }
  app.post("/api/checkout/verify", auth, async (req, res) => {
    if (!enabled) return res.status(503).json({ message: "Checkout is unavailable." });
    const { orderId, paymentId, signature } = req.body || {};
    if (typeof orderId !== "string" || !/^order_[A-Za-z0-9]+$/.test(orderId) || typeof paymentId !== "string" || !/^pay_[A-Za-z0-9]+$/.test(paymentId) ||
        !signatureMatches(orderId + "|" + paymentId, signature, secret)) return res.status(400).json({ message: "Invalid payment signature." });
    try {
      if (!await Order.exists({ orderId, userId: req.user.userId })) return res.status(404).json({ message: "Order not found." });
      if (!await grant(orderId, paymentId)) return res.status(409).json({ message: "Payment is awaiting capture. Please retry shortly." });
      res.json({ message: "Test payment verified." });
    } catch { res.status(502).json({ message: "Payment verification is temporarily unavailable." }); }
  });
  // The webhook uses the exact raw body for signature verification.
  app.post("/api/checkout/webhook", async (req, res) => {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!enabled || !webhookSecret || !Buffer.isBuffer(req.rawBody) || !signatureMatches(req.rawBody, req.get("x-razorpay-signature"), webhookSecret)) return res.sendStatus(400);
    try {
      const event = JSON.parse(req.rawBody.toString("utf8"));
      const payment = event.payload?.payment?.entity;
      if (event.event === "payment.captured" && /^order_[A-Za-z0-9]+$/.test(payment?.order_id || "") && /^pay_[A-Za-z0-9]+$/.test(payment?.id || "")) await grant(payment.order_id, payment.id);
      res.sendStatus(200);
    } catch { res.sendStatus(500); }
  });
};
