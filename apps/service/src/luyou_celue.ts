import type { LuyouHouXuan, LuyouJieguo, LuyouQingqiu } from "./leixing.js";

const ANQUAN_YULIANG = 1.1;

function nengli_pipei(candidate: LuyouHouXuan, required: string[]) {
  return required.every((tag) => candidate.capabilityTags.includes(tag));
}

export function moni_luyou(request: LuyouQingqiu): LuyouJieguo {
  const skipped: LuyouJieguo["skipped"] = [];
  const available = request.candidates.filter((candidate) => {
    if (!candidate.enabled) {
      skipped.push({ id: candidate.id, reason: "候选模型已停用" });
      return false;
    }
    if (!candidate.healthy) {
      skipped.push({ id: candidate.id, reason: "候选模型当前不健康" });
      return false;
    }
    if (!nengli_pipei(candidate, request.requiredCapabilities)) {
      skipped.push({ id: candidate.id, reason: "不满足应用的能力硬条件" });
      return false;
    }
    return true;
  });

  const requiredUnits = Math.ceil(Math.max(0, request.estimatedUnits) * ANQUAN_YULIANG);
  const free = available
    .filter((candidate) => candidate.freeRemaining !== null && candidate.freeRemaining >= requiredUnits)
    .sort((a, b) => {
      const aExpiry = a.freeExpiresAt ? Date.parse(a.freeExpiresAt) : Number.MAX_SAFE_INTEGER;
      const bExpiry = b.freeExpiresAt ? Date.parse(b.freeExpiresAt) : Number.MAX_SAFE_INTEGER;
      return aExpiry - bExpiry || (b.freeRemaining ?? 0) - (a.freeRemaining ?? 0);
    });

  if (free[0]) {
    return { decision: "free", candidate: free[0], reason: "满足能力要求，并优先使用可覆盖本次请求且最早到期的免费额度", skipped };
  }

  for (const candidate of available) {
    if (candidate.freeRemaining !== null && candidate.freeRemaining < requiredUnits) {
      skipped.push({ id: candidate.id, reason: `免费额度不足，需要至少 ${requiredUnits} 个计量单位（含安全余量）` });
    }
  }

  if (!request.allowPaid) {
    return { decision: "stopped", candidate: null, reason: "免费额度不可用，且该应用未明确授权付费调用", skipped };
  }

  const paid = available
    .filter((candidate) => Number.isFinite(candidate.estimatedPaidCost))
    .sort((a, b) => a.estimatedPaidCost - b.estimatedPaidCost);
  if (paid[0]) {
    return { decision: "paid", candidate: paid[0], reason: "免费额度不可用；该应用已授权付费，选择预计成本最低的健康候选", skipped };
  }
  return { decision: "stopped", candidate: null, reason: "没有可用的免费或付费候选模型", skipped };
}
