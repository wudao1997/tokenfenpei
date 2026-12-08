import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { SHUJU_MULU } from "./lujing.js";

const TOKEN_FILE = path.join(SHUJU_MULU, "service-control.token");

export function huoqu_kongzhi_lingpai() {
  fs.mkdirSync(SHUJU_MULU, { recursive: true });
  if (!fs.existsSync(TOKEN_FILE)) fs.writeFileSync(TOKEN_FILE, crypto.randomBytes(32).toString("hex"), { encoding: "utf8", mode: 0o600 });
  return fs.readFileSync(TOKEN_FILE, "utf8").trim();
}

export function yanzheng_kongzhi_lingpai(value: string | undefined) {
  if (!value) return false;
  const expected = Buffer.from(huoqu_kongzhi_lingpai());
  const actual = Buffer.from(value);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

export function kongzhi_lingpai_lujing() {
  return TOKEN_FILE;
}
