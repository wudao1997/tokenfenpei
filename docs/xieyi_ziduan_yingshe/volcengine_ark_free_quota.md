# 火山引擎方舟免费额度字段映射

## 授权与采集边界

- 页面：`https://console.volcengine.com/ark/region:cn-beijing/openManagement?LLM=%7B%7D&advancedActiveKey=model`
- 用户本人已在独立方舟浏览器会话中完成登录。
- 捕获白名单仅允许 `console.volcengine.com/.../ListModelChargeItems`。
- 只保存脱敏后的请求筛选体和 JSON 响应；不保存 Cookie、Authorization、请求头或账号信息。

## 选定协议

| 项目 | 值 |
| --- | --- |
| 接口 | `ListModelChargeItems` |
| 模型数组 | `Result.Items` |
| 平台总数 | `Result.TotalCount` |
| 分类筛选 | 请求体 `Filter.FoundationModelTag.Domains[0]` |
| 分类值 | `LLM`、`Audio/Speech`、`ComputerVision`、`Embedding`、`Router` |

## 字段映射

| 方舟字段 | 标准字段 | 规则 |
| --- | --- | --- |
| `FoundationModelName` | `modelId` | 稳定模型标识 |
| `DisplayName` | `displayName` | 界面显示名，缺失时回退 `modelId` |
| `VendorName` | `vendorName` | 厂商名称 |
| `State` | `quotaStatus` | `Available` 标准化为 `VALID` |
| `ResourcePackItems[].Total` | `total` | 所有非负资源包总量求和 |
| `ResourcePackItems[].Consumed` | 已使用量 | 缺失按 0 |
| `ResourcePackItems[].Reclaimed` | 已回收量 | 缺失按 0 |
| 计算值 | `remaining` | `Σ max(0, Total - Consumed - Reclaimed)` |
| 固定值 | `unit` | `tokens` |

方舟同一模型可能同时拥有基础免费包和活动协作包，必须合并显示。例如 `Doubao-Seed-Evolving` 的 500,000 与 5,000,000 合并为 5,500,000 tokens。

## 实号验证

| 模型 | 剩余 / 总量 |
| --- | --- |
| GLM-5.2 | 500,000 / 500,000 |
| Doubao-Seed-Evolving | 5,500,000 / 5,500,000 |
| Doubao-Seed-2.0-mini | 2,498,543 / 2,501,357 |

当前同步解析 31 个模型：语言 17、视觉 10、向量 3、智能路由 1，语音页本次未返回额度数组。平台首屏协议报告语言模型 45、视觉模型 20，因此界面会明确标记为“部分结果”，不会把 31 误报为平台完整模型总数。
