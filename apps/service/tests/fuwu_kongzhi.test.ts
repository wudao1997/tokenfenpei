import assert from "node:assert/strict";
import test from "node:test";
import { huoqu_kongzhi_lingpai, yanzheng_kongzhi_lingpai } from "../src/fuwu_kongzhi.js";

test("服务停止控制令牌使用恒定时间比较并拒绝错误值", () => {
  const token = huoqu_kongzhi_lingpai();
  assert.equal(token.length, 64);
  assert.equal(yanzheng_kongzhi_lingpai(token), true);
  assert.equal(yanzheng_kongzhi_lingpai("wrong"), false);
  assert.equal(yanzheng_kongzhi_lingpai(undefined), false);
});
