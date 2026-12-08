export interface Zonglan {
  platformCount: number;
  accountCount: number;
  activeAccounts: number;
  modelCount: number;
  freeQuotaHealthy: number;
  freeQuotaWarning: number;
  freeQuotaExhausted: number;
  freeQuotaUnavailable: number;
  freeQuotaUsagePercent: number | null;
  freeQuotaRemainingPercent: number | null;
  measuredQuotaModels: number;
  snapshotCount: number;
  paidToday: number;
  lastUpdatedAt: string | null;
  dataState: "empty" | "ready";
}

export interface Pingtai {
  id: string;
  name: string;
  shortName: string;
  models: string;
  priority: number;
  status: "planned" | "ready" | "warning" | "offline";
  accountCount: number;
  source: string;
  lastUpdatedAt: string | null;
  loginSupported: boolean;
  consoleUrl: string | null;
  apiCredentialConfigured: boolean;
  maskedApiKey: string | null;
  credentialStatus: string | null;
  credentialUpdatedAt?: string | null;
  loginIssue: ZhipuDengluWenti | null;
}

export interface ZhipuDengluWenti {
  code: "ZHIPU_SMS_METHOD_NOT_ALLOWED";
  status: 405;
  occurredAt: string;
  message: string;
  suggestion: string;
}

export interface PingtaiMiyaoXinxi {
  id: string; platformId: string; alias: string; maskedKey: string; apiBase: string | null;
  status: string; lastValidatedAt: string | null; updatedAt: string;
}

export type YongtuLeixing = "text" | "reasoning" | "code" | "long_text" | "translation" | "vision" | "ocr" | "multimodal" | "speech" | "embedding";
export interface YingyongXinxi {
  id: string; name: string; status: string; allowPaid: boolean; dailyBudget: number; monthlyBudget: number;
  defaultTaskType: YongtuLeixing; allowedCategories: string[]; allowMultimodalFallback: boolean;
  maxConcurrency: number; hasApiKey: boolean; createdAt: string; updatedAt: string;
}

export interface LinshiWenjian {
  id: string;
  path: string;
  bytes: number;
  safeToClean: boolean;
}

export interface ZidongQingliPeizhi {
  enabled: boolean;
  intervalHours: number;
  targetIds: string[];
  lastRunAt: string | null;
  nextRunAt: string | null;
  lastFreedBytes: number;
  lastStatus: "waiting" | "success" | "failed" | "disabled";
}

export interface Rizhi {
  time: string;
  level: "info" | "warn" | "error";
  module: string;
  message: string;
  detail?: unknown;
}

export type MoxingFenlei = "text" | "vision" | "multimodal" | "speech" | "embedding" | "routing";

export interface MoxingEduJilu {
  platformId: string;
  accountId: string;
  modelId: string;
  displayName: string;
  vendorName: string | null;
  category: MoxingFenlei;
  unit: "platform_original" | "tokens";
  total: number | null;
  remaining: number | null;
  remainingPercent: number | null;
  expiresAt: string | null;
  quotaStatus: string;
  freeTierOnly: boolean;
  hasFreeQuota: boolean;
  source: string;
  confidence: string;
  collectedAt: string;
  serviceId: string | null;
  region: string | null;
  serviceStatus: string | null;
  trialState: "active" | "claimable" | "exhausted" | "unsupported" | "unknown";
  billingModes: string[];
  rpmLimit: number | null;
  tpmLimit: number | null;
  priceStatus: string;
  promotionExpiresAt: string | null;
  freeAccess: boolean;
  routeEligible: boolean;
  quotaScope: string;
  quotaGroupId: string | null;
  routingSafety: { safe: boolean; code: string; reason: string; reserve?: number };
}

export interface MoxingEduZhaiyao {
  platformId: string;
  category: MoxingFenlei;
  totalModels: number;
  withFreeQuota: number;
  withoutFreeQuota: number;
  collectedAt: string;
}

export interface EduTongbuZhuangtai {
  platformId: string;
  category: MoxingFenlei;
  reportedCount: number | null;
  extractedCount: number;
  status: "complete" | "partial" | "empty";
  collectedAt: string;
}

export type QuanPingtaiShuaxinXiangZhuangtai = "pending" | "checking" | "waiting_login" | "syncing" | "success" | "login_timeout" | "skipped" | "error";
export interface QuanPingtaiShuaxinXiang {
  platformId:string;platformName:string;status:QuanPingtaiShuaxinXiangZhuangtai;message:string;
  modelCount:number|null;startedAt:string|null;finishedAt:string|null;
}
export interface QuanPingtaiShuaxinZhuangtai {
  runId:string|null;status:"idle"|"running"|"waiting_login"|"completed"|"partial";
  currentPlatformId:string|null;currentPlatformName:string|null;message:string;
  total:number;completed:number;succeeded:number;failed:number;startedAt:string|null;finishedAt:string|null;items:QuanPingtaiShuaxinXiang[];
}

export type SkillMubiao = "openclaw" | "hermes" | "universal";

export interface SkillShengchengJieguo {
  target: SkillMubiao;
  targetName: string;
  folderName: string;
  fileName: string;
  bytes: number;
  generatedAt: string;
  downloadUrl: string;
}

export interface MoxingWangguanXinxi {
  baseUrl: string;
  models: Array<{ id: string; taskType: YongtuLeixing | "auto"; description: string }>;
  cooldowns: Array<{ platformId: string; modelId: string; reason: string; expiresAt: string }>;
  paidProtection: string;
}
