import fs from "node:fs";
import path from "node:path";
import type { BrowserContext, Response } from "playwright-core";
import { TUOMIN_BUHUO_MULU } from "../../lujing.js";
import { shipei_bailian_edu, type BailianEduFenlei, type BailianEduJilu } from "./bailian_edu_shipeiqi.js";

const MINGAN_JIAN = /^(authorization|cookie|set-cookie|password|passwd|secret|access[_-]?key|phone|mobile|email|account|user|uid|aliyunid|identity)$/i;
const EDU_TEZHENG = /(quota|remain|remaining|total|expire|free|model|code|usage|balance)/i;
const FENLEI_YEQIAN = [
  { category: "vision", label: "视觉模型" },
  { category: "text", label: "大语言模型" },
  { category: "multimodal", label: "全模态模型" },
  { category: "speech", label: "语音模型" },
  { category: "embedding", label: "向量模型" },
] as const;

export interface TuominXiangying {
  category: string;
  url: string;
  status: number;
  score: number;
  arrayPaths: Array<{ path: string; count: number; score: number }>;
  body: unknown;
}

function yunxu_url(rawUrl: string) {
  try {
    const url = new URL(rawUrl);
    // 已完成字段映射后收紧为唯一额度接口，不采集账号中心或其他控制台响应。
    return url.protocol === "https:" && url.hostname === "bailian-cs.console.aliyun.com" && url.pathname === "/data/api.json";
  } catch {
    return false;
  }
}

async function shifou_edu_jieguo(response: Response) {
  if (!["xhr", "fetch"].includes(response.request().resourceType()) || !yunxu_url(response.url())) return false;
  try {
    const body = await response.json() as { data?: { DataV2?: { data?: { data?: { freeTierQuotas?: unknown } } } } };
    return Array.isArray(body?.data?.DataV2?.data?.data?.freeTierQuotas);
  } catch {
    return false;
  }
}

function tuomin_url(rawUrl: string) {
  const url = new URL(rawUrl);
  const queryKeys = [...new Set([...url.searchParams.keys()])].sort();
  return `${url.origin}${url.pathname}${queryKeys.length ? `?${queryKeys.map((key) => `${encodeURIComponent(key)}=<redacted>`).join("&")}` : ""}`;
}

export function tuomin_json(value: unknown, depth = 0): unknown {
  if (depth > 12) return "<max-depth>";
  if (Array.isArray(value)) return value.slice(0, 500).map((item) => tuomin_json(item, depth + 1));
  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      result[key] = MINGAN_JIAN.test(key) ? "<redacted>" : tuomin_json(child, depth + 1);
    }
    return result;
  }
  if (typeof value === "string" && /(?:\+?86[- ]?)?1[3-9]\d{9}|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/.test(value)) return "<redacted>";
  return value;
}

function duixiang_fenshu(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return 0;
  const keys = Object.keys(value as Record<string, unknown>);
  return keys.reduce((sum, key) => sum + (EDU_TEZHENG.test(key) ? 1 : 0), 0);
}

function faxian_shuzu(value: unknown, currentPath = "$", depth = 0): Array<{ path: string; count: number; score: number }> {
  if (depth > 10 || !value || typeof value !== "object") return [];
  const found: Array<{ path: string; count: number; score: number }> = [];
  if (Array.isArray(value)) {
    const score = value.slice(0, 10).reduce((sum, item) => sum + duixiang_fenshu(item), 0);
    if (value.length > 0 && score > 0) found.push({ path: currentPath, count: value.length, score });
    for (const [index, item] of value.slice(0, 3).entries()) found.push(...faxian_shuzu(item, `${currentPath}[${index}]`, depth + 1));
  } else {
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) found.push(...faxian_shuzu(child, `${currentPath}.${key}`, depth + 1));
  }
  return found;
}

async function jiexi_xiangying(response: Response, category: string): Promise<TuominXiangying | null> {
  if (!["xhr", "fetch"].includes(response.request().resourceType())) return null;
  if (!yunxu_url(response.url())) return null;
  const contentType = (await response.headerValue("content-type")) ?? "";
  if (!/json/i.test(contentType)) return null;
  const contentLength = Number(await response.headerValue("content-length") ?? 0);
  if (contentLength > 5_000_000) return null;
  try {
    const body = tuomin_json(await response.json());
    const arrayPaths = faxian_shuzu(body).sort((a, b) => b.score - a.score || b.count - a.count).slice(0, 12);
    const text = JSON.stringify(body);
    const score = arrayPaths.reduce((sum, item) => sum + item.score, 0) + (text.match(EDU_TEZHENG)?.length ?? 0);
    if (score === 0) return null;
    return { category, url: tuomin_url(response.url()), status: response.status(), score, arrayPaths, body };
  } catch {
    return null;
  }
}

// 采集文件只含脱敏后的响应体和去值 URL，绝不保存请求头、Cookie 与登录凭据。
export async function buhuo_bailian_edu_xieyi(context: BrowserContext) {
  const page = context.pages().find((item) => item.url().includes("bailian.console.aliyun.com")) ?? context.pages()[0] ?? await context.newPage();
  const captured: TuominXiangying[] = [];
  // 持久会话刚恢复时，默认大语言页的异步任务可能仍在运行；先排空它，避免结果错配到视觉页签。
  const initialReady = page.waitForResponse(shifou_edu_jieguo, { timeout: 30_000 }).catch(() => null);
  await page.goto("https://bailian.console.aliyun.com/cn-beijing?tab=costing-balance#/costing-balance/free-quota", { waitUntil: "domcontentloaded", timeout: 30_000 });
  await initialReady;
  await page.waitForTimeout(500);
  for (const item of FENLEI_YEQIAN) {
    const categoryResponses: TuominXiangying[] = [];
    let finish: (() => void) | undefined;
    const meaningful = new Promise<void>((resolve) => { finish = resolve; });
    const pending = new Set<Promise<void>>();
    const onResponse = (response: Response) => {
      const task = jiexi_xiangying(response, item.category).then((parsed) => {
        if (!parsed) return;
        categoryResponses.push(parsed);
        if (parsed.arrayPaths.some((pathItem) => pathItem.path.endsWith(".freeTierQuotas") && pathItem.count > 0)) finish?.();
      });
      pending.add(task);
      void task.finally(() => pending.delete(task));
    };
    page.on("response", onResponse);
    try {
      const tab = page.getByText(item.label, { exact: true }).first();
      await tab.waitFor({ state: "visible", timeout: 10_000 });
      await tab.click();
      await Promise.race([meaningful, page.waitForTimeout(20_000)]);
      await Promise.allSettled([...pending]);
      captured.push(...categoryResponses);
    } finally {
      page.off("response", onResponse);
    }
  }
  const unique = [...new Map(captured.map((item) => [`${item.category}:${item.url}:${JSON.stringify(item.arrayPaths)}`, item])).values()]
    .sort((a, b) => b.score - a.score);
  fs.mkdirSync(TUOMIN_BUHUO_MULU, { recursive: true });
  const fileName = `bailian_candidates_${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
  const filePath = path.join(TUOMIN_BUHUO_MULU, fileName);
  const capturedAt = new Date().toISOString();
  fs.writeFileSync(filePath, JSON.stringify({ capturedAt, responses: unique }, null, 2), "utf8");
  const records: BailianEduJilu[] = [];
  const capturedCategories: BailianEduFenlei[] = [];
  for (const category of FENLEI_YEQIAN.map((item) => item.category)) {
    const best = unique.filter((item) => item.category === category && item.arrayPaths.some((pathItem) => pathItem.path.endsWith(".freeTierQuotas")))
      .sort((a, b) => b.score - a.score)[0];
    if (!best) continue;
    capturedCategories.push(category);
    records.push(...shipei_bailian_edu(best.body, category, capturedAt));
  }
  return { fileName, responseCount: unique.length, capturedCategories, records, candidates: unique.map(({ body: _body, ...item }) => item).slice(0, 30) };
}
