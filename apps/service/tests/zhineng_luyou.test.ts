import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

const testData = fs.mkdtempSync(path.join(os.tmpdir(), "token-router-test-"));
process.env.TOKEN_TOOL_DATA_DIR = testData;

test("用途识别优先采用显式类型并能识别代码提示词", async () => {
  const { shibie_diaoyong_yongtu } = await import("../src/yongtu_shibie.js");
  assert.deepEqual(shibie_diaoyong_yongtu({ taskType: "vision", prompt: "写代码" }), { taskType: "vision", source: "explicit" });
  assert.deepEqual(shibie_diaoyong_yongtu({ taskType: "auto", prompt: "帮我 debug TypeScript 函数" }), { taskType: "code", source: "rule" });
});

test("平台 API Key 只公开脱敏值，内部适配器可按当前用户解密", { skip: process.platform !== "win32" }, async () => {
  const { baocun_pingtai_miyao, chaxun_pingtai_miyao, huoqu_pingtai_miyao_neibu } = await import("../src/pingtai_miyao.js");
  const secret = "sk-test-only-1234567890";
  const saved = baocun_pingtai_miyao("aliyun-bailian", { apiKey: secret, alias: "测试密钥" });
  assert.equal(saved.maskedKey.includes(secret), false);
  assert.equal(JSON.stringify(chaxun_pingtai_miyao("aliyun-bailian")).includes(secret), false);
  assert.equal(huoqu_pingtai_miyao_neibu("aliyun-bailian")?.apiKey, secret);
});

test("文本免费额度不足时自动回退到允许的多模态免费模型", { skip: process.platform !== "win32" }, async () => {
  const { huoqu_shujuku, guanbi_shujuku } = await import("../src/shujuku.js");
  const { chuangjian_yingyong } = await import("../src/yingyong_guanli.js");
  const { xuanze_zhineng_luyou } = await import("../src/zhineng_luyou.js");
  const db = huoqu_shujuku();
  db.prepare("INSERT OR REPLACE INTO accounts (id,platform_id,alias,status) VALUES ('test-account','aliyun-bailian','测试','ready')").run();
  const insert = db.prepare(`INSERT OR REPLACE INTO model_quota_current
    (platform_id,account_id,model_id,display_name,category,unit,total,remaining,remaining_percent,quota_status,free_tier_only,has_free_quota,source,confidence,collected_at,route_eligible)
    VALUES ('aliyun-bailian','test-account',?,?,?,?,?,?,?,'VALID',1,1,'test','high',?,1)`);
  insert.run("text-low", "文本低额度", "text", "tokens", 100000, 1000, 1, new Date().toISOString());
  insert.run("multi-ready", "多模态可用", "multimodal", "tokens", 100000, 80000, 80, new Date().toISOString());
  const created = chuangjian_yingyong({ name: "路由测试", defaultTaskType: "text", allowedCategories: ["text"], allowMultimodalFallback: true, allowPaid: false });
  const result = xuanze_zhineng_luyou({ appId: created.app.id, taskType: "text", estimatedUnits: 2000 });
  assert.equal(result.decision, "free");
  assert.equal(result.candidate?.modelId, "multi-ready");
  assert.equal(result.candidate?.category, "multimodal");
  guanbi_shujuku();
});

test("单个模型触发 429 后只冷却该模型", async()=>{
  const { jilu_moxing_429, chaxun_moxing_sulv }=await import("../src/sulv_xianzhi.js");
  jilu_moxing_429("siliconflow","free-model-a","TPM");
  assert.equal(chaxun_moxing_sulv("siliconflow","free-model-a",1000,80000,1000).available,false);
  assert.equal(chaxun_moxing_sulv("siliconflow","free-model-b",1000,80000,1000).available,true);
});

test.after(async () => { const { guanbi_shujuku }=await import("../src/shujuku.js"); guanbi_shujuku(); fs.rmSync(testData, { recursive: true, force: true }); });
