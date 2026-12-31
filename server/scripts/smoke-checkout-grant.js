// Exercises real MongoDB writes with a simulated captured payment on a temporary account.
require("dotenv").config({path:require("node:path").join(__dirname,"../.env"),quiet:true});
const mongoose=require("mongoose");
const crypto=require("node:crypto");
const express=require("express");
const User=require("../models/User");
const Order=require("../models/CheckoutOrder");
const {resolveAtlasUri}=require("../localMongoDns");
const checkoutRoutes=require("../checkoutRoutes");
async function main(){
  if(!process.env.MONGO_URI)throw Error("Database configuration missing.");
  try{await mongoose.connect(process.env.MONGO_URI,{serverSelectionTimeoutMS:10000});}
  catch(e){if(!process.env.MONGO_URI.startsWith("mongodb+srv://"))throw e;
    await mongoose.connect(await resolveAtlasUri(process.env.MONGO_URI),{serverSelectionTimeoutMS:10000});}
  let user,server;
  try{
    user=await User.create({name:"Temporary grant test",email:"grant-test-"+crypto.randomUUID()+"@example.com",password:crypto.randomBytes(32).toString("hex")});
    const suffix=crypto.randomBytes(12).toString("hex"),orderId="order_"+suffix,paymentId="pay_"+suffix;
    const app=express();
    app.use(express.json({verify:(req,_res,buf)=>{req.rawBody=Buffer.from(buf);}}));
    process.env.RAZORPAY_KEY_ID="rzp_test_mock";process.env.RAZORPAY_KEY_SECRET="local-smoke-secret";
    process.env.RAZORPAY_WEBHOOK_SECRET="local-webhook-secret";process.env.NODE_ENV="test";
    checkoutRoutes(app,(req,_res,next)=>{req.user={userId:user._id};next();},{
      provider:{orders:{create:async()=>({id:orderId})},payments:{fetch:async()=>({
        id:paymentId,order_id:orderId,amount:25900,currency:"INR",status:"captured",captured:true})}}
    });
    server=app.listen(0,"127.0.0.1");await new Promise(resolve=>server.once("listening",resolve));
    const base="http://127.0.0.1:"+server.address().port;
    const sign=(data,key)=>crypto.createHmac("sha256",key).update(data).digest("hex");
    const post=(path,body,headers={})=>fetch(base+path,{method:"POST",headers:{"Content-Type":"application/json",...headers},body});
    const created=await post("/api/checkout/order","{}");if(created.status!==200)throw Error("Order failed.");
    const body=JSON.stringify({orderId,paymentId,signature:sign(orderId+"|"+paymentId,"local-smoke-secret")});
    const raw=JSON.stringify({event:"payment.captured",payload:{payment:{entity:{id:paymentId,order_id:orderId}}}});
    const responses=await Promise.all([post("/api/checkout/verify",body),post("/api/checkout/webhook",raw,{"x-razorpay-signature":sign(raw,"local-webhook-secret")})]);
    if(responses.some(r=>r.status!==200))throw Error("Verification failed.");
    const saved=await User.findById(user._id).select("+razorpayTestOrders").lean();
    const order=await Order.findOne({orderId}).lean();
    if(saved.razorpayTestCredits!==Number(process.env.RAZORPAY_TEST_PLAN_CREDITS||10) ||
      saved.razorpayTestOrders.length!==1||order.status!=="paid")throw Error("Duplicate or missing grant.");
    console.log("MongoDB captured-payment simulation and concurrent webhook deduplication passed.");
  }finally{
    if(server)await new Promise(resolve=>server.close(resolve));
    if(user){await Order.deleteMany({userId:user._id});await User.deleteOne({_id:user._id,email:user.email});}
    await mongoose.disconnect();
  }
}
main().catch(()=>{console.error("MongoDB grant smoke test failed.");process.exitCode=1;});
