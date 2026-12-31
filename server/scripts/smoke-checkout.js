// Opt-in integration smoke test. Creates one Razorpay TEST order and a temporary local user.
require("dotenv").config({path:require("node:path").join(__dirname,"../.env"),quiet:true});
const mongoose=require("mongoose");
const jwt=require("jsonwebtoken");
const crypto=require("node:crypto");
const User=require("../models/User");
const Order=require("../models/CheckoutOrder");
const {testCheckoutEnabled}=require("../paymentSecurity");
const {resolveAtlasUri}=require("../localMongoDns");
async function main(){
  if(!testCheckoutEnabled(process.env.RAZORPAY_KEY_ID,process.env.RAZORPAY_KEY_SECRET,"development","") ||
      !process.env.JWT_SECRET || !process.env.MONGO_URI)throw Error("Test configuration missing.");
  const base=process.env.CHECKOUT_SMOKE_URL||"http://127.0.0.1:5097";
  try{await mongoose.connect(process.env.MONGO_URI,{serverSelectionTimeoutMS:10000});}
  catch(e){if(!process.env.MONGO_URI.startsWith("mongodb+srv://"))throw e;
    await mongoose.connect(await resolveAtlasUri(process.env.MONGO_URI),{serverSelectionTimeoutMS:10000});}
  let user;
  try{
    user=await User.create({name:"Acevia checkout smoke test",email:"checkout-smoke-"+crypto.randomUUID()+"@example.com",
      password:crypto.randomBytes(32).toString("hex"),emailVerified:true});
    const token=jwt.sign({userId:user._id,passwordVersion:0},process.env.JWT_SECRET,{expiresIn:"5m"});
    const request=async(path,body)=>{
      const r=await fetch(base+path,{method:body?"POST":"GET",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
        ...(body?{body:JSON.stringify(body)}:{})});
      return {status:r.status,data:await r.json()};
    };
    const status=await request("/api/checkout/status");
    if(status.status!==200||!status.data.enabled)throw Error("Checkout status unavailable.");
    const order=await request("/api/checkout/order",{amount:1});
    if(order.status!==200||order.data.amount!==25900||!order.data.orderId||order.data.prefill.email!==user.email)
      throw Error("Test order creation failed.");
    const verify=await request("/api/checkout/verify",{orderId:order.data.orderId,paymentId:"pay_mock",signature:"0".repeat(64)});
    if(verify.status!==400)throw Error("Invalid signature was not rejected.");
    await fetch(base+"/api/checkout/cancel",{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
      body:JSON.stringify({orderId:order.data.orderId})});
    console.log("Test API status, real test order, profile prefill and invalid signature rejection passed.");
  }finally{
    if(user){await Order.deleteMany({userId:user._id});await User.deleteOne({_id:user._id,email:user.email});}
    await mongoose.disconnect();
  }
}
main().catch(()=>{console.error("Checkout smoke test failed. Check server and provider configuration.");process.exitCode=1;});
