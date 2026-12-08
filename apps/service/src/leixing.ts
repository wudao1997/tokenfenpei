export type PingtaiZhuangtai = "planned" | "ready" | "warning" | "offline";

export interface PingtaiXinxi {
  id: string;
  name: string;
  shortName: string;
  models: string;
  priority: number;
  status: PingtaiZhuangtai;
  accountCount: number;
  source: "not_configured" | "official_api" | "browser_session" | "local_estimate" | "manual";
  lastUpdatedAt: string | null;
}

export interface LuyouHouXuan {
  id: string;
  platformId: string;
  modelId: string;
  capabilityTags: string[];
  enabled: boolean;
  healthy: boolean;
  freeRemaining: number | null;
  freeExpiresAt: string | null;
  estimatedPaidCost: number;
}

export interface LuyouQingqiu {
  appId: string;
  requiredCapabilities: string[];
  estimatedUnits: number;
  allowPaid: boolean;
  candidates: LuyouHouXuan[];
}

export interface LuyouJieguo {
  decision: "free" | "paid" | "stopped";
  candidate: LuyouHouXuan | null;
  reason: string;
  skipped: Array<{ id: string; reason: string }>;
}
