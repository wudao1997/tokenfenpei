import { huoqu_shujuku } from "./shujuku.js";
import { huoqu_yingyong, type YongtuLeixing } from "./yingyong_guanli.js";
import { shibie_diaoyong_yongtu, yongtu_fenlei_shunxu, type YongtuShibieShuru } from "./yongtu_shibie.js";
import { chaxun_moxing_sulv } from "./sulv_xianzhi.js";
import { panduan_mianfei_anquan } from "./mianfei_anquan.js";

interface EduHang { platform_id: string; account_id: string; model_id: string; display_name: string | null; category: string; unit: string; total: number | null; remaining: number | null; remaining_percent: number | null; expires_at: string | null; collected_at:string; quota_status: string; free_tier_only:number;has_free_quota:number;free_access:number;route_eligible:number;rpm_limit:number|null;tpm_limit:number|null;price_status:string; }
export interface ZhinengLuyouShuru extends YongtuShibieShuru {
  appId: string;
  estimatedUnits?: number;
  // 网关重试时排除本次已经失败的“平台/模型”，避免在同一请求内反复命中同一上游。
  excludedCandidates?: string[];
}

export function xuanze_zhineng_luyou(input: ZhinengLuyouShuru) {
  const client = huoqu_yingyong(input.appId);
  if (!client) throw new Error("应用不存在或已停用");
  const purpose = shibie_diaoyong_yongtu(input, client.defaultTaskType as YongtuLeixing);
  const categories = yongtu_fenlei_shunxu(purpose.taskType, client.allowMultimodalFallback).filter((item) => client.allowedCategories.includes(item) || (item === "multimodal" && client.allowMultimodalFallback));
  const estimated = Math.max(1, Math.ceil(Number(input.estimatedUnits ?? 1_000)));
  const rows = huoqu_shujuku().prepare(`SELECT q.* FROM model_quota_current q INNER JOIN platform_api_credentials c ON c.platform_id=q.platform_id WHERE q.quota_status='VALID' AND q.route_eligible=1`).all() as EduHang[];
  const excluded = new Set(input.excludedCandidates ?? []);
  const candidates = rows.filter((row) => categories.includes(row.category) && !excluded.has(`${row.platform_id}:${row.model_id}`)).map((row) => {
    const safety = panduan_mianfei_anquan(row, estimated);
    const reserve = safety.safe ? safety.reserve : estimated * 1.2;
    const rate = chaxun_moxing_sulv(row.platform_id,row.model_id,row.rpm_limit,row.tpm_limit,estimated);
    const usable = safety.safe && rate.available;
    return { platformId: row.platform_id, accountId: row.account_id, modelId: row.model_id, displayName: row.display_name ?? row.model_id, category: row.category, unit: row.unit, total: row.total, remaining: row.remaining, remainingPercent: row.remaining_percent, expiresAt: row.expires_at, collectedAt:row.collected_at, freeTierOnly:Boolean(row.free_tier_only), reserve, rpmLimit:row.rpm_limit,tpmLimit:row.tpm_limit,priceStatus:row.price_status,safety,rate,usable };
  });
  const usable = candidates.filter((item) => item.usable).sort((a, b) => {
    const categoryOrder = categories.indexOf(a.category) - categories.indexOf(b.category);
    const expiryA = a.expiresAt ? Date.parse(a.expiresAt) : Number.MAX_SAFE_INTEGER;
    const expiryB = b.expiresAt ? Date.parse(b.expiresAt) : Number.MAX_SAFE_INTEGER;
    return categoryOrder || expiryA - expiryB || (b.remaining ?? 0) - (a.remaining ?? 0);
  });
  if (usable[0]) return { decision: "free" as const, purpose, categoryOrder: categories, candidate: usable[0], reason: usable[0].category === categories[0] ? "选择同类型且额度与 RPM/TPM 均安全的免费模型" : "同类型模型额度或速率不足，切换到兼容的多模态免费模型", examined: candidates.length };
  return {
    decision: "stopped" as const, purpose, categoryOrder: categories, candidate: null,
    reason: client.allowPaid ? "没有额度安全的免费模型；付费价格和平台调用适配器尚未配置，为避免误扣费已停止" : "没有额度安全的免费模型，且该应用未明确授权付费调用",
    examined: candidates.length,
  };
}
