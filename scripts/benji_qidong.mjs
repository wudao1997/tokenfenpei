import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

// 启动生产后台，健康检查成功后打开本机管理页面。
const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const serviceEntry = path.join(projectRoot, "apps", "service", "dist", "fuwu_qidong.js");
const service = spawn(process.execPath, [serviceEntry], { stdio: "inherit" });
const url = "http://127.0.0.1:43120";

async function waitForService() {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      const response = await fetch(`${url}/api/v1/health`);
      if (response.ok) return true;
    } catch { /* 后台仍在启动 */ }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  return false;
}

if (await waitForService()) {
  if (process.platform === "win32") {
    const opener = spawn("cmd.exe", ["/c", "start", "", url], { detached: true, stdio: "ignore" });
    opener.unref();
  }
  console.log(`管理页面：${url}`);
} else {
  console.error("本地服务启动超时，请查看运行日志。");
}

function shutdown() { if (!service.killed) service.kill("SIGTERM"); }
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
service.on("exit", (code) => { process.exitCode = code ?? 0; });
