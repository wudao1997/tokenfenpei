import assert from "node:assert/strict";
import test from "node:test";
import { shipei_bailian_edu } from "../src/adapters/aliyun_bailian/bailian_edu_shipeiqi.js";

test("映射百炼免费额度字段并保留平台原始数值", () => {
  const body = { data: { DataV2: { data: { data: { freeTierQuotas: [{
    model: "deepseek-v4-flash", quotaInitTotal: 1_000_000, quotaTotal: 926_569,
    quotaTotalPercentage: 92.6569, quotaValidityPeriod: 1784822400000,
    quotaStatus: "VALID", freeTierOnly: false,
  }] } } } } };
  const [item] = shipei_bailian_edu(body, "text", "2026-07-18T00:00:00.000Z");
  assert.equal(item?.modelId, "deepseek-v4-flash");
  assert.equal(item?.remaining, 926_569);
  assert.equal(item?.total, 1_000_000);
  assert.equal(item?.hasFreeQuota, true);
  assert.equal(item?.unit, "platform_original");
});

test("无免费额度模型保持空值而不是伪造为零", () => {
  const body = { data: { DataV2: { data: { data: { freeTierQuotas: [{ model: "no-free", quotaStatus: "UNKNOWN", freeTierOnly: true }] } } } } };
  const [item] = shipei_bailian_edu(body, "multimodal");
  assert.equal(item?.remaining, null);
  assert.equal(item?.total, null);
  assert.equal(item?.hasFreeQuota, false);
});
