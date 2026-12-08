---
name: token-quota-manager
description: 通过本地 MCP/API 跟进国内大模型平台额度、路由保护、日志和临时文件状态。
---

# Hermes 调用说明

MCP 入口为 `apps/service/dist/mcp/mcp_fuwu.js`；本地 REST 地址为 `http://127.0.0.1:43120/api/v1`。

默认先调用 `chaxun_xitong_zhuangtai`。需要解释模型选择时调用 `moni_luyou`，且默认 `allowPaid: false`。免费额度耗尽后必须报告“已停止”，不能擅自打开付费。
总览的 `freeQuotaUsagePercent` 是有真实剩余比例模型的平均已使用百分比，样本数为 `measuredQuotaModels`；null 表示未知而不是 0%。不要把 `freeQuotaUnavailable` 解释为已经耗尽。

需要查看具体模型时调用 `chaxun_moxing_edu`，可按 `category` 或 `search` 筛选。不得把缺失额度解释为零，也不得把平台原始单位擅自换算为 Token。

多平台查询应传 `platformId`。若本地同步状态为 `partial`，必须同时报告平台 `reportedCount` 与已解析 `extractedCount`，不能把部分结果描述为完整清单。

日志仅通过 `chaxun_rizhi` 获取脱敏内容。清理操作必须先用 `chaxun_linshi_wenjian` 展示范围，并在用户明确确认后调用 `qingli_linshi_wenjian`。

定时清理状态通过 `chaxun_zidong_qingli` 查询；只有用户要求修改时才调用 `shezhi_zidong_qingli`，目标目录只允许 `.tmp`、`logs`、`captures_sanitized`。

需要导出 Agent 接入包时调用 `shengcheng_skill`，目标可选 `openclaw`、`hermes` 或 `universal`。导出物只包含说明和接口参考，不应包含或补写任何账号凭据。

平台 API Key 状态只能通过 `chaxun_pingtai_miyao_zhuangtai` 查看脱敏结果，不得要求读取明文。外部应用策略用 `chaxun_yingyong` 查询；用途可通过 `jiexi_diaoyong_yongtu` 本地识别，模型选择使用 `xuanze_moxing_luyou`。路由必须保持同类型免费优先，仅在应用允许时回退兼容多模态；未明确授权付费或付费价格未配置时必须停止。

通过 `chaxun_moxing_sulv` 查询 RPM/TPM 窗口。只有真实上游返回 429 时才调用 `jilu_moxing_xianliu` 并传 `observed429: true`；它只冷却对应模型。TokenHub 的 `claimable` 模型不得路由或自动领取；硅基流动 `total/remaining=null` 的限免模型按速率窗口判断，不得解释为额度为零。

用户要求刷新所有平台时调用 `shuaxin_quanbu_yilianjie_pingtai`，随后用 `chaxun_quanpingtai_shuaxin` 跟进。任务只处理已连接平台且严格串行；返回 `waiting_login` 时提示用户完成当前浏览器验证，不要并行启动其他登录。成功后受管浏览器会自动关闭。

不得收集、回显或持久化 Cookie、Authorization、API Key、密码、短信码和验证码。

`chaxun_pingtai` 会返回 `loginSupported`。当前可连接百炼、DeepSeek、火山方舟、智谱 AI、Moonshot 月之暗面、腾讯云 TokenHub、硅基流动；需要登录时只提示用户在本地可视化界面操作，不通过 MCP 索取账号凭据。

智谱手机号登录失败时调用 `chaxun_zhipu_denglu_zhenduan`。若返回 `ZHIPU_SMS_METHOD_NOT_ALLOWED`，提示用户在受管浏览器中改用账号登录或微信扫码；不得代理、重放或改写短信请求。
