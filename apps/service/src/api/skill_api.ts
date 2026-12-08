import fs from "node:fs";
import path from "node:path";
import type { FastifyInstance } from "fastify";
import { chaxun_skill_shengcheng_nengli, huoqu_skill_daochu_wenjian, shengcheng_token_guanli_skill, type SkillMubiao } from "../skill_shengcheng.js";
import { jilu_rizhi } from "../rizhi.js";

export async function zhuce_skill_api(app: FastifyInstance) {
  app.get("/api/v1/skills/generator", async () => chaxun_skill_shengcheng_nengli());

  app.post<{ Body: { target?: SkillMubiao } }>("/api/v1/skills/generate", async (request, reply) => {
    try {
      const result = shengcheng_token_guanli_skill(request.body?.target ?? "universal");
      jilu_rizhi("info", "skill-generator", "SKILL 包生成完成", { target: result.target, fileName: result.fileName, bytes: result.bytes });
      return { ok: true, result };
    } catch (error) {
      return reply.code(400).send({ message: error instanceof Error ? error.message : "SKILL 生成失败" });
    }
  });

  app.get<{ Params: { fileName: string } }>("/api/v1/skills/download/:fileName", async (request, reply) => {
    try {
      const filePath = huoqu_skill_daochu_wenjian(request.params.fileName);
      reply.header("Content-Type", "application/zip");
      reply.header("Content-Disposition", `attachment; filename="${path.basename(filePath)}"`);
      return reply.send(fs.createReadStream(filePath));
    } catch (error) {
      return reply.code(404).send({ message: error instanceof Error ? error.message : "SKILL 文件不存在" });
    }
  });
}
