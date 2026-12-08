import type { FastifyInstance } from "fastify";
import { chaxun_linshi_wenjian, qingli_linshi_wenjian } from "../linshi_wenjian.js";
import { jilu_rizhi } from "../rizhi.js";
import { baocun_zidong_qingli_peizhi, chaxun_zidong_qingli_peizhi, qidong_zidong_qingli } from "../zidong_qingli.js";

export async function zhuce_qingli_api(app: FastifyInstance) {
  app.get("/api/v1/maintenance/temp-files", async () => ({
    items: await chaxun_linshi_wenjian(),
    automaticCleanup: chaxun_zidong_qingli_peizhi(),
  }));

  app.put<{ Body: { enabled?: boolean; intervalHours?: number; targetIds?: string[] } }>("/api/v1/maintenance/automatic-cleanup", async (request, reply) => {
    try {
      const current = chaxun_zidong_qingli_peizhi();
      const config = baocun_zidong_qingli_peizhi(
        request.body?.enabled ?? current.enabled,
        request.body?.intervalHours ?? current.intervalHours,
        request.body?.targetIds ?? current.targetIds,
      );
      qidong_zidong_qingli();
      jilu_rizhi("info", "automatic-cleanup", "自动清理计划已更新", {
        enabled: config.enabled, intervalHours: config.intervalHours, targetIds: config.targetIds,
      });
      return { ok: true, automaticCleanup: config };
    } catch (error) {
      return reply.code(400).send({ message: error instanceof Error ? error.message : "自动清理配置无效" });
    }
  });

  app.post<{ Body: { ids?: string[]; confirm?: boolean } }>("/api/v1/maintenance/temp-files/cleanup", async (request, reply) => {
    if (request.body?.confirm !== true) return reply.code(400).send({ error: "清理操作需要明确确认" });
    const items = await qingli_linshi_wenjian(request.body.ids ?? []);
    jilu_rizhi("info", "maintenance", "用户完成临时文件清理", { ids: request.body.ids ?? [] });
    return { ok: true, items };
  });
}
