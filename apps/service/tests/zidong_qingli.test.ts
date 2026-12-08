import test from "node:test";
import assert from "node:assert/strict";
import { jisuan_xiaci_qingli } from "../src/zidong_qingli.js";

test("自动清理按配置小时数计算下一次执行时间", () => {
  const now = new Date("2026-07-20T00:00:00.000Z");
  assert.equal(jisuan_xiaci_qingli(now, 72), "2026-07-23T00:00:00.000Z");
  assert.equal(jisuan_xiaci_qingli(now, 6), "2026-07-20T06:00:00.000Z");
});
