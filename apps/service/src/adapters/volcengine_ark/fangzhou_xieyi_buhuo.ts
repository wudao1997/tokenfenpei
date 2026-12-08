import fs from "node:fs";
import path from "node:path";
import type { BrowserContext, Response } from "playwright-core";
import { TUOMIN_BUHUO_MULU } from "../../lujing.js";
import { tuomin_json } from "../aliyun_bailian/bailian_xieyi_buhuo.js";
import { shipei_fangzhou_edu } from "./fangzhou_edu_shipeiqi.js";

const FANGZHOU_EDU_URL = "https://console.volcengine.com/ark/region:cn-beijing/openManagement?LLM=%7B%7D&advancedActiveKey=model";
const FENLEI_YEQIAN = ["语言模型", "语音模型", "视觉模型", "向量模型", "智能路由模型"];
const ZIDUAN_TEZHENG = /(model|name|provider|quota|remain|remaining|token|free|limit|expire|status)/i;

interface FangzhouHouxuan {
  category: string;
  url: string;
  status: number;
  score: number;
  arrayPaths: Array<{ path: string; count: number; score: number; keys: string[] }>;
  requestBody: unknown;
  body: unknown;
}

function yunxu_fangzhou_url(rawUrl: string) {
  try {
    const url = new URL(rawUrl);
    return url.protocol === "https:"
      && url.hostname === "console.volcengine.com"
      && url.pathname.endsWith("/ListModelChargeItems");
  } catch {
    return false;
  }
}

function tuomin_url(rawUrl: string) {
  const url = new URL(rawUrl);
  const keys = [...new Set(url.searchParams.keys())].sort();
  return `${url.origin}${url.pathname}${keys.length ? `?${keys.map((key) => `${encodeURIComponent(key)}=<redacted>`).join("&")}` : ""}`;
}

function duixiang_fenshu(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { score: 0, keys: [] as string[] };
  const keys = Object.keys(value as Record<string, unknown>);
  return { score: keys.filter((key) => ZIDUAN_TEZHENG.test(key)).length, keys };
}

function faxian_shuzu(value: unknown, currentPath = "$", depth = 0): Array<{ path: string; count: number; score: number; keys: string[] }> {
  if (!value || typeof value !== "object" || depth > 10) return [];
  const found: Array<{ path: string; count: number; score: number; keys: string[] }> = [];
  if (Array.isArray(value)) {
    const samples = value.slice(0, 8).map(duixiang_fenshu);
    const score = samples.reduce((sum, item) => sum + item.score, 0);
    const keys = [...new Set(samples.flatMap((item) => item.keys))];
    if (value.length > 0 && score >= 2) found.push({ path: currentPath, count: value.length, score, keys });
    for (const [index, item] of value.slice(0, 2).entries()) found.push(...faxian_shuzu(item, `${currentPath}[${index}]`, depth + 1));
  } else {
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) found.push(...faxian_shuzu(child, `${currentPath}.${key}`, depth + 1));
  }
  return found;
}

async function jiexi_xiangying(response: Response, category: string): Promise<FangzhouHouxuan | null> {
  if (!["xhr", "fetch"].includes(response.request().resourceType()) || !yunxu_fangzhou_url(response.url())) return null;
  const contentType = (await response.headerValue("content-type")) ?? "";
  if (!/json/i.test(contentType)) return null;
  if (Number(await response.headerValue("content-length") ?? 0) > 5_000_000) return null;
  try {
    const body = tuomin_json(await response.json());
    const arrayPaths = faxian_shuzu(body).sort((a, b) => b.score - a.score || b.count - a.count).slice(0, 15);
    const text = JSON.stringify(body);
    const fieldHits = [...text.matchAll(/"(?:model|name|provider|quota|remain|remaining|token|free|limit|expire|status)[^"]*"/gi)].length;
    const score = arrayPaths.reduce((sum, item) => sum + item.score, 0) + fieldHits;
    if (score < 4) return null;
    let requestBody: unknown = null;
    try { requestBody = tuomin_json(response.request().postDataJSON()); } catch { requestBody = "<non-json-or-empty>"; }
    return { category, url: tuomin_url(response.url()), status: response.status(), score, arrayPaths, requestBody, body };
  } catch {
    return null;
  }
}

// 仅保存脱敏后的额度候选响应；登录凭据和请求头从不进入采集文件。
export async function buhuo_fangzhou_edu_xieyi(context: BrowserContext) {
  const page = context.pages().find((item) => item.url().includes("console.volcengine.com/ark")) ?? context.pages()[0] ?? await context.newPage();
  const captured: FangzhouHouxuan[] = [];
  let category = "语言模型";
  const pending = new Set<Promise<void>>();
  const onResponse = (response: Response) => {
    const task = jiexi_xiangying(response, category).then((item) => { if (item) captured.push(item); });
    pending.add(task);
    void task.finally(() => pending.delete(task));
  };
  page.on("response", onResponse);
  try {
    await page.goto(FANGZHOU_EDU_URL, { waitUntil: "domcontentloaded", timeout: 30_000 });
    await page.waitForTimeout(5_000);
    await page.keyboard.press("Escape").catch(() => undefined);
    for (const label of FENLEI_YEQIAN.slice(1)) {
      category = label;
      const tab = page.getByText(label, { exact: true }).first();
      if (await tab.isVisible().catch(() => false)) {
        // 方舟可能显示 3.0 新手引导遮罩；目标页签已精确定位，可安全触发而不操作登录或验证弹窗。
        await tab.click({ force: true, timeout: 10_000 });
        await page.waitForTimeout(4_000);
      }
    }
    await Promise.allSettled([...pending]);
  } finally {
    page.off("response", onResponse);
  }
  const unique = [...new Map(captured.map((item) => [`${item.category}:${item.url}:${JSON.stringify(item.arrayPaths)}`, item])).values()]
    .sort((a, b) => b.score - a.score);
  fs.mkdirSync(TUOMIN_BUHUO_MULU, { recursive: true });
  const capturedAt = new Date().toISOString();
  const fileName = `fangzhou_candidates_${capturedAt.replace(/[:.]/g, "-")}.json`;
  fs.writeFileSync(path.join(TUOMIN_BUHUO_MULU, fileName), JSON.stringify({ capturedAt, responses: unique }, null, 2), "utf8");
  const records = shipei_fangzhou_edu(unique.map((item) => ({ requestBody: item.requestBody, body: item.body })), capturedAt);
  const domainMap: Record<string, string> = { LLM: "text", Audio: "speech", Speech: "speech", ComputerVision: "vision", Embedding: "embedding", Router: "routing" };
  const reportedTotals: Record<string, number> = {};
  for (const item of unique) {
    const request = item.requestBody as { Filter?: { FoundationModelTag?: { Domains?: unknown[] } } };
    const domain = request?.Filter?.FoundationModelTag?.Domains?.[0];
    const categoryId = typeof domain === "string" ? domainMap[domain] : null;
    const totalCount = (item.body as { Result?: { TotalCount?: unknown } })?.Result?.TotalCount;
    if (categoryId && typeof totalCount === "number") reportedTotals[categoryId] = Math.max(reportedTotals[categoryId] ?? 0, totalCount);
  }
  return { fileName, responseCount: unique.length, records, reportedTotals, candidates: unique.map(({ body: _body, ...item }) => item).slice(0, 40) };
}
