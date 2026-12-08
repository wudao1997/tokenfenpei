import type { BailianEduFenlei, BailianEduJilu } from "./adapters/aliyun_bailian/bailian_edu_shipeiqi.js";
import { huoqu_shujuku } from "./shujuku.js";
import type { FangzhouEduFenlei, FangzhouEduJilu } from "./adapters/volcengine_ark/fangzhou_edu_shipeiqi.js";
import type { TokenHubEduJilu, TokenHubFenlei } from "./adapters/tencent_tokenhub/tokenhub_edu_shipeiqi.js";
import type { SiliconFlowEduJilu, SiliconFlowFenlei } from "./adapters/siliconflow/siliconflow_edu_shipeiqi.js";
import { panduan_mianfei_anquan } from "./mianfei_anquan.js";

export function baocun_bailian_edu(records: BailianEduJilu[], categories: BailianEduFenlei[]) {
  const db = huoqu_shujuku();
  const save = db.transaction(() => {
    const remove = db.prepare("DELETE FROM model_quota_current WHERE account_id = ? AND category = ?");
    const insert = db.prepare(`
      INSERT INTO model_quota_current (
        platform_id, account_id, model_id, display_name, vendor_name, category, unit, total, remaining, remaining_percent,
        expires_at, quota_status, free_tier_only, has_free_quota, source, confidence, collected_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const category of categories) remove.run("aliyun-bailian-primary", category);
    for (const item of records) insert.run(
      item.platformId, item.accountId, item.modelId, item.modelId, null, item.category, item.unit, item.total, item.remaining,
      item.remainingPercent, item.expiresAt, item.quotaStatus, item.freeTierOnly ? 1 : 0,
      item.hasFreeQuota ? 1 : 0, item.source, item.confidence, item.collectedAt,
    );
    db.prepare("UPDATE accounts SET status = 'ready', last_collected_at = ? WHERE id = ?")
      .run(records[0]?.collectedAt ?? new Date().toISOString(), "aliyun-bailian-primary");
    const statusInsert = db.prepare(`INSERT INTO quota_collection_status (platform_id, category, reported_count, extracted_count, status, collected_at)
      VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(platform_id, category) DO UPDATE SET reported_count=excluded.reported_count, extracted_count=excluded.extracted_count, status=excluded.status, collected_at=excluded.collected_at`);
    for (const category of categories) {
      const count = records.filter((item) => item.category === category).length;
      statusInsert.run("aliyun-bailian", category, count, count, "complete", records[0]?.collectedAt ?? new Date().toISOString());
    }
  });
  save();
}

export function baocun_fangzhou_edu(records: FangzhouEduJilu[], categories: FangzhouEduFenlei[], reportedTotals: Record<string, number>) {
  const db = huoqu_shujuku();
  db.transaction(() => {
    const remove = db.prepare("DELETE FROM model_quota_current WHERE account_id = ? AND category = ?");
    const insert = db.prepare(`
      INSERT INTO model_quota_current (
        platform_id, account_id, model_id, display_name, vendor_name, category, unit, total, remaining,
        remaining_percent, expires_at, quota_status, free_tier_only, has_free_quota, source, confidence, collected_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const category of categories) remove.run("volcengine-ark-primary", category);
    for (const item of records) insert.run(
      item.platformId, item.accountId, item.modelId, item.displayName, item.vendorName, item.category, item.unit,
      item.total, item.remaining, item.remainingPercent, item.expiresAt, item.quotaStatus, 0,
      item.hasFreeQuota ? 1 : 0, item.source, item.confidence, item.collectedAt,
    );
    db.prepare("UPDATE accounts SET status = 'ready', last_collected_at = ? WHERE id = ?")
      .run(records[0]?.collectedAt ?? new Date().toISOString(), "volcengine-ark-primary");
    const statusInsert = db.prepare(`INSERT INTO quota_collection_status (platform_id, category, reported_count, extracted_count, status, collected_at)
      VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(platform_id, category) DO UPDATE SET reported_count=excluded.reported_count, extracted_count=excluded.extracted_count, status=excluded.status, collected_at=excluded.collected_at`);
    for (const category of categories) {
      const extracted = records.filter((item) => item.category === category).length;
      const reported = reportedTotals[category] ?? null;
      const status = reported === null ? (extracted > 0 ? "partial" : "empty") : extracted >= reported ? "complete" : "partial";
      statusInsert.run("volcengine-ark", category, reported, extracted, status, records[0]?.collectedAt ?? new Date().toISOString());
    }
  })();
}

type KuozhanJilu = TokenHubEduJilu | SiliconFlowEduJilu;
export function baocun_kuozhan_moxing_edu(platformId: string, accountId: string, records: KuozhanJilu[], categories: Array<TokenHubFenlei | SiliconFlowFenlei>) {
  const db = huoqu_shujuku();
  db.transaction(() => {
    // 已授权浏览器会话可能早于“平台与账号”卡片创建；同步仍应建立稳定的本地主账号引用。
    db.prepare("INSERT OR IGNORE INTO accounts(id,platform_id,alias,status) VALUES(?,?,?,'connected')").run(accountId,platformId,"主账号");
    const remove = db.prepare("DELETE FROM model_quota_current WHERE account_id=? AND category=?");
    const insert = db.prepare(`INSERT INTO model_quota_current (
      platform_id,account_id,model_id,display_name,vendor_name,category,unit,total,remaining,remaining_percent,expires_at,
      quota_status,free_tier_only,has_free_quota,source,confidence,collected_at,service_id,region,service_status,trial_state,
      billing_modes,rpm_limit,tpm_limit,price_status,promotion_expires_at,free_access,route_eligible,quota_scope,quota_group_id
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
    for (const category of categories) remove.run(accountId, category);
    const unique = new Map<string, KuozhanJilu>();
    for (const item of records) {
      const key = `${item.category}:${item.modelId}`;
      const old = unique.get(key);
      if (!old || (!old.routeEligible && item.routeEligible) || (old.remaining === null && item.remaining !== null)) unique.set(key, item);
    }
    for (const item of unique.values()) insert.run(item.platformId,item.accountId,item.modelId,item.displayName,item.vendorName,item.category,item.unit,item.total,item.remaining,item.remainingPercent,item.expiresAt,item.quotaStatus,Number(item.freeTierOnly),Number(item.hasFreeQuota),item.source,item.confidence,item.collectedAt,item.serviceId,item.region,item.serviceStatus,item.trialState,JSON.stringify(item.billingModes),item.rpmLimit,item.tpmLimit,item.priceStatus,item.expiresAt,Number(item.freeAccess),Number(item.routeEligible),item.quotaScope,item.quotaGroupId);
    db.prepare("UPDATE accounts SET status='ready',last_collected_at=? WHERE id=?").run(records[0]?.collectedAt ?? new Date().toISOString(), accountId);
    const statusInsert=db.prepare(`INSERT INTO quota_collection_status(platform_id,category,reported_count,extracted_count,status,collected_at) VALUES(?,?,?,?,?,?) ON CONFLICT(platform_id,category) DO UPDATE SET reported_count=excluded.reported_count,extracted_count=excluded.extracted_count,status=excluded.status,collected_at=excluded.collected_at`);
    for(const category of categories){const count=[...unique.values()].filter((item)=>item.category===category).length;statusInsert.run(platformId,category,null,count,count?"partial":"empty",records[0]?.collectedAt??new Date().toISOString());}
  })();
}

export function chaxun_moxing_edu(category?: string, search?: string, platformId?: string) {
  const db = huoqu_shujuku();
  const clauses: string[] = [];
  const values: string[] = [];
  if (category && category !== "all") { clauses.push("category = ?"); values.push(category); }
  if (platformId) { clauses.push("platform_id = ?"); values.push(platformId); }
  if (search) { clauses.push("model_id LIKE ?"); values.push(`%${search}%`); }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const items = db.prepare(`
    SELECT platform_id AS platformId, account_id AS accountId, model_id AS modelId,
      COALESCE(display_name, model_id) AS displayName, vendor_name AS vendorName, category, unit,
      total, remaining, remaining_percent AS remainingPercent, expires_at AS expiresAt,
      quota_status AS quotaStatus, free_tier_only AS freeTierOnly, has_free_quota AS hasFreeQuota,
      source, confidence, collected_at AS collectedAt, service_id AS serviceId, region, service_status AS serviceStatus,
      trial_state AS trialState, billing_modes AS billingModes, rpm_limit AS rpmLimit, tpm_limit AS tpmLimit,
      price_status AS priceStatus, promotion_expires_at AS promotionExpiresAt, free_access AS freeAccess,
      route_eligible AS routeEligible, quota_scope AS quotaScope, quota_group_id AS quotaGroupId
    FROM model_quota_current ${where}
    ORDER BY has_free_quota DESC, remaining_percent ASC, model_id ASC
  `).all(...values) as Array<Record<string, unknown>>;
  const normalized = items.map((item) => {
    const routingSafety = panduan_mianfei_anquan({
      platform_id:String(item.platformId),model_id:String(item.modelId),total:item.total as number|null,remaining:item.remaining as number|null,
      expires_at:item.expiresAt as string|null,collected_at:String(item.collectedAt),quota_status:String(item.quotaStatus),
      free_tier_only:Number(item.freeTierOnly),has_free_quota:Number(item.hasFreeQuota),free_access:Number(item.freeAccess),
      route_eligible:Number(item.routeEligible),rpm_limit:item.rpmLimit as number|null,tpm_limit:item.tpmLimit as number|null,price_status:String(item.priceStatus),
    });
    return { ...item, freeTierOnly: Boolean(item.freeTierOnly), hasFreeQuota: Boolean(item.hasFreeQuota), freeAccess: Boolean(item.freeAccess), routeEligible: Boolean(item.routeEligible), routingSafety, billingModes: (() => { try { return JSON.parse(String(item.billingModes ?? "[]")); } catch { return []; } })() };
  });
  const summaries = db.prepare(`
    SELECT platform_id AS platformId, category, COUNT(*) AS totalModels,
      SUM(CASE WHEN has_free_quota = 1 OR free_access = 1 THEN 1 ELSE 0 END) AS withFreeQuota,
      SUM(CASE WHEN has_free_quota = 0 AND free_access = 0 THEN 1 ELSE 0 END) AS withoutFreeQuota,
      MAX(collected_at) AS collectedAt
    FROM model_quota_current GROUP BY platform_id, category ORDER BY platform_id, category
  `).all();
  const statuses = db.prepare(`SELECT platform_id AS platformId, category, reported_count AS reportedCount,
    extracted_count AS extractedCount, status, collected_at AS collectedAt FROM quota_collection_status ORDER BY platform_id, category`).all();
  return { items: normalized, summaries, statuses };
}
