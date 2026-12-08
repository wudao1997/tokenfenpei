import { jiemi_pingju, jiami_pingju } from "./anquan_pingju.js";
import { huoqu_shujuku } from "./shujuku.js";
import { PINGTAI_MULU } from "./pingtai_mulu.js";

export interface PingtaiMiyaoBaocun {
  alias?: string;
  apiKey: string;
  apiBase?: string;
}

interface PingtaiMiyaoHang {
  id: string;
  platform_id: string;
  alias: string;
  encrypted_payload: string;
  masked_key: string;
  api_base: string | null;
  status: string;
  last_validated_at: string | null;
  updated_at: string;
}

function queren_pingtai(platformId: string) {
  if (!PINGTAI_MULU.some((item) => item.id === platformId)) throw new Error("不支持的平台");
}

function guifan_api_base(value?: string) {
  const input = value?.trim();
  if (!input) return null;
  const url = new URL(input);
  if (url.username || url.password || url.search) throw new Error("API 地址不能包含用户名、密码或查询参数");
  const local = url.hostname === "127.0.0.1" || url.hostname === "localhost";
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) throw new Error("API 地址必须使用 HTTPS；仅本机地址允许 HTTP");
  url.hash = "";
  return url.toString().replace(/\/$/, "");
}

function zhedie_miyao(value: string) {
  const compact = value.trim();
  const tail = compact.slice(-4);
  return compact.length <= 8 ? `****${tail}` : `${compact.slice(0, 3)}••••${tail}`;
}

function gongkai_xinxi(row: PingtaiMiyaoHang) {
  return {
    id: row.id,
    platformId: row.platform_id,
    alias: row.alias,
    maskedKey: row.masked_key,
    apiBase: row.api_base,
    status: row.status,
    lastValidatedAt: row.last_validated_at,
    updatedAt: row.updated_at,
  };
}

export function chaxun_pingtai_miyao(platformId?: string) {
  const db = huoqu_shujuku();
  const rows = (platformId
    ? db.prepare("SELECT * FROM platform_api_credentials WHERE platform_id = ? ORDER BY updated_at DESC").all(platformId)
    : db.prepare("SELECT * FROM platform_api_credentials ORDER BY updated_at DESC").all()) as PingtaiMiyaoHang[];
  return rows.map(gongkai_xinxi);
}

export function baocun_pingtai_miyao(platformId: string, input: PingtaiMiyaoBaocun) {
  queren_pingtai(platformId);
  const apiKey = input.apiKey?.trim();
  if (!apiKey || apiKey.length < 8 || apiKey.length > 4096) throw new Error("API Key 长度必须在 8 到 4096 个字符之间");
  if (/\s/.test(apiKey)) throw new Error("API Key 不能包含空格或换行");
  const apiBase = guifan_api_base(input.apiBase);
  const alias = input.alias?.trim().slice(0, 60) || "主 API Key";
  const id = `${platformId}-primary-api`;
  const encrypted = jiami_pingju(JSON.stringify({ apiKey }));
  huoqu_shujuku().prepare(`
    INSERT INTO platform_api_credentials (id, platform_id, alias, encrypted_payload, masked_key, api_base, status)
    VALUES (?, ?, ?, ?, ?, ?, 'stored')
    ON CONFLICT(id) DO UPDATE SET alias=excluded.alias, encrypted_payload=excluded.encrypted_payload,
      masked_key=excluded.masked_key, api_base=excluded.api_base, status='stored', last_validated_at=NULL,
      updated_at=CURRENT_TIMESTAMP
  `).run(id, platformId, alias, encrypted, zhedie_miyao(apiKey), apiBase);
  return chaxun_pingtai_miyao(platformId)[0]!;
}

export function shanchu_pingtai_miyao(platformId: string) {
  queren_pingtai(platformId);
  return { deleted: huoqu_shujuku().prepare("DELETE FROM platform_api_credentials WHERE platform_id = ?").run(platformId).changes };
}

// 仅供后续平台调用适配器在进程内使用，绝不通过 REST、MCP 或日志返回。
export function huoqu_pingtai_miyao_neibu(platformId: string) {
  const row = huoqu_shujuku().prepare("SELECT encrypted_payload, api_base FROM platform_api_credentials WHERE platform_id = ? LIMIT 1").get(platformId) as { encrypted_payload: string; api_base: string | null } | undefined;
  if (!row) return null;
  const payload = JSON.parse(jiemi_pingju(row.encrypted_payload)) as { apiKey: string };
  return { apiKey: payload.apiKey, apiBase: row.api_base };
}

export function tongji_pingtai_miyao() {
  const rows = huoqu_shujuku().prepare("SELECT platform_id, masked_key, status, updated_at FROM platform_api_credentials").all() as Array<{ platform_id: string; masked_key: string; status: string; updated_at: string }>;
  return new Map(rows.map((row) => [row.platform_id, { apiCredentialConfigured: true, maskedApiKey: row.masked_key, credentialStatus: row.status, credentialUpdatedAt: row.updated_at }]));
}
