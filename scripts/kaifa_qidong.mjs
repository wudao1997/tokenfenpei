import { spawn } from "node:child_process";

// 同时启动本地后台与网页开发服务器，任一进程退出时清理另一进程。
const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
const children = [
  spawn(npmCommand, ["--prefix", "apps/service", "run", "dev"], {
    stdio: "inherit",
  }),
  spawn(npmCommand, ["--prefix", "apps/web", "run", "dev"], {
    stdio: "inherit",
  }),
];

let closing = false;
function shutdown(exitCode = 0) {
  if (closing) return;
  closing = true;
  for (const child of children) {
    if (!child.killed) child.kill("SIGTERM");
  }
  process.exitCode = exitCode;
}

for (const child of children) {
  child.on("exit", (code) => shutdown(code ?? 0));
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
