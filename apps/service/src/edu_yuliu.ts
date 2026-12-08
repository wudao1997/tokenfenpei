import { huoqu_shujuku } from "./shujuku.js";

// 数值型免费包在发请求前先预留预计 Token，避免并发请求都看到同一份余额。
export function yuliu_moxing_edu(accountId: string, modelId: string, category: string, estimatedUnits: number, requiredRemaining: number) {
  const units = Math.max(1, Math.ceil(estimatedUnits));
  const result = huoqu_shujuku().prepare(`UPDATE model_quota_current
    SET remaining=MAX(0,remaining-?), remaining_percent=CASE WHEN total>0 THEN MAX(0,(remaining-?)*100.0/total) ELSE remaining_percent END
    WHERE account_id=? AND model_id=? AND category=? AND remaining IS NOT NULL AND remaining>?`).run(units, units, accountId, modelId, category, requiredRemaining);
  return { reserved: result.changes === 1, units };
}

export function tuihui_moxing_edu(accountId: string, modelId: string, category: string, reservedUnits: number) {
  const units = Math.max(0, Math.ceil(reservedUnits));
  if (!units) return;
  huoqu_shujuku().prepare(`UPDATE model_quota_current SET remaining=MIN(total,remaining+?), remaining_percent=CASE WHEN total>0 THEN MIN(100,(remaining+?)*100.0/total) ELSE remaining_percent END
    WHERE account_id=? AND model_id=? AND category=? AND remaining IS NOT NULL AND total IS NOT NULL`).run(units, units, accountId, modelId, category);
}

export function jiesuan_moxing_edu(accountId: string, modelId: string, category: string, reservedUnits: number, actualUnits: number) {
  const delta = Math.ceil(Math.max(0, actualUnits)) - Math.ceil(Math.max(0, reservedUnits));
  if (delta === 0) return;
  if (delta < 0) return tuihui_moxing_edu(accountId, modelId, category, -delta);
  huoqu_shujuku().prepare(`UPDATE model_quota_current SET remaining=MAX(0,remaining-?), remaining_percent=CASE WHEN total>0 THEN MAX(0,(remaining-?)*100.0/total) ELSE remaining_percent END
    WHERE account_id=? AND model_id=? AND category=? AND remaining IS NOT NULL`).run(delta, delta, accountId, modelId, category);
}
