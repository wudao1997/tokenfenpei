import type { FastifyInstance } from "fastify";
import { yanzheng_yingyong_miyao } from "../yingyong_guanli.js";
import { zhuanfa_openai_duihua } from "../moxing_wangguan.js";
import { XUNI_MOXING_LIEBIAO } from "../moxing_wangguan_peizhi.js";
import { chaxun_wangguan_guzhang } from "../moxing_wangguan_guzhang.js";

const activeRequests = new Map<string, number>();

function yanzheng(authorization: string | undefined) {
  return yanzheng_yingyong_miyao((authorization ?? "").replace(/^Bearer\s+/i, ""));
}

export async function zhuce_moxing_wangguan_api(app: FastifyInstance) {
  app.get("/v1/models", async (request, reply) => {
    if (!yanzheng(request.headers.authorization)) return reply.code(401).send({ error: { message: "应用调用密钥无效", type: "authentication_error", code: "INVALID_API_KEY" } });
    return { object: "list", data: XUNI_MOXING_LIEBIAO.map((item) => ({ id: item.id, object: "model", created: 0, owned_by: "token-quota-manager" })) };
  });
  app.post<{ Body: Record<string, unknown> }>("/v1/chat/completions", async (request, reply) => {
    const client = yanzheng(request.headers.authorization);
    if (!client) return reply.code(401).send({ error: { message: "应用调用密钥无效", type: "authentication_error", code: "INVALID_API_KEY" } });
    if (!Array.isArray(request.body?.messages)) return reply.code(400).send({ error: { message: "messages 必须是数组", type: "invalid_request_error", code: "INVALID_MESSAGES" } });
    const active = activeRequests.get(client.id) ?? 0;
    if (active >= client.maxConcurrency) return reply.code(429).send({ error: { message: `该应用并发已达到上限 ${client.maxConcurrency}`, type: "rate_limit_error", code: "APP_CONCURRENCY_LIMIT" } });
    activeRequests.set(client.id, active + 1);
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      const current = activeRequests.get(client.id) ?? 1;
      if (current <= 1) activeRequests.delete(client.id); else activeRequests.set(client.id, current - 1);
    };
    reply.raw.once("finish", release);
    reply.raw.once("close", release);
    try { return await zhuanfa_openai_duihua(client.id, request.body, reply); }
    catch (error) { release(); throw error; }
  });
  app.get("/api/v1/model-gateway", async () => ({
    baseUrl: "http://127.0.0.1:43120/v1",
    models: XUNI_MOXING_LIEBIAO,
    cooldowns: chaxun_wangguan_guzhang(),
    activeApplications: [...activeRequests.entries()].map(([appId, requests]) => ({ appId, requests })),
    paidProtection: "付费默认禁止；未配置完整价格策略时即使应用授权也安全停止",
  }));
}
