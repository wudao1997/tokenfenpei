# 本地 API（M0）

服务地址固定为 `http://127.0.0.1:43120`。首版拒绝非本机 Host 和 Origin。

| 方法 | 路径 | 功能 | 当前状态 |
| --- | --- | --- | --- |
| GET | `/api/v1/health` | 本地服务健康检查 | 可用 |
| GET | `/api/v1/overview` | 平台、账号、额度和费用汇总 | 可用；未连接账号时返回明确空状态 |
| GET | `/api/v1/platforms` | 18 个平台目录和接入状态 | 可用 |
| GET | `/api/v1/platforms/:platformId/credentials` | 查询平台 API Key 脱敏状态 | 可用，不返回明文 |
| PUT | `/api/v1/platforms/:platformId/credentials/primary` | 使用 Windows DPAPI 加密保存平台 API Key | 可用，仅本机管理界面 |
| DELETE | `/api/v1/platforms/:platformId/credentials/primary` | 删除平台 API Key | 可用 |
| GET/POST | `/api/v1/applications` | 查询或创建外部应用 | 可用；创建时密钥只返回一次 |
| PUT/DELETE | `/api/v1/applications/:appId` | 更新或删除外部应用策略 | 可用 |
| POST | `/api/v1/applications/:appId/keys/rotate` | 轮换应用调用密钥 | 可用；旧密钥立即失效 |
| POST | `/api/v1/routing/resolve` | 按应用权限、用途和真实额度选择模型 | 可用；要求 Bearer 应用密钥 |
| POST | `/api/v1/platforms/:platformId/login` | 打开独立的用户授权登录会话 | 百炼、DeepSeek、火山方舟、智谱 AI、Moonshot、腾讯 TokenHub、硅基流动可用 |
| POST | `/api/v1/routing/simulate` | 模拟免费优先和付费保护 | 可用 |
| GET | `/api/v1/logs` | 最近 100 条脱敏日志 | 可用 |
| GET | `/api/v1/maintenance/temp-files` | 统计白名单临时目录 | 可用 |
| POST | `/api/v1/maintenance/temp-files/cleanup` | 清理已确认的白名单目录 | 可用，必须 `confirm: true` |
| PUT | `/api/v1/maintenance/automatic-cleanup` | 开关或更新定时自动清理计划 | 可用，只接受白名单目录与 1-720 小时周期 |
| POST | `/api/v1/system/shutdown` | 可视化控制器安全停止服务 | 可用，必须携带本机控制令牌 |
| GET | `/api/v1/quotas/models` | 查询标准化模型额度，支持 `platformId`、`category`、`search` | 百炼、方舟、TokenHub、硅基流动可用 |
| POST | `/api/v1/platforms/aliyun-bailian/quota/capture` | 在已授权会话中同步五类免费额度 | 百炼可用，不保存凭据 |
| POST | `/api/v1/platforms/volcengine-ark/quota/capture` | 同步方舟开通管理页的模型资源包额度 | 方舟可用，不保存凭据 |
| POST | `/api/v1/platforms/tencent-hunyuan/quota/capture` | 同步 TokenHub 在线推理服务、免费额度、可领取状态和 RPM/TPM | 可用；保留旧平台 ID 兼容数据 |
| POST | `/api/v1/platforms/siliconflow/quota/capture` | 同步硅基流动模型市场与限免 RPM/TPM | 可用；没有递减额度时不伪造 Token 总额 |
| POST | `/api/v1/platforms/refresh-all` | 启动全部已连接平台的串行检查与额度刷新 | 后台执行；同一时间只打开一个受管浏览器 |
| GET | `/api/v1/platforms/refresh-all` | 查询全平台刷新进度、当前待登录平台和逐项结果 | 可用；页面刷新后可继续跟进原任务 |
| POST | `/api/v1/routing/usage` | 回报单模型本次 Token 用量并更新分钟窗口 | 可用；要求 Bearer 应用密钥 |
| POST | `/api/v1/routing/rate-limit` | 上游真实返回 429 后冷却单个模型 | 可用；要求 Bearer 应用密钥 |
| GET | `/api/v1/skills/generator` | 查询 SKILL 名称和可生成目标 | 可用 |
| POST | `/api/v1/skills/generate` | 生成 OpenClaw、Hermes 或通用 SKILL ZIP | 可用，不写入凭据 |
| GET | `/api/v1/skills/download/:fileName` | 下载已生成的白名单 SKILL ZIP | 可用，只允许固定安全文件名 |

模型额度保持平台原始单位并返回来源、可信度、采集时间、到期时间及平台级同步完整性。`GET /api/v1/quotas/models` 支持 `platformId`；响应 `statuses` 会标记 `complete`、`partial` 或 `empty`。

`GET /api/v1/platforms` 会返回 `loginSupported` 和 `consoleUrl`。`consoleUrl` 是平台公开控制台入口，供网页“打开平台”按钮使用。登录接口会恢复被最小化的授权窗口，会话失效时重新导航到官方登录入口；密码、短信、MFA 和验证码必须由用户本人完成。后台只按公开控制台 URL 轮询成功状态，成功后保存浏览器资料并自动关闭授权窗口。百炼同步接口在服务重启后会自动重新挂载本地已保存会话。

SKILL 生成请求示例：`{"target":"universal"}`。`target` 仅允许 `openclaw`、`hermes`、`universal`。返回结果包含 `fileName`、`bytes`、`generatedAt` 和本机 `downloadUrl`；导出包只含操作说明、Agent 元数据及 REST/MCP 参考，不包含 Cookie、API Key、密码、短信码或本地浏览器资料。

## 平台 API Key 保险箱

保存请求示例：`{"alias":"主 API Key","apiKey":"<用户在本机输入>","apiBase":"https://example.com/v1"}`。明文只进入本机后台进程并立即由当前 Windows 用户 DPAPI 加密；查询接口只返回 `maskedKey`、状态和更新时间。自定义地址必须使用 HTTPS，仅 `127.0.0.1`/`localhost` 允许 HTTP。当前第一版完成安全保存与内部适配器读取边界，真实联网验证和模型调用按平台适配器逐个接入。

## 外部应用与智能路由

创建应用时可配置 `defaultTaskType`、`allowedCategories`、`allowMultimodalFallback`、`allowPaid` 和 `maxConcurrency`。返回的 `tm_app_...` 调用密钥只显示一次，数据库仅保存 SHA-256 哈希。

路由请求必须使用 `Authorization: Bearer tm_app_...`，请求体示例：`{"taskType":"auto","prompt":"帮我总结这段文字","estimatedUnits":2000}`。用途识别优先级为明确类型、接口/输入模态、本地关键词规则、应用默认用途。路由使用已同步的 `model_quota_current` 和已配置平台 API Key，安全余量为 `max(总额度×5%, 预计用量×1.2)`；优先同类型免费模型，允许时再回退多模态。对硅基流动等速率型免费模型，预计 RPM 或 TPM 达到 90% 即提前换路；真实 429 只冷却该模型 60 秒。当前接口只返回路由决策，不会发起真实模型请求；即使应用允许付费，价格与平台调用适配器未配置时也会停止，避免误扣费。

`GET /api/v1/maintenance/temp-files` 同时返回 `automaticCleanup`，包括开关、周期、目标目录、上次释放空间和下次执行时间。`PUT /api/v1/maintenance/automatic-cleanup` 请求示例：`{"enabled":true,"intervalHours":72,"targetIds":[".tmp","logs","captures_sanitized"]}`。源码、数据库和浏览器登录资料不在清理白名单内。

百炼登录接口现在会检查受管页面的实际地址。进入 `bailian.console.aliyun.com` 控制台后返回 `connected: true`，数据库账号状态更新为 `ready`；仍在登录域名或会话未启动时不会误报已连接。

## 全平台刷新

全平台刷新只选择已经存在本地主账号、且已有登录适配器的平台；从未连接的平台不会被批量任务强制打开。后台严格串行执行“恢复持久会话 → 检查登录 → 同步已支持的模型额度 → 关闭浏览器”。会话失效时任务进入 `waiting_login`，只保留当前一个浏览器窗口供用户完成密码、短信、MFA 或验证码；验证成功后继续同步并自动关闭，再处理下一个平台。单次任务最长等待每个平台 10 分钟，窗口被主动关闭或超时会记录为 `login_timeout` 并继续后续平台。

## 路由安全规则

`allowPaid` 缺省或为 `false` 时，免费额度无法覆盖“预计用量 + 10% 安全余量”就返回 `stopped`。只有调用方明确传入 `allowPaid: true` 时，才会在健康且能力匹配的候选中选择预计付费成本最低者。

本接口目前只用于 M0 模拟，不会发起真实模型调用。
