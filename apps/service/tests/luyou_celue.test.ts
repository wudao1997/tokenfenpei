import assert from "node:assert/strict";
import test from "node:test";
import { moni_luyou } from "../src/luyou_celue.js";
import type { LuyouHouXuan } from "../src/leixing.js";

const base: LuyouHouXuan = {
  id: "free-later", platformId: "a", modelId: "m1", capabilityTags: ["text", "tools"],
  enabled: true, healthy: true, freeRemaining: 20_000, freeExpiresAt: "2026-09-01T00:00:00Z", estimatedPaidCost: 0.2,
};

test("优先选择能够覆盖请求且更早到期的免费额度", () => {
  const result = moni_luyou({
    appId: "app", requiredCapabilities: ["text"], estimatedUnits: 1000, allowPaid: false,
    candidates: [base, { ...base, id: "free-sooner", freeExpiresAt: "2026-08-01T00:00:00Z" }],
  });
  assert.equal(result.decision, "free");
  assert.equal(result.candidate?.id, "free-sooner");
});

test("免费额度不足且未授权付费时必须停止", () => {
  const result = moni_luyou({
    appId: "app", requiredCapabilities: ["text"], estimatedUnits: 1000, allowPaid: false,
    candidates: [{ ...base, freeRemaining: 100 }],
  });
  assert.equal(result.decision, "stopped");
  assert.match(result.reason, /未明确授权付费/);
});

test("只有显式授权后才选择最低成本付费候选", () => {
  const result = moni_luyou({
    appId: "app", requiredCapabilities: ["text"], estimatedUnits: 1000, allowPaid: true,
    candidates: [{ ...base, id: "expensive", freeRemaining: 0, estimatedPaidCost: 1 }, { ...base, id: "cheap", freeRemaining: 0, estimatedPaidCost: 0.2 }],
  });
  assert.equal(result.decision, "paid");
  assert.equal(result.candidate?.id, "cheap");
});

test("能力不匹配的模型不能进入路由", () => {
  const result = moni_luyou({
    appId: "app", requiredCapabilities: ["vision"], estimatedUnits: 100, allowPaid: true, candidates: [base],
  });
  assert.equal(result.decision, "stopped");
  assert.match(result.skipped[0]?.reason ?? "", /能力硬条件/);
});
