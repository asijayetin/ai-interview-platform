const crypto = require("node:crypto");
const Razorpay = require("razorpay");
const { signatureMatches, testCheckoutEnabled } = require("./paymentSecurity");
const Order = require("./models/CheckoutOrder");
const User = require("./models/User");

module.exports = function checkoutRoutes(app, auth, dependencies = {}) {
  const id = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  const enabled = testCheckoutEnabled(id, secret, process.env.NODE_ENV, process.env.RAZORPAY_TEST_CHECKOUT_ENABLED);
  // Existing published price. Never accept an amount or credit count from the browser.
  const amount = 25900;
  const credits = Number(process.env.RAZORPAY_TEST_PLAN_CREDITS || 10);
  const configured = enabled && Number.isSafeInteger(credits) && credits > 0 && credits <= 1000;
  const provider = configured ? dependencies.provider || new Razorpay({ key_id: id, key_secret: secret }) : null;
  const OrderStore = dependencies.Order || Order;
  const UserStore = dependencies.User || User;
  const validOrder = value => typeof value === "string" && /^order_[A-Za-z0-9]+$/.test(value);
  const validPayment = value => typeof value === "string" && /^pay_[A-Za-z0-9]+$/.test(value);

  app.get("/api/checkout/status", auth, async (req, res) => {
    try {
      const [payments, user] = await Promise.all([
        OrderStore.find({ userId: req.user.userId }).sort({ createdAt: -1 }).limit(50).lean(),
        UserStore.findById(req.user.userId).select("name email razorpayTestCredits razorpayTestAccessUntil").lean()
      ]);
      if (!user) return res.sendStatus(401);
      res.set("Cache-Control", "private, no-store").json({
        enabled: configured, amount, currency: "INR", credits,
        balance: user.razorpayTestAccessUntil > new Date() ? user.razorpayTestCredits || 0 : 0, accessUntil: user.razorpayTestAccessUntil || null,
        payments: payments.map(p => ({ orderId:p.orderId, paymentId:p.paymentId, status:p.status,
          amount:p.amount, currency:p.currency, createdAt:p.createdAt, grantedUntil:p.grantedUntil }))
      });
    } catch { res.status(500).json({ message: "Could not load payment history." }); }
  });

  app.post("/api/checkout/order", auth, async (req, res) => {
    if (!configured) return res.status(503).json({ message: "Razorpay test checkout is not configured." });
    try {
      const user = await UserStore.findById(req.user.userId).select("name email").lean();
      if (!user) return res.sendStatus(401);
      const order = await provider.orders.create({ amount, currency:"INR", receipt:crypto.randomBytes(12).toString("hex") });
      await OrderStore.create({ userId:user._id, orderId:order.id, amount, currency:"INR", credits });
      res.json({ orderId:order.id, amount, currency:"INR", keyId:id, prefill:{ name:user.name, email:user.email } });
    } catch { res.status(502).json({ message: "Could not create a checkout order." }); }
  });

  async function grant(orderId, paymentId) {
    if (!validOrder(orderId) || !validPayment(paymentId)) return false;
    const order = await OrderStore.findOne({ orderId });
    if (!order) return false;
    const payment = await provider.payments.fetch(paymentId);
    if (payment.id !== paymentId || payment.order_id !== orderId || payment.amount !== order.amount ||
        payment.currency !== order.currency || payment.status !== "captured" || payment.captured !== true) return false;
    // One atomic user update makes callback and webhook retries safe, including across processes.
    const now = new Date();
    let user = await UserStore.findOneAndUpdate(
      { _id:order.userId, razorpayTestOrders:{ $ne:orderId } },
      [{ $set:{
        razorpayTestCredits:{ $add:[{ $cond:[{ $gt:["$razorpayTestAccessUntil",now] },{ $ifNull:["$razorpayTestCredits",0] },0] },order.credits || credits] },
        razorpayTestOrders:{ $concatArrays:[{ $ifNull:["$razorpayTestOrders",[]] },[orderId]] },
        razorpayTestAccessUntil:{ $add:[{ $max:[{ $ifNull:["$razorpayTestAccessUntil",now] },now] },30*86400000] }
      }}], { new:true, updatePipeline:true }
    ).select("razorpayTestAccessUntil +razorpayTestOrders");
    if (!user) user = await UserStore.findOne({ _id:order.userId, razorpayTestOrders:orderId })
      .select("razorpayTestAccessUntil +razorpayTestOrders");
    if (!user) return false;
    await OrderStore.updateOne({ _id:order._id }, { $set:{ status:"paid", paymentId, grantedUntil:user.razorpayTestAccessUntil } });
    return true;
  }

  app.post("/api/checkout/verify", auth, async (req, res) => {
    if (!configured) return res.status(503).json({ message: "Checkout is unavailable." });
    const { orderId, paymentId, signature } = req.body || {};
    if (!validOrder(orderId) || !validPayment(paymentId)) return res.status(400).json({ message:"Invalid payment details." });
    try {
      const order = await OrderStore.findOne({ orderId, userId:req.user.userId }).select("orderId");
      if (!order) return res.status(404).json({ message:"Order not found." });
      if (!signatureMatches(order.orderId + "|" + paymentId, signature, secret))
        return res.status(400).json({ message:"Invalid payment signature." });
      if (!await grant(order.orderId, paymentId))
        return res.status(409).json({ message:"Payment is awaiting capture. Please retry shortly." });
      res.json({ message:"Test payment verified." });
    } catch { res.status(502).json({ message:"Payment verification is temporarily unavailable." }); }
  });

  app.post("/api/checkout/cancel", auth, async (req, res) => {
    if (!configured || !validOrder(req.body?.orderId)) return res.sendStatus(400);
    await OrderStore.updateOne({ orderId:req.body.orderId, userId:req.user.userId, status:"created" }, { $set:{ status:"cancelled" } });
    res.sendStatus(204);
  });

  app.post("/api/checkout/webhook", async (req, res) => {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!configured || !webhookSecret || !Buffer.isBuffer(req.rawBody) ||
        !signatureMatches(req.rawBody, req.get("x-razorpay-signature"), webhookSecret)) return res.sendStatus(400);
    try {
      const event = JSON.parse(req.rawBody.toString("utf8"));
      const payment = event.payload?.payment?.entity;
      if (event.event === "payment.captured" && validOrder(payment?.order_id) && validPayment(payment?.id)) {
        const known = await OrderStore.exists({ orderId:payment.order_id });
        if (known && !await grant(payment.order_id, payment.id)) return res.sendStatus(503);
      } else if (event.event === "payment.failed" && validOrder(payment?.order_id)) {
        await OrderStore.updateOne({ orderId:payment.order_id, status:"created" }, { $set:{ status:"failed" } });
      }
      res.sendStatus(200);
    } catch { res.sendStatus(500); }
  });
};
