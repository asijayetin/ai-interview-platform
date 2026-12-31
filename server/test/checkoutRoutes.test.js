const test=require("node:test");
const assert=require("node:assert/strict");
const crypto=require("node:crypto");
const checkoutRoutes=require("../checkoutRoutes");

function fixture(){
  const handlers={},orders=new Map(),grants=new Set();
  const user={_id:"user1",name:"Test User",email:"test@example.com",razorpayTestCredits:0};
  const query=value=>({select(){return this;},lean(){return Promise.resolve(value);},
    then(resolve,reject){return Promise.resolve(value).then(resolve,reject);}});
  const Order={
    create:async row=>{const o={...row,_id:row.orderId,status:"created"};orders.set(row.orderId,o);return o;},
    findOne:filter=>query([...orders.values()].find(o=>Object.entries(filter).every(([k,v])=>o[k]===v))),
    updateOne:async (filter,update)=>{for(const o of orders.values())if(Object.entries(filter).every(([k,v])=>o[k]===v))Object.assign(o,update.$set);},
    exists:async ({orderId})=>orders.has(orderId)
  };
  const User={
    findById:()=>query(user),
    findOneAndUpdate:filter=>{
      const id=[...orders.keys()].find(k=>!grants.has(k));
      if(!id||!filter.razorpayTestOrders.$ne.includes(id))return query(null);
      grants.add(id);user.razorpayTestCredits+=orders.get(id).credits;
      user.razorpayTestAccessUntil=new Date(Date.now()+30*86400000);
      return query(user);
    },
    findOne:()=>query(user)
  };
  const provider={orders:{create:async()=>({id:"order_1"})},
    payments:{fetch:async()=>({id:"pay_1",order_id:"order_1",amount:25900,currency:"INR",status:"captured",captured:true})}};
  const app={get:(path,...f)=>handlers[path]=f.at(-1),post:(path,...f)=>handlers[path]=f.at(-1)};
  checkoutRoutes(app,()=>{}, {Order,User,provider});
  const call=async(path,body={},rawBody,signature)=>{
    const result={code:200};const res={status(c){result.code=c;return this;},json(d){result.data=d;return this;},
      sendStatus(c){result.code=c;return this;},set(){return this;}};
    await handlers[path]({user:{userId:"user1"},body,rawBody,get:()=>signature},res);return result;
  };
  return {call,user,orders,grants};
}
test("order, signature verification, replay and webhook use one grant",async()=>{
  const old={...process.env};
  Object.assign(process.env,{RAZORPAY_KEY_ID:"rzp_test_mock",RAZORPAY_KEY_SECRET:"mock-secret",
    RAZORPAY_WEBHOOK_SECRET:"webhook-secret",NODE_ENV:"test"});
  try{
    const f=fixture(),sign=(data,key)=>crypto.createHmac("sha256",key).update(data).digest("hex");
    const order=await f.call("/api/checkout/order",{amount:1});
    assert.equal(order.data.amount,25900);assert.equal(order.data.prefill.email,"test@example.com");
    assert.equal((await f.call("/api/checkout/verify",{orderId:"order_1",paymentId:"pay_1",signature:"bad"})).code,400);
    const body={orderId:"order_1",paymentId:"pay_1",signature:sign("order_1|pay_1","mock-secret")};
    assert.equal((await f.call("/api/checkout/verify",body)).code,200);
    const raw=Buffer.from(JSON.stringify({event:"payment.captured",payload:{payment:{entity:{id:"pay_1",order_id:"order_1"}}}}));
    assert.equal((await f.call("/api/checkout/webhook",{},raw,"bad")).code,400);
    assert.equal((await f.call("/api/checkout/webhook",{},raw,sign(raw,"webhook-secret"))).code,200);
    assert.equal(f.user.razorpayTestCredits,Number(process.env.RAZORPAY_TEST_PLAN_CREDITS||10));
    assert.equal(f.orders.get("order_1").status,"paid");
  }finally{for(const k of Object.keys(process.env))if(!(k in old))delete process.env[k];Object.assign(process.env,old);}
});
