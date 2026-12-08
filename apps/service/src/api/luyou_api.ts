import type { FastifyInstance } from "fastify";
import type { LuyouQingqiu } from "../leixing.js";
import { moni_luyou } from "../luyou_celue.js";

export async function zhuce_luyou_api(app: FastifyInstance) {
  app.post<{ Body: LuyouQingqiu }>("/api/v1/routing/simulate", async (request, reply) => {
    if (!request.body || !Array.isArray(request.body.candidates)) {
      return reply.code(400).send({ error: "请求缺少候选模型列表" });
    }
    return moni_luyou(request.body);
  });
}
