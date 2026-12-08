import { huoqu_shujuku } from "./shujuku.js";
import { jisuan_zonglan_edu_shiyonglv } from "./zonglan_edu_tongji.js";

// 汇总层只返回标准化统计，API、MCP 和界面共同复用，避免三套口径。
export function chaxun_zonglan() {
  const db = huoqu_shujuku();
  const count = (sql: string) => Number((db.prepare(sql).get() as { count: number }).count);
  const accountCount = count("SELECT COUNT(*) AS count FROM accounts");
  const last = db.prepare("SELECT MAX(collected_at) AS value FROM model_quota_current").get() as { value: string | null };
  const usage = jisuan_zonglan_edu_shiyonglv(db.prepare(`
    SELECT remaining_percent AS remainingPercent
    FROM model_quota_current
    WHERE total IS NOT NULL AND total > 0 AND remaining_percent IS NOT NULL
  `).all() as Array<{ remainingPercent: number | null }>);
  return {
    platformCount: count("SELECT COUNT(*) AS count FROM platforms"),
    accountCount,
    activeAccounts: count("SELECT COUNT(*) AS count FROM accounts WHERE status = 'ready'"),
    modelCount: count("SELECT COUNT(*) AS count FROM model_quota_current"),
    freeQuotaHealthy: count("SELECT COUNT(*) AS count FROM model_quota_current WHERE (has_free_quota = 1 AND remaining_percent > 20) OR free_access = 1"),
    freeQuotaWarning: count("SELECT COUNT(*) AS count FROM model_quota_current WHERE has_free_quota = 1 AND remaining > 0 AND remaining_percent <= 20"),
    freeQuotaExhausted: count("SELECT COUNT(*) AS count FROM model_quota_current WHERE total > 0 AND remaining IS NOT NULL AND remaining <= 0"),
    freeQuotaUnavailable: count("SELECT COUNT(*) AS count FROM model_quota_current WHERE has_free_quota = 0 AND free_access = 0"),
    freeQuotaUsagePercent: usage.usagePercent,
    freeQuotaRemainingPercent: usage.remainingPercent,
    measuredQuotaModels: usage.measuredModels,
    snapshotCount: count("SELECT COUNT(*) AS count FROM quota_snapshots"),
    paidToday: 0,
    lastUpdatedAt: last.value,
    dataState: last.value ? "ready" : "empty",
  };
}
