# 定时自动清理

## 目标

在本地服务运行期间按固定周期清理开发临时目录，用户无需反复手动勾选和确认。默认启用，每 72 小时执行一次。

## 安全边界

- 只允许 `.tmp`、`logs`、`captures_sanitized` 三个项目内白名单目录。
- 不清理源码、SQLite 数据库、浏览器登录资料、加密凭据、测试夹具和构建产物。
- 清理路径仍经过 `linshi_wenjian.ts` 的绝对路径及项目根目录校验。
- 设置保存在 SQLite `automatic_cleanup_settings` 表，服务重启后继续生效。

## 调用方式

- REST：`GET /api/v1/maintenance/temp-files` 查询文件及计划。
- REST：`PUT /api/v1/maintenance/automatic-cleanup` 更新开关、周期和目录。
- MCP：`chaxun_zidong_qingli`、`shezhi_zidong_qingli`。
- UI：“维护与清理”页面顶部的“定时自动清理”卡片。

执行成功或失败都会写入脱敏运行日志，并记录上次执行时间、释放空间、状态和下次执行时间。
