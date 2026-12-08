# 模型额度管家

国内大模型平台多账号额度控制台与本地统一路由服务。

当前完成 M0 工程骨架：18 平台目录、本地 Web 控制台、SQLite、Windows DPAPI 凭据加密、免费优先路由、付费硬保护、脱敏日志、白名单清理、REST API、MCP 与 OpenClaw/Hermes SKILL。

部分平台已提供登录与额度采集适配器，必须由用户在受管浏览器窗口中自行登录。各平台支持程度以界面和适配器代码为准。

## 开发要求

- Windows
- Node.js 24（原生 SQLite 组件必须使用同一 Node 版本安装和运行）

## 安装与验证

```powershell
npm --prefix apps/web install
npm --prefix apps/service install
npm run check
npm test
npm run build
```

## 启动

生产构建完成后执行：

```powershell
npm start
```

系统只监听 `127.0.0.1:43120`，并自动用默认浏览器打开管理页面。开发模式可执行 `npm run dev`，网页开发端口为 `43121`。

也可以直接使用桌面的 `模型额度管家控制器.exe`，或双击 `启动模型额度管家.exe`、`关闭模型额度管家.exe`。使用说明见 `docs/windows_kongzhiqi.md`。

## 安全说明

- 免费额度耗尽时默认停止；只有应用明确授权才能进入付费候选。
- Cookie、Authorization 和 API Key 不进入普通日志、源码或脱敏协议样本。
- 管理服务拒绝非本机 Host/Origin。
- 临时清理只允许 `.tmp`、`logs`、`captures_sanitized` 三个白名单目录。

接口说明见 `docs/API.md`，M0 验收结果见 `docs/ceshi_yanshou/m0_yanshou.md`。

## 开源发布与隐私

本项目用于 Windows 本机单用户环境，不支持公网部署。安全边界与报告方式见 [SECURITY.md](SECURITY.md)。

发布前执行 `python scripts/opensource_check.py`。该脚本按明确的源码白名单生成 `.tmp/opensource/source-candidate.zip` 和 SHA-256 文件清单；不得直接上传整个工作目录。它排除数据库、浏览器登录资料、日志、采集文件、对话记录、导出包、本机配置及编译产物。自动扫描通过后仍需人工审查候选清单和发布附件。

Windows 控制器从所在目录向上查找项目根目录，并从 PATH 查找 Node.js。可运行 `powershell -File tools/windows/goujian_kongzhiqi.ps1` 在 `release/` 中本地编译；编译产物不进入源码仓库。
