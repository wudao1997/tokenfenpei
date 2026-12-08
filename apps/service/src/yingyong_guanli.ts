import crypto from "node:crypto";
import { huoqu_shujuku } from "./shujuku.js";

export const YONGTU_LEIXING = ["text", "reasoning", "code", "long_text", "translation", "vision", "ocr", "multimodal", "speech", "embedding"] as const;
export type YongtuLeixing = typeof YONGTU_LEIXING[number];

export interface YingyongShuru {
  name: string;
  defaultTaskType?: YongtuLeixing;
  allowedCategories?: string[];
  allowMultimodalFallback?: boolean;
  allowPaid?: boolean;
  dailyBudget?: number;
  monthlyBudget?: number;
  maxConcurrency?: number;
}

interface YingyongHang {
  id: string; name: string; api_key_hash: string | null; allow_paid: number; daily_budget: number; monthly_budget: number;
  status: string; default_task_type: YongtuLeixing; allowed_categories: string; allow_multimodal_fallback: number;
  max_concurrency: number; created_at: string; updated_at: string;
}

function hashKey(key: string) { return crypto.createHash("sha256").update(key, "utf8").digest("hex"); }
function queren_shuru(input: YingyongShuru) {
  const name = input.name?.trim();
  if (!name || name.length > 80) throw new Error("应用名称长度必须在 1 到 80 个字符之间");
  const task = input.defaultTaskType ?? "text";
  if (!YONGTU_LEIXING.includes(task)) throw new Error("不支持的默认用途");
  const categories = [...new Set(input.allowedCategories?.length ? input.allowedCategories : [task === "embedding" ? "embedding" : task === "speech" ? "speech" : task === "vision" || task === "ocr" ? "vision" : task === "multimodal" ? "multimodal" : "text"])]
    .filter((item) => ["text", "vision", "multimodal", "speech", "embedding"].includes(item));
  if (!categories.length) throw new Error("至少允许一种模型分类");
  return {
    name, task, categories,
    allowMultimodalFallback: input.allowMultimodalFallback !== false,
    allowPaid: input.allowPaid === true,
    dailyBudget: Math.max(0, Number(input.dailyBudget ?? 0)),
    monthlyBudget: Math.max(0, Number(input.monthlyBudget ?? 0)),
    maxConcurrency: Math.min(100, Math.max(1, Math.floor(Number(input.maxConcurrency ?? 2)))),
  };
}

function gongkai(row: YingyongHang) {
  return {
    id: row.id, name: row.name, status: row.status, allowPaid: Boolean(row.allow_paid), dailyBudget: row.daily_budget,
    monthlyBudget: row.monthly_budget, defaultTaskType: row.default_task_type,
    allowedCategories: JSON.parse(row.allowed_categories) as string[], allowMultimodalFallback: Boolean(row.allow_multimodal_fallback),
    maxConcurrency: row.max_concurrency, hasApiKey: Boolean(row.api_key_hash), createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

export function chaxun_yingyong() {
  return (huoqu_shujuku().prepare("SELECT * FROM client_apps ORDER BY created_at DESC").all() as YingyongHang[]).map(gongkai);
}

export function chuangjian_yingyong(input: YingyongShuru) {
  const value = queren_shuru(input);
  const id = `app_${crypto.randomUUID()}`;
  const apiKey = `tm_app_${crypto.randomBytes(24).toString("base64url")}`;
  huoqu_shujuku().prepare(`INSERT INTO client_apps
    (id,name,api_key_hash,allow_paid,daily_budget,monthly_budget,status,default_task_type,allowed_categories,allow_multimodal_fallback,max_concurrency,updated_at)
    VALUES (?,?,?,?,?,?,'active',?,?,?,?,CURRENT_TIMESTAMP)`)
    .run(id, value.name, hashKey(apiKey), Number(value.allowPaid), value.dailyBudget, value.monthlyBudget, value.task, JSON.stringify(value.categories), Number(value.allowMultimodalFallback), value.maxConcurrency);
  const app = chaxun_yingyong().find((item) => item.id === id)!;
  return { app, apiKey };
}

export function gengxin_yingyong(id: string, input: YingyongShuru) {
  const value = queren_shuru(input);
  const result = huoqu_shujuku().prepare(`UPDATE client_apps SET name=?,allow_paid=?,daily_budget=?,monthly_budget=?,default_task_type=?,allowed_categories=?,allow_multimodal_fallback=?,max_concurrency=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`)
    .run(value.name, Number(value.allowPaid), value.dailyBudget, value.monthlyBudget, value.task, JSON.stringify(value.categories), Number(value.allowMultimodalFallback), value.maxConcurrency, id);
  if (!result.changes) throw new Error("应用不存在");
  return chaxun_yingyong().find((item) => item.id === id)!;
}

export function lunhuan_yingyong_miyao(id: string) {
  const apiKey = `tm_app_${crypto.randomBytes(24).toString("base64url")}`;
  const result = huoqu_shujuku().prepare("UPDATE client_apps SET api_key_hash=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").run(hashKey(apiKey), id);
  if (!result.changes) throw new Error("应用不存在");
  return { apiKey };
}

export function shanchu_yingyong(id: string) {
  return { deleted: huoqu_shujuku().prepare("DELETE FROM client_apps WHERE id=?").run(id).changes };
}

export function yanzheng_yingyong_miyao(apiKey: string) {
  if (!apiKey.startsWith("tm_app_")) return null;
  const row = huoqu_shujuku().prepare("SELECT * FROM client_apps WHERE api_key_hash=? AND status='active'").get(hashKey(apiKey)) as YingyongHang | undefined;
  return row ? gongkai(row) : null;
}

export function huoqu_yingyong(id: string) {
  const row = huoqu_shujuku().prepare("SELECT * FROM client_apps WHERE id=? AND status='active'").get(id) as YingyongHang | undefined;
  return row ? gongkai(row) : null;
}
