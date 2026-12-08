export type BailianEduFenlei = "text" | "vision" | "multimodal" | "speech" | "embedding";

export interface BailianEduJilu {
  platformId: "aliyun-bailian";
  accountId: "aliyun-bailian-primary";
  modelId: string;
  category: BailianEduFenlei;
  total: number | null;
  remaining: number | null;
  remainingPercent: number | null;
  expiresAt: string | null;
  quotaStatus: string;
  freeTierOnly: boolean;
  hasFreeQuota: boolean;
  unit: "platform_original";
  source: "browser_protocol";
  confidence: "high";
  collectedAt: string;
}

interface BailianRawQuota {
  model?: unknown;
  quotaInitTotal?: unknown;
  quotaTotal?: unknown;
  quotaTotalPercentage?: unknown;
  quotaValidityPeriod?: unknown;
  quotaStatus?: unknown;
  freeTierOnly?: unknown;
}

function shuzi(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function guoqi_shijian(value: unknown) {
  const timestamp = shuzi(value);
  if (timestamp === null) return null;
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function duqu_shuzu(body: unknown): BailianRawQuota[] {
  const root = body as { data?: { DataV2?: { data?: { data?: { freeTierQuotas?: unknown } } } } };
  const quotas = root?.data?.DataV2?.data?.data?.freeTierQuotas;
  return Array.isArray(quotas) ? quotas as BailianRawQuota[] : [];
}

// 字段严格映射自百炼免费额度响应；缺失数值保持 null，不使用 0 冒充实时额度。
export function shipei_bailian_edu(body: unknown, category: BailianEduFenlei, collectedAt = new Date().toISOString()) {
  return duqu_shuzu(body).flatMap<BailianEduJilu>((raw) => {
    if (typeof raw.model !== "string" || raw.model.length === 0) return [];
    const total = shuzi(raw.quotaInitTotal);
    const remaining = shuzi(raw.quotaTotal);
    return [{
      platformId: "aliyun-bailian",
      accountId: "aliyun-bailian-primary",
      modelId: raw.model,
      category,
      total,
      remaining,
      remainingPercent: shuzi(raw.quotaTotalPercentage),
      expiresAt: guoqi_shijian(raw.quotaValidityPeriod),
      quotaStatus: typeof raw.quotaStatus === "string" ? raw.quotaStatus : "UNKNOWN",
      freeTierOnly: raw.freeTierOnly === true,
      hasFreeQuota: total !== null && remaining !== null && remaining > 0 && raw.quotaStatus === "VALID",
      unit: "platform_original",
      source: "browser_protocol",
      confidence: "high",
      collectedAt,
    }];
  });
}
