import type { FastifyInstance } from "fastify";
import { shiyong_yishouquan_huihua } from "../liulanqi_huihua.js";
import {
  chaxun_zhipu_denglu_zhenduan,
  qiehuan_zhipu_denglu_fangshi,
  type ZhipuDengluFangshi,
} from "../zhipu_denglu_zhenduan.js";

const YUNXU_FANGSHI = new Set<ZhipuDengluFangshi>(["sms", "account", "wechat"]);

export async function zhuce_zhipu_denglu_api(app: FastifyInstance) {
  app.get("/api/v1/platforms/zhipu/login-diagnostic", async () => ({ issue: chaxun_zhipu_denglu_zhenduan() }));

  app.post<{ Body: { mode?: ZhipuDengluFangshi } }>("/api/v1/platforms/zhipu/login-mode", async (request, reply) => {
    const mode = request.body?.mode;
    if (!mode || !YUNXU_FANGSHI.has(mode)) return reply.code(400).send({ message: "不支持的智谱登录方式" });
    try {
      return await shiyong_yishouquan_huihua("zhipu", "zhipu-primary", (context) => qiehuan_zhipu_denglu_fangshi(context, mode));
    } catch (error) {
      const message = error instanceof Error ? error.message : "智谱登录方式切换失败";
      return reply.code(message === "BROWSER_SESSION_NOT_ACTIVE" ? 409 : 400).send({
        message: message === "BROWSER_SESSION_NOT_ACTIVE" ? "智谱登录窗口未打开，请先点击连接账号" : message,
      });
    }
  });
}

