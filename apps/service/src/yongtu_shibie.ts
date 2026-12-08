import type { YongtuLeixing } from "./yingyong_guanli.js";

export interface YongtuShibieShuru {
  taskType?: YongtuLeixing | "auto";
  endpoint?: string;
  prompt?: string;
  hasImage?: boolean;
  hasAudio?: boolean;
  hasVideo?: boolean;
}

export function shibie_diaoyong_yongtu(input: YongtuShibieShuru, defaultTaskType: YongtuLeixing = "text") {
  if (input.taskType && input.taskType !== "auto") return { taskType: input.taskType, source: "explicit" as const };
  const endpoint = input.endpoint?.toLowerCase() ?? "";
  if (endpoint.includes("embedding")) return { taskType: "embedding" as const, source: "endpoint" as const };
  if (input.hasVideo) return { taskType: "multimodal" as const, source: "payload" as const };
  if (input.hasAudio) return { taskType: "speech" as const, source: "payload" as const };
  if (input.hasImage) return { taskType: "vision" as const, source: "payload" as const };
  const prompt = input.prompt?.slice(0, 2_000) ?? "";
  if (/代码|编程|函数|debug|bug|typescript|python|java|sql/i.test(prompt)) return { taskType: "code" as const, source: "rule" as const };
  if (/翻译|translate|translation/i.test(prompt)) return { taskType: "translation" as const, source: "rule" as const };
  if (/推理|证明|reasoning|一步一步|逻辑分析/i.test(prompt)) return { taskType: "reasoning" as const, source: "rule" as const };
  if (/长文|总结全文|长文本|全文摘要/i.test(prompt)) return { taskType: "long_text" as const, source: "rule" as const };
  return { taskType: defaultTaskType, source: "application_default" as const };
}

export function yongtu_fenlei_shunxu(taskType: YongtuLeixing, allowMultimodalFallback: boolean) {
  const primary = taskType === "embedding" ? "embedding" : taskType === "speech" ? "speech" : taskType === "vision" || taskType === "ocr" ? "vision" : taskType === "multimodal" ? "multimodal" : "text";
  return allowMultimodalFallback && primary !== "multimodal" && primary !== "embedding" ? [primary, "multimodal"] : [primary];
}
