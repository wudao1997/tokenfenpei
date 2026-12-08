import type { FastifyInstance } from "fastify";
import { chaxun_yingyong, chuangjian_yingyong, gengxin_yingyong, lunhuan_yingyong_miyao, shanchu_yingyong, yanzheng_yingyong_miyao, type YingyongShuru } from "../yingyong_guanli.js";
import { xuanze_zhineng_luyou, type ZhinengLuyouShuru } from "../zhineng_luyou.js";
import { jilu_rizhi } from "../rizhi.js";
import { jilu_moxing_429, jilu_moxing_yongliang } from "../sulv_xianzhi.js";
import { chaxun_moxing_mianfei_anquan } from "../mianfei_anquan.js";

export async function zhuce_yingyong_api(app: FastifyInstance) {
  app.get("/api/v1/applications", async () => ({ items: chaxun_yingyong() }));
  app.post<{ Body: YingyongShuru }>("/api/v1/applications", async (request, reply) => {
    try { const result = chuangjian_yingyong(request.body); jilu_rizhi("info", "application", "外部应用已创建", { appId: result.app.id, allowPaid: result.app.allowPaid }); return { ok: true, ...result }; }
    catch (error) { return reply.code(400).send({ message: error instanceof Error ? error.message : "应用创建失败" }); }
  });
  app.put<{ Params: { appId: string }; Body: YingyongShuru }>("/api/v1/applications/:appId", async (request, reply) => {
    try { return { ok: true, app: gengxin_yingyong(request.params.appId, request.body) }; }
    catch (error) { return reply.code(400).send({ message: error instanceof Error ? error.message : "应用保存失败" }); }
  });
  app.post<{ Params: { appId: string } }>("/api/v1/applications/:appId/keys/rotate", async (request, reply) => {
    try { return { ok: true, ...lunhuan_yingyong_miyao(request.params.appId) }; }
    catch (error) { return reply.code(404).send({ message: error instanceof Error ? error.message : "应用不存在" }); }
  });
  app.delete<{ Params: { appId: string } }>("/api/v1/applications/:appId", async (request) => ({ ok: true, ...shanchu_yingyong(request.params.appId) }));
  app.post<{ Body: Omit<ZhinengLuyouShuru, "appId"> }>("/api/v1/routing/resolve", async (request, reply) => {
    const authorization = request.headers.authorization ?? "";
    const client = yanzheng_yingyong_miyao(authorization.replace(/^Bearer\s+/i, ""));
    if (!client) return reply.code(401).send({ message: "应用调用密钥无效" });
    try { return xuanze_zhineng_luyou({ ...request.body, appId: client.id }); }
    catch (error) { return reply.code(400).send({ message: error instanceof Error ? error.message : "路由选择失败" }); }
  });
  app.post<{Body:{platformId:string;modelId:string;inputTokens?:number;outputTokens?:number}}>("/api/v1/routing/usage",async(request,reply)=>{const client=yanzheng_yingyong_miyao((request.headers.authorization??"").replace(/^Bearer\s+/i,""));if(!client)return reply.code(401).send({message:"应用调用密钥无效"});return{ok:true,rate:jilu_moxing_yongliang(request.body.platformId,request.body.modelId,Number(request.body.inputTokens??0)+Number(request.body.outputTokens??0))};});
  app.post<{Body:{platformId:string;modelId:string;limitType?:string}}>("/api/v1/routing/rate-limit",async(request,reply)=>{const client=yanzheng_yingyong_miyao((request.headers.authorization??"").replace(/^Bearer\s+/i,""));if(!client)return reply.code(401).send({message:"应用调用密钥无效"});const result=jilu_moxing_429(request.body.platformId,request.body.modelId,request.body.limitType);jilu_rizhi("warn","rate-limit","模型触发速率限制并进入独立冷却",{platformId:request.body.platformId,modelId:request.body.modelId,limitType:request.body.limitType??"unknown",cooldownUntil:result.cooldownUntil});return{ok:true,...result};});
  app.get<{Querystring:{platformId?:string;modelId?:string;estimatedUnits?:string}}>("/api/v1/routing/model-safety",async(request,reply)=>{
    if(!request.query.platformId||!request.query.modelId)return reply.code(400).send({message:"platformId 和 modelId 必填"});
    return chaxun_moxing_mianfei_anquan(request.query.platformId,request.query.modelId,Number(request.query.estimatedUnits??1000));
  });
}
