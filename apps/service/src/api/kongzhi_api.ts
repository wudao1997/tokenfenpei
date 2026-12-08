import type { FastifyInstance } from "fastify";
import { yanzheng_kongzhi_lingpai } from "../fuwu_kongzhi.js";
import { jilu_rizhi } from "../rizhi.js";

export async function zhuce_kongzhi_api(app: FastifyInstance) {
  app.post("/api/v1/system/shutdown", async (request, reply) => {
    const token = request.headers["x-token-manager-control"];
    if (!yanzheng_kongzhi_lingpai(typeof token === "string" ? token : undefined)) return reply.code(401).send({ error: "控制令牌无效" });
    jilu_rizhi("info", "service", "收到本机可视化控制器的停止请求");
    setTimeout(() => process.kill(process.pid, "SIGTERM"), 250);
    return { ok: true, message: "服务正在安全停止" };
  });
}
