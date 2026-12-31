const User=require("./models/User");
const {testCheckoutEnabled}=require("./paymentSecurity");

// Free interviews remain available. Consume a purchased test credit when present.
async function consumeTestCredit(userId,interviewId){
  if(!testCheckoutEnabled(process.env.RAZORPAY_KEY_ID,process.env.RAZORPAY_KEY_SECRET,
      process.env.NODE_ENV,process.env.RAZORPAY_TEST_CHECKOUT_ENABLED)) return;
  await User.updateOne({_id:userId,razorpayTestCredits:{$gt:0},razorpayTestAccessUntil:{$gt:new Date()},
    razorpayTestUsedInterviews:{$ne:String(interviewId)}},
    {$inc:{razorpayTestCredits:-1},$addToSet:{razorpayTestUsedInterviews:String(interviewId)}});
}
module.exports={consumeTestCredit};
