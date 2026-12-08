import assert from "node:assert/strict";
import test from "node:test";
import { panduan_zhipu_duanxin_405 } from "../src/zhipu_denglu_zhenduan.js";

test("仅识别智谱官方短信验证码 POST 的 405", () => {
  const url = "https://open.bigmodel.cn/api/biz/code/smsCode/TencentVerifyCaptcha";
  assert.equal(panduan_zhipu_duanxin_405({ url, status: 405, method: "POST", resourceType: "xhr" }), true);
  assert.equal(panduan_zhipu_duanxin_405({ url, status: 200, method: "POST", resourceType: "xhr" }), false);
  assert.equal(panduan_zhipu_duanxin_405({ url, status: 405, method: "GET", resourceType: "xhr" }), false);
  assert.equal(panduan_zhipu_duanxin_405({ url: "https://example.com/api/biz/code/smsCode/TencentVerifyCaptcha", status: 405, method: "POST", resourceType: "xhr" }), false);
});

