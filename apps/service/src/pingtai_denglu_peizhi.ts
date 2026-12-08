export interface PingtaiDengluPeizhi {
  loginUrl: string;
  // 只用公开控制台地址判断登录是否完成，不读取页面账号信息。
  connectedUrl: (url: URL) => boolean;
}

export const PINGTAI_DENGLU_PEIZHI: Record<string, PingtaiDengluPeizhi> = {
  "aliyun-bailian": {
    loginUrl: "https://bailian.console.aliyun.com/?tab=costing-balance",
    connectedUrl: (url) => url.hostname === "bailian.console.aliyun.com" && !/\/login(?:\/|$)/i.test(url.pathname),
  },
  "deepseek": {
    loginUrl: "https://platform.deepseek.com/usage",
    connectedUrl: (url) => url.hostname === "platform.deepseek.com" && !/(?:sign[_-]?in|sign[_-]?up|login|register)/i.test(url.pathname),
  },
  "volcengine-ark": {
    loginUrl: "https://console.volcengine.com/ark",
    connectedUrl: (url) => url.hostname === "console.volcengine.com" && url.pathname.startsWith("/ark"),
  },
  "zhipu": {
    loginUrl: "https://open.bigmodel.cn/console/overview",
    connectedUrl: (url) => ["open.bigmodel.cn", "bigmodel.cn"].includes(url.hostname)
      && url.pathname.startsWith("/console")
      && !/(?:login|sign[_-]?in|register)/i.test(url.pathname),
  },
  "moonshot": {
    loginUrl: "https://platform.kimi.com/console",
    connectedUrl: (url) => ["platform.kimi.com", "platform.moonshot.cn"].includes(url.hostname)
      && url.pathname.startsWith("/console")
      && !/(?:login|sign[_-]?in|register)/i.test(url.pathname),
  },
  "siliconflow": {
    loginUrl: "https://cloud.siliconflow.cn/me/models",
    connectedUrl: (url) => url.hostname === "cloud.siliconflow.cn" && !/(?:login|sign[_-]?in|register)/i.test(url.pathname),
  },
  "tencent-hunyuan": {
    loginUrl: "https://console.cloud.tencent.com/tokenhub/inference",
    connectedUrl: (url) => url.hostname === "console.cloud.tencent.com" && url.pathname.startsWith("/tokenhub"),
  },
};

export function huoqu_pingtai_denglu_peizhi(platformId: string) {
  return PINGTAI_DENGLU_PEIZHI[platformId] ?? null;
}

export function panduan_pingtai_kongzhitai_url(platformId: string, pageUrl: string) {
  const config = huoqu_pingtai_denglu_peizhi(platformId);
  if (!config) return false;
  try {
    return config.connectedUrl(new URL(pageUrl));
  } catch {
    return false;
  }
}
