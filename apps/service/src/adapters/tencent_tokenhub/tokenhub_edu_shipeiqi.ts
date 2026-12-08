export type TokenHubFenlei = "text" | "vision" | "multimodal" | "embedding";

export interface TokenHubEduJilu {
  platformId: "tencent-hunyuan"; accountId: "tencent-hunyuan-primary"; modelId: string; displayName: string;
  vendorName: string | null; category: TokenHubFenlei; unit: "tokens" | "platform_original"; total: number | null;
  remaining: number | null; remainingPercent: number | null; expiresAt: string | null; quotaStatus: string;
  freeTierOnly: boolean; hasFreeQuota: boolean; source: "browser_protocol"; confidence: "medium" | "high"; collectedAt: string;
  serviceId: string | null; region: string | null; serviceStatus: string | null; trialState: "active" | "claimable" | "exhausted" | "unsupported" | "unknown";
  billingModes: string[]; rpmLimit: number | null; tpmLimit: number | null; priceStatus: "free_trial" | "paid" | "mixed" | "none" | "unknown";
  freeAccess: false; routeEligible: boolean; quotaScope: "model" | "package" | "account"; quotaGroupId: string | null;
}

type Raw = Record<string, unknown>;
const MODEL_KEYS = ["ModelId", "ModelID", "modelId", "model_id", "ModelCode", "modelCode"];
const NAME_KEYS = ["ModelName", "DisplayName", "modelName", "displayName", "EndpointName", "ServiceName"];
function quzhi(obj: Raw, keys: string[]) { for (const key of keys) if (obj[key] !== undefined && obj[key] !== null) return obj[key]; return null; }
function wenben(value: unknown) { return typeof value === "string" && value.trim() ? value.trim() : null; }
function shuzi(value: unknown) { if (typeof value === "number" && Number.isFinite(value)) return value; if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value); return null; }
function buer(value: unknown) { return value === true || value === 1 || value === "1" || String(value).toLowerCase() === "true"; }
function jiexi_json_wenben(value: unknown): unknown {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || (trimmed[0] !== "{" && trimmed[0] !== "[") || trimmed.length > 1_000_000) return null;
  try { return JSON.parse(trimmed); } catch { return null; }
}
function digui_zhi(obj: Raw, pattern: RegExp, depth = 0): unknown {
  if (depth > 4) return null;
  for (const [key, value] of Object.entries(obj)) if (pattern.test(key) && value !== null && typeof value !== "object") return value;
  for (const value of Object.values(obj)) {
    const nested = value && typeof value === "object" && !Array.isArray(value) ? value : jiexi_json_wenben(value);
    if (nested && typeof nested === "object" && !Array.isArray(nested)) { const found = digui_zhi(nested as Raw, pattern, depth + 1); if (found !== null) return found; }
  }
  return null;
}
function suoyou_duixiang(value: unknown, depth = 0): Raw[] {
  if (!value || typeof value !== "object" || depth > 10) return [];
  if (Array.isArray(value)) return value.flatMap((item) => suoyou_duixiang(item, depth + 1));
  const obj = value as Raw;
  return [obj, ...Object.values(obj).flatMap((item) => {
    const nested = item && typeof item === "object" ? item : jiexi_json_wenben(item);
    return nested ? suoyou_duixiang(nested, depth + 1) : [];
  })];
}
function fenlei(modelId: string, value: unknown): TokenHubFenlei {
  const text = `${modelId} ${JSON.stringify(value).slice(0, 2500)}`;
  if (/embedding|向量/i.test(text)) return "embedding";
  if (/multimodal|多模态|vision.language|vl\b/i.test(text)) return "multimodal";
  if (/image|video|3d|视觉|生图|生视频/i.test(text)) return "vision";
  return "text";
}
function jifei_moshi(obj: Raw) {
  const raw = quzhi(obj, ["ChargeTypes", "ChargeType", "BillingModes", "BillingMode", "chargeType", "billingMode"]);
  if (Array.isArray(raw)) return raw.map(String);
  return raw === null ? [] : String(raw).split(/[,|]/).map((item) => item.trim()).filter(Boolean);
}

// TokenHub 控制台接口会迭代字段名；适配器只接受同时含模型标识及额度/服务/限流证据的对象。
export function shipei_tokenhub_edu(responses: unknown[], collectedAt = new Date().toISOString()) {
  const result = new Map<string, TokenHubEduJilu>();
  for (const response of responses) for (const obj of suoyou_duixiang(response)) {
    const modelId = wenben(quzhi(obj, MODEL_KEYS));
    if (!modelId) continue;
    const evidence = Object.keys(obj).filter((key) => /(quota|free|remain|total|endpoint|service|charge|billing|rpm|tpm|status)/i.test(key)).length;
    if (evidence < 2) continue;
    const total = shuzi(digui_zhi(obj, /^(?:Free)?(?:Quota)?Total$|TotalQuota|FreeTotal/i));
    let remaining = shuzi(digui_zhi(obj, /Remain(?:ing)?|Balance|AvailableQuota|FreeQuotaRemain/i));
    const used = shuzi(digui_zhi(obj, /^(?:QuotaUsed|UsedQuota|Used)$|Consumed/i));
    if (remaining === null && total !== null && used !== null) remaining = Math.max(0, total - used);
    const canTrial = buer(digui_zhi(obj, /CanFreeTrial|SupportFreeTrial|FreeTrialAvailable|CanExperience/i));
    const trialClaimed = buer(digui_zhi(obj, /FreeTrialClaimed|TrialClaimed/i));
    const modes = jifei_moshi(obj);
    const status = wenben(quzhi(obj, ["Status", "State", "EndpointStatus", "ServiceStatus", "status"]));
    const hasFree = remaining !== null && remaining > 0;
    const trialState: TokenHubEduJilu["trialState"] = hasFree ? "active" : total !== null && total > 0 ? "exhausted" : canTrial && !trialClaimed ? "claimable" : trialClaimed || modes.some((item) => /FREE|免费体验/i.test(item)) ? "active" : "unknown";
    const priceStatus: TokenHubEduJilu["priceStatus"] = modes.some((item) => /FREE|免费体验/i.test(item)) && modes.some((item) => /TOKEN|TPM|POST|后付费/i.test(item)) ? "mixed" : modes.some((item) => /FREE|免费体验/i.test(item)) ? "free_trial" : modes.some((item) => /TOKEN|TPM|POST|后付费/i.test(item)) ? "paid" : modes.length ? "none" : "unknown";
    const serviceStatus = status?.toUpperCase() ?? null;
    const running = serviceStatus ? /RUNNING|ACTIVE|运行中|AVAILABLE/.test(serviceStatus) : hasFree;
    const item: TokenHubEduJilu = {
      platformId: "tencent-hunyuan", accountId: "tencent-hunyuan-primary", modelId,
      displayName: wenben(quzhi(obj, NAME_KEYS)) ?? modelId, vendorName: wenben(quzhi(obj, ["VendorName", "BrandName", "ProviderName"])), category: fenlei(modelId, obj),
      unit: /image|video|3d/i.test(modelId) ? "platform_original" : "tokens", total, remaining,
      remainingPercent: total && remaining !== null ? remaining / total * 100 : null,
      expiresAt: wenben(digui_zhi(obj, /Expire(?:s|d)?(?:At|Time)|EndTime/i)), quotaStatus: running ? "VALID" : trialState === "claimable" ? "CLAIMABLE" : serviceStatus ?? "UNKNOWN",
      freeTierOnly: priceStatus === "free_trial", hasFreeQuota: hasFree, source: "browser_protocol", confidence: evidence >= 4 ? "high" : "medium", collectedAt,
      serviceId: wenben(quzhi(obj, ["EndpointId", "EndpointID", "ServiceId", "ServiceID"])), region: wenben(quzhi(obj, ["Region", "RegionId"])), serviceStatus,
      trialState, billingModes: modes, rpmLimit: shuzi(digui_zhi(obj, /^RPM$|RpmLimit|RequestPerMinute/i)), tpmLimit: shuzi(digui_zhi(obj, /^TPM$|TpmLimit|TokenPerMinute/i)),
      priceStatus, freeAccess: false, routeEligible: running && hasFree, quotaScope: wenben(digui_zhi(obj, /QuotaScope/i)) === "ACCOUNT" ? "account" : digui_zhi(obj, /PackageId|QuotaPackageId/i) ? "package" : "model",
      quotaGroupId: wenben(digui_zhi(obj, /PackageId|QuotaPackageId|SharedGroupId/i)),
    };
    const key = `${item.category}:${item.modelId}:${item.serviceId ?? "default"}`;
    const old = result.get(key);
    if (!old || (old.remaining === null && item.remaining !== null) || (old.trialState === "unknown" && item.trialState !== "unknown")) result.set(key, item);
  }
  return [...result.values()];
}
