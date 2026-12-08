import fs from "node:fs/promises";
import path from "node:path";
import { LINSHI_MULU, RIZHI_MULU, TUOMIN_BUHUO_MULU, XIANGMU_GEN } from "./lujing.js";

const KE_QINGLI_MULU = [LINSHI_MULU, RIZHI_MULU, TUOMIN_BUHUO_MULU];

export function huoqu_ke_qingli_ids() {
  return KE_QINGLI_MULU.map((directory) => path.basename(directory));
}

function queren_anquan_lujing(target: string) {
  const resolved = path.resolve(target);
  const root = path.resolve(XIANGMU_GEN);
  if (!resolved.startsWith(`${root}${path.sep}`) || !KE_QINGLI_MULU.includes(resolved)) {
    throw new Error("拒绝清理未列入白名单的目录");
  }
  return resolved;
}

async function tongji_daxiao(directory: string): Promise<number> {
  try {
    const entries = await fs.readdir(directory, { withFileTypes: true });
    let total = 0;
    for (const entry of entries) {
      const fullPath = path.join(directory, entry.name);
      total += entry.isDirectory() ? await tongji_daxiao(fullPath) : (await fs.stat(fullPath)).size;
    }
    return total;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return 0;
    throw error;
  }
}

export async function chaxun_linshi_wenjian() {
  return Promise.all(
    KE_QINGLI_MULU.map(async (directory) => ({
      id: path.basename(directory),
      path: directory,
      bytes: await tongji_daxiao(directory),
      safeToClean: true,
    })),
  );
}

export async function qingli_linshi_wenjian(ids: string[]) {
  const selected = KE_QINGLI_MULU.filter((directory) => ids.includes(path.basename(directory)));
  for (const directory of selected) {
    const safeDirectory = queren_anquan_lujing(directory);
    await fs.rm(safeDirectory, { recursive: true, force: true });
    await fs.mkdir(safeDirectory, { recursive: true });
  }
  return chaxun_linshi_wenjian();
}
