import { fileURLToPath } from "node:url";
import path from "node:path";

// 所有可写目录集中定义，避免清理或日志功能误操作工作区之外的路径。
export const XIANGMU_GEN = fileURLToPath(new URL("../../../", import.meta.url));
export const SHUJU_MULU = process.env.TOKEN_TOOL_DATA_DIR
  ? path.resolve(process.env.TOKEN_TOOL_DATA_DIR)
  : path.join(XIANGMU_GEN, "data");
export const LIULANQI_HUIHUA_MULU = path.join(SHUJU_MULU, "browser_profiles");
export const RIZHI_MULU = path.join(XIANGMU_GEN, "logs");
export const LINSHI_MULU = path.join(XIANGMU_GEN, ".tmp");
export const TUOMIN_BUHUO_MULU = path.join(XIANGMU_GEN, "captures_sanitized");
export const WEB_CHANWU_MULU = path.join(XIANGMU_GEN, "apps", "web", "dist");
export const SKILL_MUBAN_MULU = path.join(XIANGMU_GEN, "templates", "skills", "token-quota-manager");
export const SKILL_DAOCHU_MULU = path.join(XIANGMU_GEN, "exports", "skills");
