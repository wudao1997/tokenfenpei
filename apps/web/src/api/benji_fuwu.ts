import type { EduTongbuZhuangtai, LinshiWenjian, MoxingEduJilu, MoxingEduZhaiyao, MoxingWangguanXinxi, Pingtai, PingtaiMiyaoXinxi, QuanPingtaiShuaxinZhuangtai, Rizhi, SkillMubiao, SkillShengchengJieguo, YingyongXinxi, YongtuLeixing, ZidongQingliPeizhi, Zonglan } from "../leixing";

async function qingqiu<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body !== undefined && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const response = await fetch(url, {
    ...init,
    headers,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || data.error || `请求失败：${response.status}`);
  return data as T;
}

export const benjiFuwu = {
  modelGateway: () => qingqiu<MoxingWangguanXinxi>("/api/v1/model-gateway"),
  health: () => qingqiu<{ ok: boolean; time: string }>("/api/v1/health"),
  overview: () => qingqiu<Zonglan>("/api/v1/overview"),
  platforms: () => qingqiu<Pingtai[]>("/api/v1/platforms"),
  quotas: () => qingqiu<{ items: MoxingEduJilu[]; summaries: MoxingEduZhaiyao[]; statuses: EduTongbuZhuangtai[] }>("/api/v1/quotas/models"),
  syncPlatformQuotas: (platformId: string) => qingqiu<{ ok: boolean; modelCount: number; capturedCategories?: string[] }>(`/api/v1/platforms/${platformId}/quota/capture`, { method: "POST" }),
  startRefreshAllPlatforms: () => qingqiu<{ok:boolean;state:QuanPingtaiShuaxinZhuangtai}>("/api/v1/platforms/refresh-all",{method:"POST"}),
  refreshAllPlatformsState: () => qingqiu<{state:QuanPingtaiShuaxinZhuangtai}>("/api/v1/platforms/refresh-all"),
  logs: () => qingqiu<{ items: Rizhi[] }>("/api/v1/logs"),
  tempFiles: () => qingqiu<{ items: LinshiWenjian[]; automaticCleanup: ZidongQingliPeizhi }>("/api/v1/maintenance/temp-files"),
  login: (platformId: string) => qingqiu<{ ok: boolean; message: string; accountId: string; connected: boolean }>(`/api/v1/platforms/${platformId}/login`, { method: "POST" }),
  zhipuLoginDiagnostic: () => qingqiu<{ issue: import("../leixing").ZhipuDengluWenti | null }>("/api/v1/platforms/zhipu/login-diagnostic"),
  switchZhipuLoginMode: (mode: "sms" | "account" | "wechat") => qingqiu<{ ok: boolean; mode: string; label: string }>("/api/v1/platforms/zhipu/login-mode", { method: "POST", body: JSON.stringify({ mode }) }),
  platformCredentials: (platformId: string) => qingqiu<{ items: PingtaiMiyaoXinxi[] }>(`/api/v1/platforms/${platformId}/credentials`),
  savePlatformCredential: (platformId: string, input: { alias: string; apiKey: string; apiBase?: string }) => qingqiu<{ ok: boolean; credential: PingtaiMiyaoXinxi }>(`/api/v1/platforms/${platformId}/credentials/primary`, { method: "PUT", body: JSON.stringify(input) }),
  deletePlatformCredential: (platformId: string) => qingqiu<{ ok: boolean; deleted: number }>(`/api/v1/platforms/${platformId}/credentials/primary`, { method: "DELETE" }),
  applications: () => qingqiu<{ items: YingyongXinxi[] }>("/api/v1/applications"),
  createApplication: (input: { name: string; defaultTaskType: YongtuLeixing; allowedCategories: string[]; allowMultimodalFallback: boolean; allowPaid: boolean; maxConcurrency: number }) => qingqiu<{ ok: boolean; app: YingyongXinxi; apiKey: string }>("/api/v1/applications", { method: "POST", body: JSON.stringify(input) }),
  deleteApplication: (appId: string) => qingqiu<{ ok: boolean; deleted: number }>(`/api/v1/applications/${appId}`, { method: "DELETE" }),
  rotateApplicationKey: (appId: string) => qingqiu<{ ok: boolean; apiKey: string }>(`/api/v1/applications/${appId}/keys/rotate`, { method: "POST" }),
  cleanup: (ids: string[]) => qingqiu<{ ok: boolean; items: LinshiWenjian[] }>("/api/v1/maintenance/temp-files/cleanup", {
    method: "POST",
    body: JSON.stringify({ ids, confirm: true }),
  }),
  updateAutomaticCleanup: (config: Pick<ZidongQingliPeizhi, "enabled" | "intervalHours" | "targetIds">) =>
    qingqiu<{ ok: boolean; automaticCleanup: ZidongQingliPeizhi }>("/api/v1/maintenance/automatic-cleanup", {
      method: "PUT",
      body: JSON.stringify(config),
    }),
  generateSkill: (target: SkillMubiao) => qingqiu<{ ok: boolean; result: SkillShengchengJieguo }>("/api/v1/skills/generate", {
    method: "POST",
    body: JSON.stringify({ target }),
  }),
  simulate: (allowPaid: boolean) => qingqiu<{ decision: string; reason: string; candidate: { id: string } | null }>("/api/v1/routing/simulate", {
    method: "POST",
    body: JSON.stringify({
      appId: "ui-simulator",
      requiredCapabilities: ["text", "tools"],
      estimatedUnits: 4000,
      allowPaid,
      candidates: [
        { id: "bailian-free", platformId: "aliyun-bailian", modelId: "qwen-demo", capabilityTags: ["text", "tools"], enabled: true, healthy: true, freeRemaining: 0, freeExpiresAt: null, estimatedPaidCost: 0.12 },
        { id: "deepseek-paid", platformId: "deepseek", modelId: "deepseek-demo", capabilityTags: ["text", "tools"], enabled: true, healthy: true, freeRemaining: 0, freeExpiresAt: null, estimatedPaidCost: 0.08 },
      ],
    }),
  }),
};
