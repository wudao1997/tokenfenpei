import type { YongtuLeixing } from "./yingyong_guanli.js";

export interface XuniMoxing {
  id: string;
  taskType: YongtuLeixing | "auto";
  description: string;
}

// 对外只公布稳定的虚拟模型名，真实平台与模型由每次请求的额度和速率状态决定。
export const XUNI_MOXING_LIEBIAO: XuniMoxing[] = [
  { id: "token-auto", taskType: "auto", description: "自动识别用途并优先使用同类型免费模型" },
  { id: "token-text", taskType: "text", description: "文本优先，同类耗尽后回退兼容多模态" },
  { id: "token-code", taskType: "code", description: "代码任务优先，同类耗尽后回退兼容多模态" },
  { id: "token-reasoning", taskType: "reasoning", description: "推理任务优先，同类耗尽后回退兼容多模态" },
  { id: "token-vision", taskType: "vision", description: "视觉任务优先，同类耗尽后回退兼容多模态" },
  { id: "token-multimodal", taskType: "multimodal", description: "直接使用多模态免费模型" },
];

// 仅为已经核对过官方 OpenAI 兼容地址的平台提供默认值；其余平台必须在界面手动填写 API Base。
const PINGTAI_MOREN_API_BASE: Record<string, string> = {
  "aliyun-bailian": "https://dashscope.aliyuncs.com/compatible-mode/v1",
  "tencent-hunyuan": "https://tokenhub.tencentmaas.com/v1",
};

export function huoqu_xuni_moxing(modelId: string | undefined) {
  return XUNI_MOXING_LIEBIAO.find((item) => item.id === modelId) ?? XUNI_MOXING_LIEBIAO[0]!;
}

export function huoqu_pingtai_api_base(platformId: string, customBase: string | null) {
  return customBase || PINGTAI_MOREN_API_BASE[platformId] || null;
}

export function pinjie_openai_lujing(apiBase: string, path: "chat/completions" | "models") {
  const normalized = apiBase.replace(/\/+$/, "");
  return `${normalized}/${path}`;
}
