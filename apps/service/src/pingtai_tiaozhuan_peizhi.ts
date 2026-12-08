// 平台卡片的人工管理入口。只保存公开官方网址，不携带账号、Token 或跳转参数。
export const PINGTAI_TIAOZHUAN_PEIZHI: Record<string, string> = {
  "aliyun-bailian": "https://bailian.console.aliyun.com/",
  "volcengine-ark": "https://console.volcengine.com/ark",
  "zhipu": "https://open.bigmodel.cn/console/overview",
  "deepseek": "https://platform.deepseek.com/",
  "moonshot": "https://platform.kimi.com/console",
  "siliconflow": "https://cloud.siliconflow.cn/me/models",
  "tencent-hunyuan": "https://console.cloud.tencent.com/tokenhub/inference",
  "baidu-qianfan": "https://console.bce.baidu.com/qianfan/overview",
  "iflytek-spark": "https://console.xfyun.cn/",
  "minimax": "https://platform.minimaxi.com/",
  "stepfun": "https://platform.stepfun.com/",
  "baichuan": "https://platform.baichuan-ai.com/",
  "huawei-modelarts": "https://console.huaweicloud.com/modelarts/",
  "sensetime": "https://www.sensecore.cn/",
  "modelscope": "https://modelscope.cn/my/overview",
  "01ai": "https://platform.lingyiwanwu.com/",
  "tiangong": "https://model-platform.tiangong.cn/",
  "internlm": "https://internlm.intern-ai.org.cn/",
};

export function huoqu_pingtai_tiaozhuan_url(platformId: string) {
  return PINGTAI_TIAOZHUAN_PEIZHI[platformId] ?? null;
}
