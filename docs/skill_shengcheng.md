# SKILL 生成器

模型额度管家可以从网页左侧“生成 SKILL”页面、Windows 控制器或 MCP 工具生成 `token-quota-manager` 接入包，目标支持 OpenClaw、Hermes 和通用包。

## 包含内容

- `SKILL.md`：额度查询、免费优先路由、付费硬保护和安全边界。
- `agents/openai.yaml`：Agent 展示名称、简介和默认提示词。
- `references/api.md`：本机 REST API 调用参考。
- `references/mcp.md`：MCP 工具和参数参考。
- `references/target.md`：本次生成的目标说明。

生成物位于 `exports/skills/`，同时提供 ZIP 下载。模板位于 `templates/skills/token-quota-manager/`，已通过官方 skill-creator 校验器。

## 调用方式

- 网页：打开 `http://127.0.0.1:43120/?view=skills`，选择目标并点击“生成 SKILL 包”。
- 控制器：点击“生成通用 SKILL 到桌面”，控制器会调用本机 API 并把 ZIP 下载到桌面。
- REST：`POST /api/v1/skills/generate`，请求体为 `{"target":"universal"}`。
- MCP：调用 `shengcheng_skill`，参数 `target` 同上。

## 安全边界

SKILL 包不导出 Cookie、API Key、Authorization、账号密码、短信码、验证码、本地数据库或浏览器资料。平台登录只能由用户本人在本机受管浏览器中完成；免费额度不足时默认停止，只有应用明确授权才允许付费路由。

本轮模板已加入平台密钥脱敏状态、外部应用策略、用途识别和智能路由工具。Agent 只能查询密钥是否配置，不能保存、解密或导出平台 API Key；`xuanze_moxing_luyou` 当前只产生安全路由决策，不直接发起平台请求。
