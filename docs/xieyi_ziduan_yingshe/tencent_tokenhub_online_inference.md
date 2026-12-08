# 腾讯 TokenHub 在线推理字段映射

- 页面：`https://console.cloud.tencent.com/tokenhub/inference`
- 读取方式：用户本人登录后的持久浏览器会话，只捕获 XHR/Fetch JSON。
- 已确认响应路径：`$.data.data.Response.ModelEndpointSet`。
- 实号验证：2026-07-21 识别 24 个服务；5 个已领取免费体验，19 个可领取。
- 安全边界：仅接受包含 `ModelEndpointSet` 和 `ModelId` 的响应；URL 查询值、敏感键和请求标识脱敏，不保存请求头或请求正文。

| 平台字段 | 本地字段 | 说明 |
| --- | --- | --- |
| `ModelId` / `ModelName` | `modelId` / `displayName` | 模型与显示名 |
| `EndpointId` | `serviceId` | 在线推理服务 ID |
| `Status` / `ServiceType` | `serviceStatus` / `category` | 服务状态与分类 |
| `ChargeDetail` JSON 字符串中的 `FreeQuota.TotalQuota` | `total` | 免费体验总额 |
| `FreeQuota.UsedQuota` | `remaining = total - used` | 不直接信任百分比反推 |
| `FreeQuota.ExpireTime` | `expiresAt` | 免费体验到期时间 |
| `FreeTrialAvailable` / `FreeTrialClaimed` | `trialState` | `active`、`claimable` 或 `exhausted` |
| `RPM` / `TPM` | `rpmLimit` / `tpmLimit` | 单模型速率限制 |
| `AvailableActions` | 只读操作提示 | 不自动执行 `CreateFreeTrialPackage` 或 `EnablePostPaid` |

内部平台 ID 继续使用 `tencent-hunyuan`，避免破坏已有账号、浏览器资料、API Key 和历史记录；界面名称统一显示“腾讯云 TokenHub”。
