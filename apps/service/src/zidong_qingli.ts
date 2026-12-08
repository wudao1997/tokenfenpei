import { huoqu_shujuku } from "./shujuku.js";
import { chaxun_linshi_wenjian, huoqu_ke_qingli_ids, qingli_linshi_wenjian } from "./linshi_wenjian.js";
import { jilu_rizhi } from "./rizhi.js";

export interface ZidongQingliPeizhi {
  enabled: boolean;
  intervalHours: number;
  targetIds: string[];
  lastRunAt: string | null;
  nextRunAt: string | null;
  lastFreedBytes: number;
  lastStatus: "waiting" | "success" | "failed" | "disabled";
}

let timer: NodeJS.Timeout | null = null;

function jiexi_ids(raw: string) {
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function zhuanhuan(row: Record<string, unknown>): ZidongQingliPeizhi {
  return {
    enabled: Boolean(row.enabled),
    intervalHours: Number(row.interval_hours),
    targetIds: jiexi_ids(String(row.target_ids)),
    lastRunAt: row.last_run_at ? String(row.last_run_at) : null,
    nextRunAt: row.next_run_at ? String(row.next_run_at) : null,
    lastFreedBytes: Number(row.last_freed_bytes ?? 0),
    lastStatus: String(row.last_status) as ZidongQingliPeizhi["lastStatus"],
  };
}

export function chaxun_zidong_qingli_peizhi() {
  const row = huoqu_shujuku().prepare("SELECT * FROM automatic_cleanup_settings WHERE id = 1").get() as Record<string, unknown>;
  return zhuanhuan(row);
}

export function jisuan_xiaci_qingli(now: Date, intervalHours: number) {
  return new Date(now.getTime() + intervalHours * 60 * 60_000).toISOString();
}

export function baocun_zidong_qingli_peizhi(enabled: boolean, intervalHours: number, targetIds: string[]) {
  if (!Number.isInteger(intervalHours) || intervalHours < 1 || intervalHours > 720) throw new Error("自动清理周期必须在 1 到 720 小时之间");
  const allowed = new Set(huoqu_ke_qingli_ids());
  const uniqueIds = [...new Set(targetIds)];
  if (!uniqueIds.length || uniqueIds.some((id) => !allowed.has(id))) throw new Error("自动清理目录必须来自安全白名单");
  const nextRunAt = enabled ? jisuan_xiaci_qingli(new Date(), intervalHours) : null;
  huoqu_shujuku().prepare(`UPDATE automatic_cleanup_settings
    SET enabled = ?, interval_hours = ?, target_ids = ?, next_run_at = ?,
        last_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1`)
    .run(enabled ? 1 : 0, intervalHours, JSON.stringify(uniqueIds), nextRunAt, enabled ? "waiting" : "disabled");
  return chaxun_zidong_qingli_peizhi();
}

async function zhixing_zidong_qingli() {
  const config = chaxun_zidong_qingli_peizhi();
  if (!config.enabled) return;
  try {
    const before = await chaxun_linshi_wenjian();
    const selectedBytes = before.filter((item) => config.targetIds.includes(item.id)).reduce((sum, item) => sum + item.bytes, 0);
    await qingli_linshi_wenjian(config.targetIds);
    const completedAt = new Date();
    const nextRunAt = jisuan_xiaci_qingli(completedAt, config.intervalHours);
    huoqu_shujuku().prepare(`UPDATE automatic_cleanup_settings SET
      last_run_at = ?, next_run_at = ?, last_freed_bytes = ?, last_status = 'success', updated_at = CURRENT_TIMESTAMP WHERE id = 1`)
      .run(completedAt.toISOString(), nextRunAt, selectedBytes);
    jilu_rizhi("info", "automatic-cleanup", "定时自动清理已完成", { ids: config.targetIds, freedBytes: selectedBytes, nextRunAt });
  } catch (error) {
    const failedAt = new Date();
    const nextRunAt = jisuan_xiaci_qingli(failedAt, config.intervalHours);
    huoqu_shujuku().prepare(`UPDATE automatic_cleanup_settings SET
      last_run_at = ?, next_run_at = ?, last_status = 'failed', updated_at = CURRENT_TIMESTAMP WHERE id = 1`)
      .run(failedAt.toISOString(), nextRunAt);
    jilu_rizhi("error", "automatic-cleanup", "定时自动清理失败，将在下个周期重试", {
      message: error instanceof Error ? error.message : "unknown", nextRunAt,
    });
  }
}

export function qidong_zidong_qingli() {
  if (timer) clearTimeout(timer);
  timer = null;
  const config = chaxun_zidong_qingli_peizhi();
  if (!config.enabled) return config;
  const nextRunAt = config.nextRunAt ?? jisuan_xiaci_qingli(new Date(), config.intervalHours);
  if (!config.nextRunAt) {
    huoqu_shujuku().prepare("UPDATE automatic_cleanup_settings SET next_run_at = ? WHERE id = 1").run(nextRunAt);
  }
  const delay = Math.max(1_000, new Date(nextRunAt).getTime() - Date.now());
  timer = setTimeout(async () => {
    if (Date.now() >= new Date(nextRunAt).getTime()) await zhixing_zidong_qingli();
    qidong_zidong_qingli();
  }, Math.min(delay, 2_147_000_000));
  timer.unref();
  return chaxun_zidong_qingli_peizhi();
}

export function tingzhi_zidong_qingli() {
  if (timer) clearTimeout(timer);
  timer = null;
}
