import { spawnSync } from "node:child_process";

const encryptScript = String.raw`
Add-Type -AssemblyName System.Security
$plainText = [Console]::In.ReadToEnd()
$plainBytes = [Text.Encoding]::UTF8.GetBytes($plainText)
$cipherBytes = [Security.Cryptography.ProtectedData]::Protect($plainBytes, $null, [Security.Cryptography.DataProtectionScope]::CurrentUser)
[Console]::Out.Write([Convert]::ToBase64String($cipherBytes))
`;

const decryptScript = String.raw`
Add-Type -AssemblyName System.Security
$cipherText = [Console]::In.ReadToEnd()
$cipherBytes = [Convert]::FromBase64String($cipherText)
$plainBytes = [Security.Cryptography.ProtectedData]::Unprotect($cipherBytes, $null, [Security.Cryptography.DataProtectionScope]::CurrentUser)
[Console]::Out.Write([Text.Encoding]::UTF8.GetString($plainBytes))
`;

function runDpapi(script: string, input: string) {
  if (process.platform !== "win32") throw new Error("M0 凭据加密仅支持 Windows DPAPI");
  const result = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], {
    input,
    encoding: "utf8",
    windowsHide: true,
    maxBuffer: 1_048_576,
  });
  if (result.status !== 0) throw new Error("Windows DPAPI 操作失败");
  return result.stdout.trim();
}

// 明文只经标准输入进入系统加密进程，不出现在命令行、日志或数据库中。
export function jiami_pingju(secret: string) {
  if (!secret) throw new Error("不能加密空凭据");
  return runDpapi(encryptScript, secret);
}

export function jiemi_pingju(cipherText: string) {
  if (!cipherText) throw new Error("不能解密空凭据");
  return runDpapi(decryptScript, cipherText);
}
