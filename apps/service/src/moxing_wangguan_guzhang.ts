interface GuzhangJilu { key: string; platformId: string; modelId: string; reason: string; expiresAt: string; }

const cooldowns = new Map<string, GuzhangJilu>();

function key(platformId: string, modelId: string) { return `${platformId}:${modelId}`; }

export function jilu_wangguan_guzhang(platformId: string, modelId: string, reason: string, durationMs = 15 * 60_000) {
  const item = { key: key(platformId, modelId), platformId, modelId, reason, expiresAt: new Date(Date.now() + durationMs).toISOString() };
  cooldowns.set(item.key, item);
  return item;
}

export function chaxun_wangguan_guzhang() {
  const now = Date.now();
  for (const [id, item] of cooldowns) if (Date.parse(item.expiresAt) <= now) cooldowns.delete(id);
  return [...cooldowns.values()];
}

export function chaxun_wangguan_paichu() { return chaxun_wangguan_guzhang().map((item) => item.key); }
