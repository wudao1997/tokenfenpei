---
name: token-quota-manager
description: 查询本机模型额度管家的平台、额度、日志和路由状态；在明确授权时执行安全维护。
---

# OpenClaw 调用说明

优先连接本项目的 MCP Server：`apps/service/dist/mcp/mcp_fuwu.js`。

可用工具：

- `chaxun_xitong_zhuangtai`：查询平台、账号和额度汇总。
  - `freeQuotaUsagePercent` 只统计有真实剩余比例的模型，`measuredQuotaModels` 是样本数；null 表示未知，不能报告为 0%。`freeQuotaUnavailable` 与已耗尽额度必须分开解释。
- `chaxun_pingtai`：查询 18 个平台目录和接入状态。
- `chaxun_moxing_edu`：按分类或模型 Code 查询本地已同步的真实额度；数值为平台原始单位。
  - 查询多个平台时优先传 `platformId`，当前支持百炼、方舟、腾讯 TokenHub 和硅基流动的真实数据。
- `moni_luyou`：模拟免费优先路由；除非用户明确要求，否则 `allowPaid` 必须保持 `false`。
- `chaxun_rizhi`：查询脱敏运行日志。
- `chaxun_linshi_wenjian`：只读统计临时文件。
- `qingli_linshi_wenjian`：只有用户明确要求清理时才传 `confirm: true`。
- `chaxun_zidong_qingli`：查询自动清理开关、周期、范围和下次执行时间。
- `shezhi_zidong_qingli`：仅在用户要求修改计划时使用，目录只允许 `.tmp`、`logs`、`captures_sanitized`。
- `shengcheng_skill`：按 `openclaw`、`hermes` 或 `universal` 目标生成可分发的 SKILL ZIP；生成物不得包含账号凭据。
- `chaxun_pingtai_miyao_zhuangtai`：只查询平台密钥是否配置和脱敏末尾，不能读取明文。
- `chaxun_yingyong`：查询外部应用用途、能力回退与付费权限，不返回应用调用密钥。
- `jiexi_diaoyong_yongtu`：使用本地规则识别调用用途，不把提示词上传到第三方分类器。
- `xuanze_moxing_luyou`：根据应用策略和真实额度选择模型；同类型免费优先，允许时回退多模态。
- `chaxun_moxing_sulv`：查询单模型当前 RPM/TPM 预留窗口和冷却状态。
- `jilu_moxing_xianliu`：只在真实上游返回 429 后记录单模型冷却，必须传 `observed429: true`。
- `shuaxin_quanbu_yilianjie_pingtai`：串行刷新全部已连接平台；可能打开当前平台的受管登录窗口。
- `chaxun_quanpingtai_shuaxin`：查询批量刷新进度和当前等待用户登录的平台。

不得要求用户把 Cookie、API Key、密码或验证码写入对话、SKILL 或源码。平台登录、短信、MFA 和验证码必须由用户在受管浏览器窗口中自行完成。

TokenHub 的 `trialState=claimable` 只表示可前往控制台领取，不能参与路由，也不得由 Agent 自动领取或开启后付费。硅基流动的 `freeAccess=true` 是速率型免费能力，`total/remaining=null` 不代表额度为零；预计 RPM/TPM 达到 90% 时应换路。

当前账号连接支持百炼、DeepSeek、火山方舟、智谱 AI、Moonshot 月之暗面、腾讯云 TokenHub、硅基流动。连接动作应引导用户在本地网页“平台与账号”中完成；MCP 只查询能力和状态，不代替用户执行登录或验证码。

启动全平台刷新后持续查询进度。若状态为 `waiting_login`，明确提示用户操作当前唯一的受管浏览器窗口；不要启动第二次刷新或并行登录。登录验证和额度同步完成后窗口会自动关闭。

智谱手机号登录失败时调用 `chaxun_zhipu_denglu_zhenduan`。若返回 `ZHIPU_SMS_METHOD_NOT_ALLOWED`，说明智谱官方短信接口返回 405，应提示用户在受管浏览器中改用账号登录或微信扫码；不得代理、重放或改写短信请求。
