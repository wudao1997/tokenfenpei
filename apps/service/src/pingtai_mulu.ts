import type { PingtaiXinxi } from "./leixing.js";

// 平台目录只保存公开名称和开发优先级，不包含任何账号或密钥。
export const PINGTAI_MULU: PingtaiXinxi[] = [
  ["aliyun-bailian", "阿里云百炼（通义千问）", "百炼", "通义千问", 1],
  ["volcengine-ark", "火山引擎方舟（豆包）", "方舟", "豆包", 2],
  ["zhipu", "智谱 AI", "智谱", "GLM", 3],
  ["deepseek", "DeepSeek 深度求索", "DeepSeek", "DeepSeek", 4],
  ["moonshot", "Moonshot 月之暗面", "Moonshot", "Kimi", 5],
  ["siliconflow", "硅基流动 SiliconFlow", "硅基流动", "多模型", 6],
  // 保留稳定内部 ID，避免旧账号、浏览器资料、API Key 与额度记录失效；界面和新接口统一显示 TokenHub。
  ["tencent-hunyuan", "腾讯云 TokenHub", "TokenHub", "混元 / DeepSeek / Kimi / GLM / MiniMax", 7],
  ["baidu-qianfan", "百度千帆（文心一言）", "百度千帆", "文心", 8],
  ["iflytek-spark", "科大讯飞星火", "讯飞星火", "星火", 9],
  ["minimax", "MiniMax", "MiniMax", "MiniMax", 10],
  ["stepfun", "阶跃星辰", "阶跃星辰", "Step", 11],
  ["baichuan", "百川智能", "百川", "Baichuan", 12],
  ["huawei-modelarts", "华为盘古 ModelArts", "华为盘古", "盘古", 13],
  ["sensetime", "商汤日日新", "商汤", "日日新", 14],
  ["modelscope", "ModelScope 阿里魔搭", "魔搭", "多模型", 15],
  ["01ai", "零一万物", "零一万物", "Yi", 16],
  ["tiangong", "天工 AI", "天工", "天工", 17],
  ["internlm", "书生浦语", "书生浦语", "InternLM", 18],
].map(([id, name, shortName, models, priority]) => ({
  id: String(id),
  name: String(name),
  shortName: String(shortName),
  models: String(models),
  priority: Number(priority),
  status: "planned",
  accountCount: 0,
  source: "not_configured",
  lastUpdatedAt: null,
}));
