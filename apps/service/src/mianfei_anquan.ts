import { huoqu_shujuku } from "./shujuku.js";

export interface MianfeiAnquanHang {
  platform_id: string; model_id: string; total: number | null; remaining: number | null; expires_at: string | null;
  collected_at: string; quota_status: string; free_tier_only: number; has_free_quota: number; free_access: number;
  route_eligible: number; rpm_limit: number | null; tpm_limit: number | null; price_status: string;
}

export const EDU_KUAIZHAO_ZUIDA_NIANLING_MS = 30 * 60_000;

export function panduan_mianfei_anquan(row: MianfeiAnquanHang, estimatedUnits = 1_000, now = new Date()) {
  if (!row.route_eligible) return { safe: false, code: "ROUTE_DISABLED", reason: "该模型未被允许进入自动路由" };
  if (row.quota_status !== "VALID") return { safe: false, code: "QUOTA_NOT_VALID", reason: "免费额度状态不是有效状态" };
  const collectedAt = Date.parse(row.collected_at);
  if (!Number.isFinite(collectedAt) || now.getTime() - collectedAt > EDU_KUAIZHAO_ZUIDA_NIANLING_MS) return { safe: false, code: "STALE_SNAPSHOT", reason: "额度快照超过 30 分钟，禁止使用旧数据调用" };
  if (row.expires_at && Date.parse(row.expires_at) <= now.getTime()) return { safe: false, code: "QUOTA_EXPIRED", reason: "免费额度已经过期" };
  // 全平台采用 fail-closed：不能证明额度耗尽后会停，就不能自动调用，避免免费额度无缝转按量付费。
  if (!row.free_tier_only) return { safe: false, code: "FREE_ONLY_NOT_ENABLED", reason: "平台未证明已开启免费额度用完即停" };

  const estimated = Math.max(1, Math.ceil(estimatedUnits));
  if (row.total !== null || row.remaining !== null) {
    if (!row.has_free_quota || row.total === null || row.total <= 0 || row.remaining === null) return { safe: false, code: "UNKNOWN_QUOTA", reason: "没有可计算的免费总额和剩余额度" };
    const reserve = Math.max(row.total * 0.05, estimated * 1.2);
    if (row.remaining <= reserve) return { safe: false, code: "INSUFFICIENT_FREE_QUOTA", reason: "免费余额低于 5% 或本次预计用量安全线" };
    return { safe: true, code: "SAFE_NUMERIC_QUOTA", reason: "实时免费余额有效且已启用用完即停", reserve };
  }

  const rateOnly = row.free_access && row.price_status === "limited_free" && Boolean(row.rpm_limit || row.tpm_limit);
  if (!rateOnly) return { safe: false, code: "UNKNOWN_QUOTA", reason: "没有可验证的免费额度或限免速率政策" };
  return { safe: true, code: "SAFE_RATE_LIMITED_FREE", reason: "已验证为限免模型并受 RPM/TPM 保护", reserve: estimated * 1.2 };
}

export function chaxun_moxing_mianfei_anquan(platformId: string, modelId: string, estimatedUnits = 1_000) {
  const rows = huoqu_shujuku().prepare("SELECT * FROM model_quota_current WHERE platform_id=? AND model_id=? ORDER BY collected_at DESC").all(platformId, modelId) as MianfeiAnquanHang[];
  if (!rows.length) return { platformId, modelId, safe: false, code: "MODEL_NOT_FOUND", reason: "本地没有该模型的额度记录" };
  const decisions = rows.map((row) => ({ ...panduan_mianfei_anquan(row, estimatedUnits), collectedAt: row.collected_at, expiresAt: row.expires_at }));
  const safe = decisions.find((item) => item.safe);
  return { platformId, modelId, ...(safe ?? decisions[0]!) };
}
