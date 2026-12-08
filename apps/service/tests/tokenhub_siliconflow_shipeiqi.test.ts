import assert from "node:assert/strict";
import test from "node:test";
import { shipei_tokenhub_edu } from "../src/adapters/tencent_tokenhub/tokenhub_edu_shipeiqi.js";
import { shipei_siliconflow_moxing } from "../src/adapters/siliconflow/siliconflow_edu_shipeiqi.js";

test("TokenHub 同时映射运行中免费额度和可开启免费体验模型",()=>{
  const records=shipei_tokenhub_edu([{Response:{EndpointList:[
    {ModelId:"deepseek-v4-flash",ModelName:"DeepSeek V4 Flash",EndpointId:"ep-1",Status:"RUNNING",RPM:60,TPM:1000000,ChargeTypes:["FREE"],FreeQuota:{Total:1000000,Remaining:931723}},
    {ModelId:"glm-5.2",ModelName:"GLM 5.2",Status:"NOT_STARTED",CanFreeTrial:true,FreeQuota:null},
  ]}}],"2026-07-21T00:00:00.000Z");
  const active=records.find((item)=>item.modelId==="deepseek-v4-flash");const claimable=records.find((item)=>item.modelId==="glm-5.2");
  assert.equal(active?.remaining,931723);assert.equal(active?.rpmLimit,60);assert.equal(active?.tpmLimit,1000000);assert.equal(active?.routeEligible,true);
  assert.equal(claimable?.trialState,"claimable");assert.equal(claimable?.routeEligible,false);assert.equal(claimable?.remaining,null);
});

test("TokenHub 解析真实接口中的 ChargeDetail JSON 字符串",()=>{
  const records=shipei_tokenhub_edu([{Response:{ModelEndpointSet:[{
    ModelId:"deepseek-v4-flash",ModelName:"DeepSeek-V4-Flash",EndpointId:"deepseek-v4-flash",Status:"ACTIVE",ServiceType:"TEXT_GENERATION",
    ChargeType:"FREE",PaymentEnabled:false,FreeTrialAvailable:true,FreeTrialClaimed:true,RPM:60,TPM:1000000,
    ChargeDetail:JSON.stringify({FreeQuota:{TotalQuota:1000000,UsedQuota:68277,UsagePercent:6,ExpireTime:"2027-05-30T10:31:26Z"}}),AvailableActions:["EnablePostPaid"],
  }]}}],"2026-07-21T00:00:00.000Z");
  assert.equal(records.length,1);assert.equal(records[0]?.total,1000000);assert.equal(records[0]?.remaining,931723);assert.equal(records[0]?.trialState,"active");assert.equal(records[0]?.routeEligible,true);assert.equal(records[0]?.expiresAt,"2027-05-30T10:31:26Z");
});

test("硅基流动把零价格限免识别为速率型免费而不是伪造 Token 总额",()=>{
  const records=shipei_siliconflow_moxing([{data:[{id:"tencent/Hunyuan-MT-7B",display_name:"Hunyuan MT",input_price:0,output_price:0,limited_free:true,rate_limit:{RPM:1000,TPM:80000},available:true}]}]);
  assert.equal(records.length,1);assert.equal(records[0]?.priceStatus,"limited_free");assert.equal(records[0]?.freeAccess,true);assert.equal(records[0]?.total,null);assert.equal(records[0]?.remaining,null);assert.equal(records[0]?.rpmLimit,1000);assert.equal(records[0]?.tpmLimit,80000);
});
