import type { FastifyInstance } from "fastify";
import { huoqu_shujuku } from "../shujuku.js";
import { PINGTAI_MULU } from "../pingtai_mulu.js";
import { dakai_pingtai_denglu, guanbi_pingtai_shouquan_chuangkou, huoqu_huihua_zhuangtai, jianting_denglu_wancheng } from "../liulanqi_huihua.js";
import { jilu_rizhi } from "../rizhi.js";
import { huoqu_pingtai_denglu_peizhi, PINGTAI_DENGLU_PEIZHI } from "../pingtai_denglu_peizhi.js";
import { huoqu_pingtai_tiaozhuan_url } from "../pingtai_tiaozhuan_peizhi.js";
import { tongji_pingtai_miyao } from "../pingtai_miyao.js";
import { chaxun_zhipu_denglu_zhenduan, qingchu_zhipu_denglu_zhenduan } from "../zhipu_denglu_zhenduan.js";

export async function zhuce_pingtai_api(app: FastifyInstance) {
  app.get("/api/v1/platforms", async () => {
    const db = huoqu_shujuku();
    for (const platformId of Object.keys(PINGTAI_DENGLU_PEIZHI)) {
      const session = await huoqu_huihua_zhuangtai(platformId, `${platformId}-primary`);
      if (session.connected) db.prepare("UPDATE accounts SET status = 'ready', last_collected_at = CURRENT_TIMESTAMP WHERE id = ?").run(`${platformId}-primary`);
    }
    const accountRows = db.prepare(`
      SELECT platform_id, COUNT(*) AS count,
        SUM(CASE WHEN status = 'ready' THEN 1 ELSE 0 END) AS ready_count,
        MAX(last_collected_at) AS last_updated_at
      FROM accounts GROUP BY platform_id
    `).all() as Array<{ platform_id: string; count: number; ready_count: number; last_updated_at: string | null }>;
    const accountState = new Map(accountRows.map((item) => [item.platform_id, item]));
    const credentialState = tongji_pingtai_miyao();
    return PINGTAI_MULU.map((platform) => {
      const state = accountState.get(platform.id);
      const ready = Number(state?.ready_count ?? 0) > 0;
      return { ...platform, consoleUrl: huoqu_pingtai_tiaozhuan_url(platform.id), loginSupported: Boolean(huoqu_pingtai_denglu_peizhi(platform.id)), accountCount: Number(state?.count ?? 0), status: ready ? "ready" : state ? "warning" : "planned", source: ready ? "browser_session" : "not_configured", lastUpdatedAt: state?.last_updated_at ?? null, apiCredentialConfigured: false, maskedApiKey: null, credentialStatus: null, loginIssue: platform.id === "zhipu" ? chaxun_zhipu_denglu_zhenduan() : null, ...credentialState.get(platform.id) };
    });
  });

  app.post<{ Params: { platformId: string } }>("/api/v1/platforms/:platformId/login", async (request, reply) => {
    const platform = PINGTAI_MULU.find((item) => item.id === request.params.platformId);
    if (!platform) return reply.code(404).send({ error: "未找到平台" });
    const loginConfig = huoqu_pingtai_denglu_peizhi(platform.id);
    if (!loginConfig) return reply.code(501).send({ error: "PLATFORM_LOGIN_NOT_READY", message: `${platform.shortName} 登录适配器尚未开发。` });
    const accountId = `${platform.id}-primary`;
    if (platform.id === "zhipu") qingchu_zhipu_denglu_zhenduan();
    const result = await dakai_pingtai_denglu(platform.id, accountId, loginConfig.loginUrl);
    const db = huoqu_shujuku();
    const accountStatus = result.connected ? "ready" : "login_window_open";
    db.prepare(`
      INSERT INTO accounts (id, platform_id, alias, status)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET status = excluded.status, last_collected_at = CASE WHEN excluded.status = 'ready' THEN CURRENT_TIMESTAMP ELSE last_collected_at END
    `).run(accountId, platform.id, "主账号", accountStatus);
    if (!result.connected) {
      jianting_denglu_wancheng(platform.id, accountId, () => {
        db.prepare("UPDATE accounts SET status = 'ready', last_collected_at = CURRENT_TIMESTAMP WHERE id = ?").run(accountId);
        jilu_rizhi("info", "platform-login", "账号登录状态已自动更新", { platformId: platform.id, accountId });
      });
    } else {
      await guanbi_pingtai_shouquan_chuangkou(platform.id, accountId);
    }
    return {
      ok: true,
      accountId,
      message: result.connected
        ? `${platform.shortName}账号会话有效，检查窗口已自动关闭。`
        : `${platform.shortName}登录页面已打开；完成登录、短信、MFA 或验证码后，窗口会自动关闭。`,
      ...result,
    };
  });
}
