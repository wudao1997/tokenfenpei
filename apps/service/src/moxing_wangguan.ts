import { Readable } from "node:stream";
import type { FastifyReply } from "fastify";
import { huoqu_pingtai_miyao_neibu } from "./pingtai_miyao.js";
import { xuanze_zhineng_luyou } from "./zhineng_luyou.js";
import { jilu_moxing_429, jilu_moxing_yongliang } from "./sulv_xianzhi.js";
import { jilu_rizhi } from "./rizhi.js";
import { chaxun_wangguan_paichu, jilu_wangguan_guzhang } from "./moxing_wangguan_guzhang.js";
import { huoqu_pingtai_api_base, huoqu_xuni_moxing, pinjie_openai_lujing } from "./moxing_wangguan_peizhi.js";
import { jiesuan_moxing_edu, tuihui_moxing_edu, yuliu_moxing_edu } from "./edu_yuliu.js";

type ChatBody = Record<string, unknown> & { model?: string; messages?: unknown[]; stream?: boolean; max_tokens?: number; max_completion_tokens?: number };

export function tiqu_wangguan_wenben(messages: unknown[] | undefined) {
  const parts: string[] = [];
  let hasImage = false;
  for (const message of messages ?? []) {
    if (!message || typeof message !== "object") continue;
    const content = (message as { content?: unknown }).content;
    if (typeof content === "string") parts.push(content);
    else if (Array.isArray(content)) for (const item of content) {
      if (!item || typeof item !== "object") continue;
      const typed = item as { type?: string; text?: string };
      if (typeof typed.text === "string") parts.push(typed.text);
      if (typed.type === "image_url" || typed.type === "input_image") hasImage = true;
    }
  }
  return { prompt: parts.join("\n").slice(0, 2_000), hasImage, characters: parts.join("").length };
}

export function gusuan_wangguan_danwei(body: ChatBody) {
  const extracted = tiqu_wangguan_wenben(body.messages);
  const input = Math.max(1, Math.ceil(extracted.characters / 2));
  const output = Math.max(1, Number(body.max_completion_tokens ?? body.max_tokens ?? 1_000));
  return { ...extracted, estimatedUnits: input + output };
}

export function fenlei_shangyou_cuowu(status: number, text: string) {
  const compact = text.slice(0, 4_000);
  if (status === 429) return "rate_limit" as const;
  if ([400, 402, 403].includes(status) && /(free.?tier|quota|insufficient|exhaust|allocation|余额不足|额度|配额)/i.test(compact)) return "quota" as const;
  if (status >= 500) return "server" as const;
  return "fatal" as const;
}

function shangyou_token_yongliang(payload: unknown, fallback: number) {
  const usage = payload && typeof payload === "object" ? (payload as { usage?: { total_tokens?: number } }).usage : undefined;
  return Math.max(1, Number(usage?.total_tokens ?? fallback));
}

export async function zhuanfa_openai_duihua(appId: string, body: ChatBody, reply: FastifyReply) {
  const virtual = huoqu_xuni_moxing(body.model);
  const input = gusuan_wangguan_danwei(body);
  const excluded = new Set(chaxun_wangguan_paichu());
  let lastReason = "没有可用的免费模型";

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const route = xuanze_zhineng_luyou({ appId, taskType: virtual.taskType, prompt: input.prompt, hasImage: input.hasImage, estimatedUnits: input.estimatedUnits, excludedCandidates: [...excluded] });
    if (!route.candidate) return reply.code(503).send({ error: { message: route.reason, type: "token_manager_error", code: "NO_FREE_MODEL" } });
    const candidate = route.candidate;
    const credential = huoqu_pingtai_miyao_neibu(candidate.platformId);
    const apiBase = credential && huoqu_pingtai_api_base(candidate.platformId, credential.apiBase);
    if (!credential || !apiBase) {
      excluded.add(`${candidate.platformId}:${candidate.modelId}`);
      lastReason = "候选平台缺少 API Key 或 API Base";
      continue;
    }

    const quotaReservation = candidate.remaining === null
      ? { reserved: true, units: 0 }
      : yuliu_moxing_edu(candidate.accountId, candidate.modelId, candidate.category, input.estimatedUnits, candidate.reserve ?? 0);
    if (!quotaReservation.reserved) {
      excluded.add(`${candidate.platformId}:${candidate.modelId}`);
      lastReason = "并发请求预留额度失败";
      continue;
    }

    let upstream: Response;
    try {
      upstream = await fetch(pinjie_openai_lujing(apiBase, "chat/completions"), {
        method: "POST",
        redirect: "error",
        headers: { Authorization: `Bearer ${credential.apiKey}`, "Content-Type": "application/json", Accept: body.stream ? "text/event-stream" : "application/json" },
        body: JSON.stringify({ ...body, model: candidate.modelId }),
        signal: AbortSignal.timeout(180_000),
      });
    } catch {
      // 网络结果未知时保留预计用量扣减，宁可少用额度也不冒险把可能已计费的调用退回。
      jilu_wangguan_guzhang(candidate.platformId, candidate.modelId, "network", 30_000);
      excluded.add(`${candidate.platformId}:${candidate.modelId}`);
      lastReason = "上游网络连接失败";
      continue;
    }

    if (!upstream.ok) {
      const errorText = await upstream.text();
      tuihui_moxing_edu(candidate.accountId, candidate.modelId, candidate.category, quotaReservation.units);
      const category = fenlei_shangyou_cuowu(upstream.status, errorText);
      if (category === "rate_limit") jilu_moxing_429(candidate.platformId, candidate.modelId, "unknown");
      else if (category === "quota") jilu_wangguan_guzhang(candidate.platformId, candidate.modelId, "quota", 30 * 60_000);
      else if (category === "server") jilu_wangguan_guzhang(candidate.platformId, candidate.modelId, "server", 30_000);
      if (category !== "fatal") {
        excluded.add(`${candidate.platformId}:${candidate.modelId}`);
        lastReason = category === "quota" ? "上游明确报告额度不足" : category === "rate_limit" ? "上游触发速率限制" : "上游暂时不可用";
        continue;
      }
      return reply.code(upstream.status).send({ error: { message: "上游平台拒绝了请求，请检查该平台 API Key、API Base 与模型权限", type: "provider_error", code: "UPSTREAM_REJECTED" } });
    }

    reply.header("X-Token-Manager-Platform", candidate.platformId);
    reply.header("X-Token-Manager-Model", candidate.modelId);
    reply.header("X-Token-Manager-Switch-Count", String(attempt));
    jilu_rizhi("info", "model-gateway", "OpenAI 兼容网关已选择免费模型", { appId, platformId: candidate.platformId, modelId: candidate.modelId, category: candidate.category, switchCount: attempt });

    if (body.stream && upstream.body) {
      // 流开始后无法安全重试；先按保守估算记入速率窗口，额度仍以平台下一次同步为准。
      jilu_moxing_yongliang(candidate.platformId, candidate.modelId, input.estimatedUnits);
      reply.header("Content-Type", upstream.headers.get("content-type") || "text/event-stream; charset=utf-8");
      reply.header("Cache-Control", "no-cache");
      return reply.send(Readable.fromWeb(upstream.body as never));
    }

    const payload = await upstream.json().catch(() => null);
    const actualUnits = shangyou_token_yongliang(payload, input.estimatedUnits);
    jiesuan_moxing_edu(candidate.accountId, candidate.modelId, candidate.category, quotaReservation.units, actualUnits);
    jilu_moxing_yongliang(candidate.platformId, candidate.modelId, actualUnits);
    return reply.send(payload ?? { error: { message: "上游返回了无法解析的响应", type: "provider_error", code: "INVALID_UPSTREAM_RESPONSE" } });
  }
  return reply.code(503).send({ error: { message: `自动切换后仍无法完成请求：${lastReason}`, type: "token_manager_error", code: "ALL_CANDIDATES_FAILED" } });
}
