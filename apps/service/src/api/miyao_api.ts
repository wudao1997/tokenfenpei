import type { FastifyInstance } from "fastify";
import { baocun_pingtai_miyao, chaxun_pingtai_miyao, shanchu_pingtai_miyao, type PingtaiMiyaoBaocun } from "../pingtai_miyao.js";
import { jilu_rizhi } from "../rizhi.js";

export async function zhuce_miyao_api(app: FastifyInstance) {
  app.get<{ Params: { platformId: string } }>("/api/v1/platforms/:platformId/credentials", async (request) => ({ items: chaxun_pingtai_miyao(request.params.platformId) }));
  app.put<{ Params: { platformId: string }; Body: PingtaiMiyaoBaocun }>("/api/v1/platforms/:platformId/credentials/primary", async (request, reply) => {
    try {
      const credential = baocun_pingtai_miyao(request.params.platformId, request.body);
      jilu_rizhi("info", "credential-vault", "平台 API Key 已加密保存", { platformId: request.params.platformId, maskedKey: credential.maskedKey });
      return { ok: true, credential };
    } catch (error) {
      return reply.code(400).send({ message: error instanceof Error ? error.message : "API Key 保存失败" });
    }
  });
  app.delete<{ Params: { platformId: string } }>("/api/v1/platforms/:platformId/credentials/primary", async (request) => {
    const result = shanchu_pingtai_miyao(request.params.platformId);
    jilu_rizhi("warn", "credential-vault", "平台 API Key 已删除", { platformId: request.params.platformId });
    return { ok: true, ...result };
  });
}
