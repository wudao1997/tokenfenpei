# 平台账号连接阶段

## 当前已开放连接

| 平台 | 官方控制台入口 | 登录成功判断 |
| --- | --- | --- |
| 阿里云百炼 | `https://bailian.console.aliyun.com/?tab=costing-balance` | 百炼控制台域名且不是登录路径 |
| DeepSeek | `https://platform.deepseek.com/usage` | DeepSeek 开放平台且不是登录/注册路径 |
| 火山引擎方舟 | `https://console.volcengine.com/ark` | 火山控制台 `/ark` 路径 |
| 智谱 AI | `https://open.bigmodel.cn/console/overview` | 智谱新旧开放平台域名的 `/console` 路径，排除登录/注册页 |
| Moonshot 月之暗面 | `https://platform.kimi.com/console` | Kimi API 开放平台 `/console` 路径，并兼容旧 Moonshot 域名跳转 |
| 腾讯云 TokenHub | `https://console.cloud.tencent.com/tokenhub/inference` | 腾讯云控制台 `/tokenhub` 路径；内部保留 `tencent-hunyuan` ID 兼容历史数据 |
| 硅基流动 SiliconFlow | `https://cloud.siliconflow.cn/me/models` | 模型广场登录态；额度同步只读取限免与速率信息 |

每个平台和账号使用独立的本地浏览器资料目录。用户必须本人完成密码、短信、MFA 和验证码；程序不读取或保存这些内容。服务重启后，后续业务动作会重新挂载本地保存的浏览器会话；会话失效时才要求重新登录。

点击“连接账号/检查连接”时，程序会恢复被最小化的 Chrome/Edge 授权窗口；若当前页面不是有效控制台，会重新导航到该平台官方登录入口。登录期间后台每秒只检查页面 URL，成功进入控制台后更新账号状态并自动关闭独立授权窗口，前端无需再次点击检查。

## 后续额度开发顺序

1. 用户先在“平台与账号”中连接 DeepSeek。
2. 在登录后的用量或账单页执行最小化 XHR/Fetch 捕获，建立字段映射和回归样本。
3. 完成 DeepSeek 适配器、界面和测试后，再按相同步骤处理火山方舟、智谱 AI、Moonshot、腾讯 TokenHub。

不得在未登录状态猜测私有额度接口，也不得把页面汇总数字误当作逐模型额度。
