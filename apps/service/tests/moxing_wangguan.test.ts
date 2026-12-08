import test from "node:test";
import assert from "node:assert/strict";
import { fenlei_shangyou_cuowu, gusuan_wangguan_danwei, tiqu_wangguan_wenben } from "../src/moxing_wangguan.js";
import { huoqu_xuni_moxing, pinjie_openai_lujing } from "../src/moxing_wangguan_peizhi.js";

test("网关从 OpenAI 消息中识别文本和图片并保守估算用量", () => {
  const extracted = tiqu_wangguan_wenben([{ role: "user", content: [{ type: "text", text: "请分析代码" }, { type: "image_url", image_url: { url: "data:image/png;base64,AA" } }] }]);
  assert.equal(extracted.hasImage, true);
  assert.match(extracted.prompt, /分析代码/);
  assert.ok(gusuan_wangguan_danwei({ messages: [{ role: "user", content: "123456" }], max_tokens: 50 }).estimatedUnits >= 53);
});

test("网关只对可重试的限流、额度和服务错误自动换路", () => {
  assert.equal(fenlei_shangyou_cuowu(429, "too many requests"), "rate_limit");
  assert.equal(fenlei_shangyou_cuowu(403, "AllocationQuota.FreeTierOnly exhausted"), "quota");
  assert.equal(fenlei_shangyou_cuowu(503, "unavailable"), "server");
  assert.equal(fenlei_shangyou_cuowu(401, "bad key"), "fatal");
});

test("虚拟模型和 OpenAI 兼容路径保持稳定", () => {
  assert.equal(huoqu_xuni_moxing("token-code").taskType, "code");
  assert.equal(huoqu_xuni_moxing("unknown").id, "token-auto");
  assert.equal(pinjie_openai_lujing("https://example.com/v1/", "chat/completions"), "https://example.com/v1/chat/completions");
});
