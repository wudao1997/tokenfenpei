import Fastify, { type FastifyError } from "fastify";
import fastifyStatic from "@fastify/static";
import fs from "node:fs";
import path from "node:path";
import { WEB_CHANWU_MULU } from "./lujing.js";
import { zhuce_jiankang_api } from "./api/jiankang_api.js";
import { zhuce_zonglan_api } from "./api/zonglan_api.js";
import { zhuce_pingtai_api } from "./api/pingtai_api.js";
import { zhuce_luyou_api } from "./api/luyou_api.js";
import { zhuce_qingli_api } from "./api/qingli_api.js";
import { zhuce_rizhi_api } from "./api/rizhi_api.js";
import { zhuce_kongzhi_api } from "./api/kongzhi_api.js";
import { zhuce_edu_api } from "./api/edu_api.js";
import { zhuce_skill_api } from "./api/skill_api.js";
import { zhuce_miyao_api } from "./api/miyao_api.js";
import { zhuce_yingyong_api } from "./api/yingyong_api.js";
import { zhuce_quanpingtai_shuaxin_api } from "./api/quanpingtai_shuaxin_api.js";
import { zhuce_zhipu_denglu_api } from "./api/zhipu_denglu_api.js";
import { zhuce_moxing_wangguan_api } from "./api/moxing_wangguan_api.js";
import { jilu_rizhi } from "./rizhi.js";

const YUNXU_LAIYUAN = new Set(["http://127.0.0.1:43120", "http://127.0.0.1:43121", "http://localhost:43120", "http://localhost:43121"]);

export async function chuangjian_fuwu() {
  const app = Fastify({ logger: false, bodyLimit: 1_048_576 });

  app.addHook("onRequest", async (request, reply) => {
    const hostname = request.hostname.toLowerCase();
    if (hostname !== "127.0.0.1" && hostname !== "localhost") {
      return reply.code(403).send({ error: "首版只允许本机访问" });
    }
    const origin = request.headers.origin;
    if (request.headers["sec-fetch-site"] === "cross-site") {
      return reply.code(403).send({ error: "拒绝跨站请求" });
    }
    if (origin && !YUNXU_LAIYUAN.has(origin)) {
      return reply.code(403).send({ error: "拒绝非本机来源" });
    }
  });

  app.addHook("onSend", async (_request, reply, payload) => {
    reply.header("X-Content-Type-Options", "nosniff");
    reply.header("X-Frame-Options", "DENY");
    reply.header("Referrer-Policy", "no-referrer");
    reply.header("Content-Security-Policy", "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'");
    return payload;
  });

  await zhuce_jiankang_api(app);
  await zhuce_zonglan_api(app);
  await zhuce_pingtai_api(app);
  await zhuce_luyou_api(app);
  await zhuce_qingli_api(app);
  await zhuce_rizhi_api(app);
  await zhuce_kongzhi_api(app);
  await zhuce_edu_api(app);
  await zhuce_skill_api(app);
  await zhuce_miyao_api(app);
  await zhuce_yingyong_api(app);
  await zhuce_quanpingtai_shuaxin_api(app);
  await zhuce_zhipu_denglu_api(app);
  await zhuce_moxing_wangguan_api(app);

  if (fs.existsSync(path.join(WEB_CHANWU_MULU, "index.html"))) {
    // 使用静态通配路由服务 Vite 的带哈希 JS/CSS；未命中的前端路径再回退 index.html。
    await app.register(fastifyStatic, { root: WEB_CHANWU_MULU, wildcard: true });
    app.setNotFoundHandler((request, reply) => {
      if (request.url.startsWith("/api/")) return reply.code(404).send({ error: "接口不存在" });
      return reply.sendFile("index.html");
    });
  }

  app.setErrorHandler((error: FastifyError, request, reply) => {
    jilu_rizhi("error", "http", "请求处理失败", { url: request.url.split("?")[0], code: error.code });
    reply.code(error.statusCode ?? 500).send({ error: "请求处理失败", requestId: request.id });
  });
  return app;
}
