# 硅基流动限免与速率字段映射

- 页面：`https://cloud.siliconflow.cn/me/models`
- 读取方式：优先捕获用户已授权页面的 XHR/Fetch JSON；页面未暴露响应时，只读提取模型卡片和详情抽屉。
- 实号验证：2026-07-21 识别 190 个模型；当前页面标记 2 个限免模型，均为 RPM 1000、TPM 80000。
- 安全边界：不保存整页文本、Cookie、请求头、请求正文、手机号或账号标识；只保存模型 ID、限免标记和速率数值。

| 页面/协议字段 | 本地字段 | 说明 |
| --- | --- | --- |
| 模型卡片 ID | `modelId` | 保留 `组织/模型` 原名 |
| `限免` / 零输入输出价格 | `priceStatus=limited_free`、`freeAccess=true` | 表示速率型免费能力 |
| 当前用量级别的最高 RPM | `rpmLimit` | 分钟请求预留窗口 |
| 当前用量级别的最高 TPM | `tpmLimit` | 分钟 Token 预留窗口 |
| 无递减资源包 | `total=null`、`remaining=null` | 不能伪造成无限 Token 或 0 Token |

路由器在预计 RPM/TPM 达到限制的 90% 时切换同类型模型；收到真实上游 HTTP 429 后只冷却对应模型 60 秒，不停用整个平台。`Pro/` 或正价格模型仍受应用 `allowPaid` 硬保护。
