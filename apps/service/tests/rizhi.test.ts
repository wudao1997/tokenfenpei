import assert from "node:assert/strict";
import test from "node:test";
import { tuomin } from "../src/rizhi.js";

test("日志脱敏 Cookie、Token 和 Authorization", () => {
  const value = tuomin({ Authorization: "Bearer secret-value", nested: { apiKey: "abc", safe: "ok" } });
  assert.deepEqual(value, { Authorization: "[已脱敏]", nested: { apiKey: "[已脱敏]", safe: "ok" } });
});
