import assert from "node:assert/strict";
import test from "node:test";
import { shipei_fangzhou_edu } from "../src/adapters/volcengine_ark/fangzhou_edu_shipeiqi.js";

test("方舟多个免费资源包合并为模型总额和剩余量", () => {
  const records = shipei_fangzhou_edu([{
    requestBody: { Filter: { FoundationModelTag: { Domains: ["LLM"] } } },
    body: { Result: { Items: [{
      FoundationModelName: "doubao-seed-evolving", DisplayName: "Doubao-Seed-Evolving", VendorName: "字节跳动", State: "Available",
      ResourcePackItems: [
        { Total: 500_000, Consumed: 0, Reclaimed: 0 },
        { Total: 5_000_000, Consumed: 100_000, Reclaimed: 0 },
      ],
    }] } },
  }], "2026-07-19T00:00:00.000Z");
  assert.equal(records[0]?.category, "text");
  assert.equal(records[0]?.total, 5_500_000);
  assert.equal(records[0]?.remaining, 5_400_000);
  assert.equal(records[0]?.unit, "tokens");
  assert.equal(records[0]?.hasFreeQuota, true);
});

test("方舟没有资源包时保持空额度而不是伪造为零", () => {
  const records = shipei_fangzhou_edu([{ requestBody: {}, body: { Result: { Items: [{ FoundationModelName: "doubao-smart-router", State: "Available" }] } } }]);
  assert.equal(records[0]?.category, "routing");
  assert.equal(records[0]?.total, null);
  assert.equal(records[0]?.remaining, null);
  assert.equal(records[0]?.hasFreeQuota, false);
});
