import assert from "node:assert/strict";
import test from "node:test";
import { jiami_pingju, jiemi_pingju } from "../src/anquan_pingju.js";

test("Windows DPAPI 凭据能够加密并在当前用户下解密", { skip: process.platform !== "win32" }, () => {
  const secret = `m0-secret-${Date.now()}`;
  const cipherText = jiami_pingju(secret);
  assert.notEqual(cipherText, secret);
  assert.equal(jiemi_pingju(cipherText), secret);
});
