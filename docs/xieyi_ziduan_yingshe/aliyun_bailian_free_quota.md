# 阿里云百炼免费额度字段映射

## 授权与采集边界

- 采集对象：用户本人已授权登录的阿里云百炼账号。
- 数据来源：额度页自身发起的 XHR/Fetch JSON 响应。
- 不保存请求头、Cookie、Authorization、手机号、邮箱或完整账号标识。
- URL 查询值统一替换为 `<redacted>`，脱敏回归样本仅保存在本机 `captures_sanitized/`。

## 已验证响应

| 项目 | 值 |
| --- | --- |
| 主机与路径 | `https://bailian-cs.console.aliyun.com/data/api.json` |
| 模型数组路径 | `data.DataV2.data.data.freeTierQuotas` |
| 概览路径 | `data.DataV2.data.data.freeTierQuotaOverview` |
| 2026-07-18 样本量 | 大语言 168、视觉 147、全模态 22、语音 123、向量 17，共 477 |

## 标准化映射

| 百炼字段 | 标准字段 | 规则 |
| --- | --- | --- |
| `model` | `modelId` | 非空字符串 |
| `quotaInitTotal` | `total` | 保留平台原始数值，缺失为 `null` |
| `quotaTotal` | `remaining` | 保留平台原始数值，缺失为 `null` |
| `quotaTotalPercentage` | `remainingPercent` | 保留平台返回百分比 |
| `quotaValidityPeriod` | `expiresAt` | 毫秒时间戳转 ISO 8601，界面按本地日期显示 |
| `quotaStatus` | `quotaStatus` | `VALID` 显示“有效”，其他显示“未分配” |
| `freeTierOnly` | `freeTierOnly` | 对应“免费额度用完即停”开关 |
| 页签 | `category` | `text` / `vision` / `multimodal` / `speech` / `embedding` |

`hasFreeQuota` 仅在状态有效、总量和剩余量均存在且 `remaining>0` 时为真。剩余为零必须计入“无免费额度”。

验证样本 `deepseek-v4-flash`：总量 `1,000,000`、剩余 `926,569`、剩余百分比 `92.66`、本地到期日 `2026/07/24`，与百炼页面截图一致。
