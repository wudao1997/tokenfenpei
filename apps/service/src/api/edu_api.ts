import type { FastifyInstance } from "fastify";
import { buhuo_bailian_edu_xieyi } from "../adapters/aliyun_bailian/bailian_xieyi_buhuo.js";
import { dakai_pingtai_denglu, shiyong_yishouquan_huihua } from "../liulanqi_huihua.js";
import { jilu_rizhi } from "../rizhi.js";
import { baocun_bailian_edu, baocun_fangzhou_edu, baocun_kuozhan_moxing_edu, chaxun_moxing_edu } from "../edu_fuwu.js";
import { buhuo_fangzhou_edu_xieyi } from "../adapters/volcengine_ark/fangzhou_xieyi_buhuo.js";
import { buhuo_tokenhub_edu_xieyi } from "../adapters/tencent_tokenhub/tokenhub_xieyi_buhuo.js";
import { buhuo_siliconflow_edu_xieyi } from "../adapters/siliconflow/siliconflow_xieyi_buhuo.js";

export async function zhuce_edu_api(app: FastifyInstance) {
  app.get<{ Querystring: { category?: string; search?: string; platformId?: string } }>("/api/v1/quotas/models", async (request) => {
    return chaxun_moxing_edu(request.query.category, request.query.search, request.query.platformId);
  });

  app.post("/api/v1/platforms/aliyun-bailian/quota/capture", async (_request, reply) => {
    try {
      // 服务重启后内存上下文会消失，但持久浏览器资料仍在；同步时自动重新挂载已保存会话。
      const session = await dakai_pingtai_denglu(
        "aliyun-bailian",
        "aliyun-bailian-primary",
        "https://bailian.console.aliyun.com/?tab=costing-balance",
      );
      if (!session.connected) {
        return reply.code(409).send({ error: "BROWSER_SESSION_LOGIN_REQUIRED", message: "百炼会话已失效，请在刚打开的窗口完成登录后再次同步。" });
      }
      const result = await shiyong_yishouquan_huihua("aliyun-bailian", "aliyun-bailian-primary", buhuo_bailian_edu_xieyi);
      baocun_bailian_edu(result.records, result.capturedCategories);
      jilu_rizhi("info", "bailian-quota", "百炼免费额度协议脱敏采集完成", { responseCount: result.responseCount, fileName: result.fileName });
      return { ok: true, fileName: result.fileName, responseCount: result.responseCount, capturedCategories: result.capturedCategories, modelCount: result.records.length, candidates: result.candidates };
    } catch (error) {
      if (error instanceof Error && error.message === "BROWSER_SESSION_NOT_ACTIVE") {
        return reply.code(409).send({ error: "BROWSER_SESSION_NOT_ACTIVE", message: "请先连接阿里云百炼账号，再同步模型额度。" });
      }
      throw error;
    }
  });

  app.post("/api/v1/platforms/volcengine-ark/quota/capture", async (_request, reply) => {
    const accountId = "volcengine-ark-primary";
    const targetUrl = "https://console.volcengine.com/ark/region:cn-beijing/openManagement?LLM=%7B%7D&advancedActiveKey=model";
    const session = await dakai_pingtai_denglu("volcengine-ark", accountId, targetUrl);
    if (!session.connected) return reply.code(409).send({ error: "BROWSER_SESSION_LOGIN_REQUIRED", message: "方舟会话已失效，请在刚打开的窗口完成登录后再次同步。" });
    const result = await shiyong_yishouquan_huihua("volcengine-ark", accountId, buhuo_fangzhou_edu_xieyi);
    baocun_fangzhou_edu(result.records, ["text", "speech", "vision", "embedding", "routing"], result.reportedTotals);
    jilu_rizhi("info", "fangzhou-quota", "方舟额度协议脱敏候选采集完成", { responseCount: result.responseCount, fileName: result.fileName });
    return { ok: true, fileName: result.fileName, responseCount: result.responseCount, modelCount: result.records.length, reportedTotals: result.reportedTotals, candidates: result.candidates };
  });

  app.post("/api/v1/platforms/tencent-hunyuan/quota/capture", async (_request, reply) => {
    const platformId="tencent-hunyuan",accountId="tencent-hunyuan-primary",targetUrl="https://console.cloud.tencent.com/tokenhub/inference?serviceType=";
    const session=await dakai_pingtai_denglu(platformId,accountId,targetUrl);
    if(!session.connected)return reply.code(409).send({error:"BROWSER_SESSION_LOGIN_REQUIRED",message:"TokenHub 会话已失效，请在刚打开的窗口完成登录后再次同步。"});
    const result=await shiyong_yishouquan_huihua(platformId,accountId,buhuo_tokenhub_edu_xieyi);
    baocun_kuozhan_moxing_edu(platformId,accountId,result.records,["text","vision","multimodal","embedding"]);
    jilu_rizhi("info","tokenhub-quota","TokenHub 在线推理额度脱敏采集完成",{responseCount:result.responseCount,modelCount:result.records.length,fileName:result.fileName});
    return{ok:true,fileName:result.fileName,responseCount:result.responseCount,modelCount:result.records.length,candidates:result.candidates};
  });

  app.post("/api/v1/platforms/siliconflow/quota/capture", async (_request, reply) => {
    const platformId="siliconflow",accountId="siliconflow-primary",targetUrl="https://cloud.siliconflow.cn/me/models";
    const session=await dakai_pingtai_denglu(platformId,accountId,targetUrl);
    if(!session.connected)return reply.code(409).send({error:"BROWSER_SESSION_LOGIN_REQUIRED",message:"硅基流动会话已失效，请在刚打开的窗口完成登录后再次同步。"});
    const result=await shiyong_yishouquan_huihua(platformId,accountId,buhuo_siliconflow_edu_xieyi);
    baocun_kuozhan_moxing_edu(platformId,accountId,result.records,["text","vision","multimodal","speech","embedding","routing"]);
    jilu_rizhi("info","siliconflow-rate-limit","硅基流动限免与速率信息脱敏采集完成",{responseCount:result.responseCount,modelCount:result.records.length,fileName:result.fileName});
    return{ok:true,fileName:result.fileName,responseCount:result.responseCount,domModelCount:result.domModelCount,modelCount:result.records.length,candidates:result.candidates};
  });
}
