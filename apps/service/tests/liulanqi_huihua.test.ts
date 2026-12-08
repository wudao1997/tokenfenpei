import assert from "node:assert/strict";
import test from "node:test";
import { panduan_bailian_url } from "../src/liulanqi_huihua.js";
import { panduan_pingtai_kongzhitai_url } from "../src/pingtai_denglu_peizhi.js";

test("百炼控制台地址识别为已连接", () => {
  assert.equal(panduan_bailian_url("https://bailian.console.aliyun.com/?tab=costing-balance"), true);
});

test("四个新增平台只在各自官方控制台识别为已连接", () => {
  assert.equal(panduan_pingtai_kongzhitai_url("deepseek", "https://platform.deepseek.com/usage"), true);
  assert.equal(panduan_pingtai_kongzhitai_url("deepseek", "https://platform.deepseek.com/sign_in"), false);
  assert.equal(panduan_pingtai_kongzhitai_url("volcengine-ark", "https://console.volcengine.com/ark/region:ark+cn-beijing/overview"), true);
  assert.equal(panduan_pingtai_kongzhitai_url("volcengine-ark", "https://signin.volcengine.com/auth/login"), false);
  assert.equal(panduan_pingtai_kongzhitai_url("zhipu", "https://bigmodel.cn/console/overview"), true);
  assert.equal(panduan_pingtai_kongzhitai_url("tencent-hunyuan", "https://console.cloud.tencent.com/tokenhub/inference?serviceType="), true);
  assert.equal(panduan_pingtai_kongzhitai_url("siliconflow", "https://cloud.siliconflow.cn/me/models"), true);
});

test("智谱新控制台与 Moonshot 新旧域名能够正确识别", () => {
  assert.equal(panduan_pingtai_kongzhitai_url("zhipu", "https://open.bigmodel.cn/console/overview"), true);
  assert.equal(panduan_pingtai_kongzhitai_url("zhipu", "https://bigmodel.cn/console/overview"), true);
  assert.equal(panduan_pingtai_kongzhitai_url("zhipu", "https://open.bigmodel.cn/login"), false);
  assert.equal(panduan_pingtai_kongzhitai_url("moonshot", "https://platform.kimi.com/console"), true);
  assert.equal(panduan_pingtai_kongzhitai_url("moonshot", "https://platform.moonshot.cn/console/api-keys"), true);
  assert.equal(panduan_pingtai_kongzhitai_url("moonshot", "https://kimi.com/"), false);
});

test("登录页、其他域名和无效地址不识别为已连接", () => {
  assert.equal(panduan_bailian_url("https://account.aliyun.com/login/login.htm"), false);
  assert.equal(panduan_bailian_url("https://example.com/?tab=costing-balance"), false);
  assert.equal(panduan_bailian_url("not-a-url"), false);
});
