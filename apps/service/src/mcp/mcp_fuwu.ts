import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { PINGTAI_MULU } from "../pingtai_mulu.js";
import { moni_luyou } from "../luyou_celue.js";
import { chaxun_linshi_wenjian, qingli_linshi_wenjian } from "../linshi_wenjian.js";
import { chaxun_zonglan } from "../zonglan_fuwu.js";
import { duqu_rizhi } from "../rizhi.js";
import { chaxun_moxing_edu } from "../edu_fuwu.js";
import { PINGTAI_DENGLU_PEIZHI } from "../pingtai_denglu_peizhi.js";
import { baocun_zidong_qingli_peizhi, chaxun_zidong_qingli_peizhi, qidong_zidong_qingli } from "../zidong_qingli.js";
import { shengcheng_token_guanli_skill } from "../skill_shengcheng.js";
import { chaxun_pingtai_miyao } from "../pingtai_miyao.js";
import { chaxun_yingyong, huoqu_yingyong } from "../yingyong_guanli.js";
import { shibie_diaoyong_yongtu } from "../yongtu_shibie.js";
import { xuanze_zhineng_luyou } from "../zhineng_luyou.js";
import { chaxun_moxing_sulv, jilu_moxing_429 } from "../sulv_xianzhi.js";
import { chaxun_quanpingtai_shuaxin, kaishi_quanpingtai_shuaxin } from "../quanpingtai_shuaxin.js";
import { chaxun_zhipu_denglu_zhenduan } from "../zhipu_denglu_zhenduan.js";
import { XUNI_MOXING_LIEBIAO } from "../moxing_wangguan_peizhi.js";
import { chaxun_wangguan_guzhang } from "../moxing_wangguan_guzhang.js";
import { chaxun_moxing_mianfei_anquan } from "../mianfei_anquan.js";

const server = new McpServer({ name: "模型额度管家", version: "0.1.0" });
const text = (value: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }] });

server.tool("chaxun_pingtai", "查询受支持平台、连接能力和当前接入状态，不返回凭据", {}, async () => text(PINGTAI_MULU.map((item) => ({ ...item, loginSupported: Boolean(PINGTAI_DENGLU_PEIZHI[item.id]) }))));
server.tool("chaxun_xitong_zhuangtai", "查询平台、账号、模型、额度快照和付费保护概览", {}, async () => text(chaxun_zonglan()));
server.tool("chaxun_pingtai_miyao_zhuangtai", "查询各平台 API Key 是否已配置及脱敏末尾，不返回或解密原始密钥", { platformId: z.string().default("") }, async ({ platformId }) => text(chaxun_pingtai_miyao(platformId || undefined)));
server.tool("chaxun_yingyong", "查询外部应用的用途、能力回退与付费权限，不返回应用调用密钥", {}, async () => text(chaxun_yingyong()));
server.tool("chaxun_moxing_wangguan", "查询本地 OpenAI 兼容网关的虚拟模型和临时冷却，不返回任何调用密钥", {}, async () => text({ baseUrl: "http://127.0.0.1:43120/v1", models: XUNI_MOXING_LIEBIAO, cooldowns: chaxun_wangguan_guzhang() }));
server.tool("chaxun_moxing_mianfei_anquan", "查询某个平台模型是否能被证明为安全免费；未知、过期、旧快照或未启用用完即停都会返回禁止路由", {platformId:z.string(),modelId:z.string(),estimatedUnits:z.number().positive().default(1000)}, async(input)=>text(chaxun_moxing_mianfei_anquan(input.platformId,input.modelId,input.estimatedUnits)));
server.tool("jiexi_diaoyong_yongtu", "使用本地规则识别文本、代码、视觉、语音或向量用途，不上传提示词", { taskType: z.enum(["auto","text","reasoning","code","long_text","translation","vision","ocr","multimodal","speech","embedding"]).default("auto"), endpoint: z.string().default(""), prompt: z.string().max(2000).default(""), hasImage: z.boolean().default(false), hasAudio: z.boolean().default(false), hasVideo: z.boolean().default(false) }, async (input) => text(shibie_diaoyong_yongtu(input)));
server.tool("chaxun_moxing_sulv", "查询单个模型当前本地 RPM/TPM 窗口、预计占用和冷却状态", { platformId:z.string(),modelId:z.string(),rpmLimit:z.number().positive().nullable(),tpmLimit:z.number().positive().nullable(),estimatedTokens:z.number().nonnegative().default(0) }, async(input)=>text(chaxun_moxing_sulv(input.platformId,input.modelId,input.rpmLimit,input.tpmLimit,input.estimatedTokens)));
server.tool("jilu_moxing_xianliu", "仅在真实上游返回 429 后记录对应模型冷却；不会停用整个平台", { platformId:z.string(),modelId:z.string(),limitType:z.enum(["RPM","TPM","RPH","RPD","TPD","IPM","IPD","unknown"]).default("unknown"),observed429:z.boolean() }, async({platformId,modelId,limitType,observed429})=>text(observed429?jilu_moxing_429(platformId,modelId,limitType):{error:"必须确认真实观察到 429"}));
server.tool("shuaxin_quanbu_yilianjie_pingtai","串行刷新全部已连接平台；会话失效时打开一个受管浏览器等待用户验证，成功后自动关闭",{},async()=>text(kaishi_quanpingtai_shuaxin()));
server.tool("chaxun_quanpingtai_shuaxin","查询全平台刷新进度、当前等待登录的平台及各平台结果",{},async()=>text(chaxun_quanpingtai_shuaxin()));
server.tool("chaxun_zhipu_denglu_zhenduan", "查询智谱手机号登录是否遇到官方短信接口 405；只返回脱敏状态和替代登录建议", {}, async () => text(chaxun_zhipu_denglu_zhenduan()));
server.tool("xuanze_moxing_luyou", "按应用策略和本地真实额度选择同类型免费模型，必要时回退兼容多模态；不执行模型调用", { appId: z.string(), taskType: z.enum(["auto","text","reasoning","code","long_text","translation","vision","ocr","multimodal","speech","embedding"]).default("auto"), estimatedUnits: z.number().positive().default(1000), hasImage: z.boolean().default(false), hasAudio: z.boolean().default(false), hasVideo: z.boolean().default(false) }, async (input) => {
  if (!huoqu_yingyong(input.appId)) return text({ error: "应用不存在或已停用" });
  return text(xuanze_zhineng_luyou(input));
});
server.tool(
  "chaxun_moxing_edu",
  "查询本地已同步的模型免费额度；数值保持平台原始单位，不返回登录凭据",
  { platformId: z.string().default(""), category: z.enum(["all", "text", "vision", "multimodal", "speech", "embedding", "routing"]).default("all"), search: z.string().default("") },
  async ({ platformId, category, search }) => text(chaxun_moxing_edu(category, search, platformId || undefined)),
);
server.tool("chaxun_rizhi", "查询最近的脱敏运行日志", { limit: z.number().int().min(1).max(500).default(100) }, async ({ limit }) => text(await duqu_rizhi(limit)));
server.tool(
  "moni_luyou",
  "模拟免费优先路由；默认禁止付费，只有 allowPaid=true 才可进入付费候选",
  {
    appId: z.string(),
    requiredCapabilities: z.array(z.string()).default([]),
    estimatedUnits: z.number().nonnegative(),
    allowPaid: z.boolean().default(false),
    candidates: z.array(z.object({
      id: z.string(), platformId: z.string(), modelId: z.string(), capabilityTags: z.array(z.string()),
      enabled: z.boolean(), healthy: z.boolean(), freeRemaining: z.number().nullable(),
      freeExpiresAt: z.string().nullable(), estimatedPaidCost: z.number(),
    })),
  },
  async (input) => text(moni_luyou(input)),
);
server.tool("chaxun_linshi_wenjian", "统计允许清理的开发临时目录", {}, async () => text(await chaxun_linshi_wenjian()));
server.tool(
  "shengcheng_skill",
  "生成供 OpenClaw、Hermes 或两者通用的模型额度管家 SKILL ZIP 包；不包含凭据",
  { target: z.enum(["openclaw", "hermes", "universal"]).default("universal") },
  async ({ target }) => text(shengcheng_token_guanli_skill(target)),
);
server.tool("chaxun_zidong_qingli", "查询定时自动清理是否启用、执行周期、白名单范围和下次执行时间", {}, async () => text(chaxun_zidong_qingli_peizhi()));
server.tool(
  "shezhi_zidong_qingli",
  "设置定时自动清理计划；目录只能使用安全白名单中的 .tmp、logs、captures_sanitized",
  { enabled: z.boolean(), intervalHours: z.number().int().min(1).max(720), targetIds: z.array(z.enum([".tmp", "logs", "captures_sanitized"])).min(1) },
  async ({ enabled, intervalHours, targetIds }) => {
    const config = baocun_zidong_qingli_peizhi(enabled, intervalHours, targetIds);
    qidong_zidong_qingli();
    return text(config);
  },
);
server.tool(
  "qingli_linshi_wenjian",
  "清理白名单内的临时目录，必须显式 confirm=true",
  { ids: z.array(z.string()), confirm: z.boolean() },
  async ({ ids, confirm }) => confirm ? text(await qingli_linshi_wenjian(ids)) : text({ error: "必须明确确认" }),
);

await server.connect(new StdioServerTransport());
