export type FangzhouEduFenlei = "text" | "speech" | "vision" | "embedding" | "routing";

export interface FangzhouEduJilu {
  platformId: "volcengine-ark";
  accountId: "volcengine-ark-primary";
  modelId: string;
  displayName: string;
  vendorName: string | null;
  category: FangzhouEduFenlei;
  total: number | null;
  remaining: number | null;
  remainingPercent: number | null;
  expiresAt: null;
  quotaStatus: string;
  freeTierOnly: false;
  hasFreeQuota: boolean;
  unit: "tokens";
  source: "browser_protocol";
  confidence: "high";
  collectedAt: string;
}

interface RawResourcePack { Total?: unknown; Consumed?: unknown; Reclaimed?: unknown; }
interface RawModel {
  FoundationModelName?: unknown; DisplayName?: unknown; VendorName?: unknown; State?: unknown;
  ResourcePackItems?: unknown;
}

const DOMAIN_FENLEI: Record<string, FangzhouEduFenlei> = {
  LLM: "text", Audio: "speech", Speech: "speech", ComputerVision: "vision", Embedding: "embedding", Router: "routing",
};

function shuzi(value: unknown) { return typeof value === "number" && Number.isFinite(value) ? value : null; }

function tuiduan_fenlei(modelId: string): FangzhouEduFenlei {
  if (/router/i.test(modelId)) return "routing";
  if (/embedding/i.test(modelId)) return "embedding";
  if (/(speech|audio|voice|tts|asr)/i.test(modelId)) return "speech";
  if (/(seedream|seedance|image|video|3d|vision)/i.test(modelId)) return "vision";
  return "text";
}

function qingqiu_fenlei(requestBody: unknown) {
  const body = requestBody as { Filter?: { FoundationModelTag?: { Domains?: unknown } } };
  const domain = Array.isArray(body?.Filter?.FoundationModelTag?.Domains) ? body.Filter.FoundationModelTag.Domains[0] : null;
  return typeof domain === "string" ? DOMAIN_FENLEI[domain] ?? null : null;
}

// 方舟资源包剩余量按 Total - Consumed - Reclaimed 计算；多个赠送包相加，保持 tokens 原始单位。
export function shipei_fangzhou_edu(responses: Array<{ requestBody: unknown; body: unknown }>, collectedAt = new Date().toISOString()) {
  const records = new Map<string, FangzhouEduJilu>();
  for (const response of responses) {
    const root = response.body as { Result?: { Items?: unknown } };
    if (!Array.isArray(root?.Result?.Items)) continue;
    const requestedCategory = qingqiu_fenlei(response.requestBody);
    for (const raw of root.Result.Items as RawModel[]) {
      if (typeof raw.FoundationModelName !== "string" || raw.FoundationModelName.length === 0) continue;
      const packs = Array.isArray(raw.ResourcePackItems) ? raw.ResourcePackItems as RawResourcePack[] : [];
      let totalValue = 0;
      let remainingValue = 0;
      let validPackCount = 0;
      for (const pack of packs) {
        const total = shuzi(pack.Total);
        if (total === null || total < 0) continue;
        const consumed = Math.max(0, shuzi(pack.Consumed) ?? 0);
        const reclaimed = Math.max(0, shuzi(pack.Reclaimed) ?? 0);
        totalValue += total;
        remainingValue += Math.max(0, total - consumed - reclaimed);
        validPackCount += 1;
      }
      const total = validPackCount > 0 ? totalValue : null;
      const remaining = validPackCount > 0 ? remainingValue : null;
      const category = requestedCategory ?? tuiduan_fenlei(raw.FoundationModelName);
      const item: FangzhouEduJilu = {
        platformId: "volcengine-ark", accountId: "volcengine-ark-primary", modelId: raw.FoundationModelName,
        displayName: typeof raw.DisplayName === "string" ? raw.DisplayName : raw.FoundationModelName,
        vendorName: typeof raw.VendorName === "string" ? raw.VendorName : null, category, total, remaining,
        remainingPercent: total && remaining !== null ? remaining / total * 100 : null, expiresAt: null,
        quotaStatus: raw.State === "Available" ? "VALID" : typeof raw.State === "string" ? raw.State : "UNKNOWN",
        freeTierOnly: false, hasFreeQuota: remaining !== null && remaining > 0, unit: "tokens",
        source: "browser_protocol", confidence: "high", collectedAt,
      };
      const key = `${category}:${item.modelId}`;
      const existing = records.get(key);
      if (!existing || (existing.total === null && item.total !== null)) records.set(key, item);
    }
  }
  return [...records.values()];
}
