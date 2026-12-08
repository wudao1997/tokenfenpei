import assert from "node:assert/strict";
import test from "node:test";
import { jisuan_zonglan_edu_shiyonglv } from "../src/zonglan_edu_tongji.js";

test("总览按模型剩余比例计算平均使用率并忽略未知额度", () => {
  assert.deepEqual(jisuan_zonglan_edu_shiyonglv([
    { remainingPercent: 100 }, { remainingPercent: 50 }, { remainingPercent: null },
  ]), { usagePercent: 25, remainingPercent: 75, measuredModels: 2 });
});

test("没有可计算额度时不伪造为 0%", () => {
  assert.deepEqual(jisuan_zonglan_edu_shiyonglv([{ remainingPercent: null }]), {
    usagePercent: null, remainingPercent: null, measuredModels: 0,
  });
});

