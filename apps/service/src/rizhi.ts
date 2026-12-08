import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { RIZHI_MULU } from "./lujing.js";

const MINGAN_JIAN = /authorization|cookie|api[-_]?key|token|secret|password/i;

export function tuomin(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(tuomin);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, MINGAN_JIAN.test(key) ? "[已脱敏]" : tuomin(item)]),
    );
  }
  if (typeof value === "string") {
    return value.replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]+/gi, "$1[已脱敏]");
  }
  return value;
}

export function jilu_rizhi(level: "info" | "warn" | "error", module: string, message: string, detail?: unknown) {
  fs.mkdirSync(RIZHI_MULU, { recursive: true });
  const item = {
    time: new Date().toISOString(),
    level,
    module,
    message,
    detail: detail === undefined ? undefined : tuomin(detail),
  };
  fs.appendFileSync(path.join(RIZHI_MULU, "service.jsonl"), `${JSON.stringify(item)}\n`, "utf8");
  return item;
}

export async function duqu_rizhi(limit = 100) {
  try {
    const text = await fsp.readFile(path.join(RIZHI_MULU, "service.jsonl"), "utf8");
    return text.trim().split("\n").filter(Boolean).slice(-Math.max(1, Math.min(limit, 500))).reverse().map((line) => JSON.parse(line));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}
