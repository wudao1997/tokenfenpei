import fs from "node:fs";
import path from "node:path";
import { chromium, type BrowserContext, type Page } from "playwright-core";
import { LIULANQI_HUIHUA_MULU } from "./lujing.js";
import { jilu_rizhi } from "./rizhi.js";
import { panduan_pingtai_kongzhitai_url } from "./pingtai_denglu_peizhi.js";
import { zhuce_zhipu_denglu_zhenduan } from "./zhipu_denglu_zhenduan.js";

const CHANGJIAN_LIULANQI = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
];
const activeContexts = new Map<string, BrowserContext>();
const loginWatchers = new Map<string, NodeJS.Timeout>();

export function panduan_bailian_url(pageUrl: string) {
  return panduan_pingtai_kongzhitai_url("aliyun-bailian", pageUrl);
}

async function jiance_context(context: BrowserContext, platformId: string) {
  const pages = context.pages();
  const page = pages.find((item) => panduan_pingtai_kongzhitai_url(platformId, item.url()))
    ?? [...pages].reverse().find((item) => item.url() !== "about:blank") ?? pages[0];
  if (!page) return { connected: false, pageUrl: null };
  const pageUrl = page.url();
  return { connected: panduan_pingtai_kongzhitai_url(platformId, pageUrl), pageUrl };
}

export async function huoqu_huihua_zhuangtai(platformId: string, accountId: string) {
  const context = activeContexts.get(`${platformId}:${accountId}`);
  if (!context) return { active: false, connected: false, pageUrl: null };
  return { active: true, ...await jiance_context(context, platformId) };
}

// 仅在服务进程内部把已授权会话借给采集适配器，API 层不会拿到 Cookie 或浏览器上下文。
export async function shiyong_yishouquan_huihua<T>(
  platformId: string,
  accountId: string,
  action: (context: BrowserContext) => Promise<T>,
) {
  const context = activeContexts.get(`${platformId}:${accountId}`);
  if (!context) throw new Error("BROWSER_SESSION_NOT_ACTIVE");
  return action(context);
}

function anquan_mulu(platformId: string, accountId: string) {
  if (!/^[a-z0-9-]+$/.test(platformId) || !/^[a-z0-9-]+$/.test(accountId)) throw new Error("平台或账号标识不安全");
  const target = path.resolve(LIULANQI_HUIHUA_MULU, platformId, accountId);
  const root = path.resolve(LIULANQI_HUIHUA_MULU);
  if (!target.startsWith(`${root}${path.sep}`)) throw new Error("浏览器会话目录越界");
  return target;
}

function huoqu_liulanqi() {
  const executablePath = CHANGJIAN_LIULANQI.find((candidate) => fs.existsSync(candidate));
  if (!executablePath) throw new Error("未找到 Chrome 或 Edge，请先安装浏览器");
  return executablePath;
}

// Chrome/Edge 窗口可能被用户最小化。仅调用 bringToFront 不会恢复系统窗口，
// 因此通过浏览器自身的 CDP 能力把授权窗口恢复到可见状态。
async function xianshi_shouquan_chuangkou(context: BrowserContext, page: ReturnType<BrowserContext["pages"]>[number]) {
  try {
    const session = await context.newCDPSession(page);
    const { windowId } = await session.send("Browser.getWindowForTarget") as { windowId: number };
    await session.send("Browser.setWindowBounds", { windowId, bounds: { windowState: "normal" } });
    await session.detach();
  } catch (error) {
    jilu_rizhi("warn", "browser-session", "授权窗口恢复失败，继续尝试置顶页面", {
      message: error instanceof Error ? error.message : "unknown",
    });
  }
  await page.bringToFront();
}

// 智谱登录页曾出现旧缓存脚本提交到不支持的方法端点。这里只清理网页缓存和
// Service Worker，不删除 Cookie、本地登录信息，也不读取手机号或验证码。
async function zhunbei_pingtai_denglu(context: BrowserContext, page: Page, platformId: string) {
  if (platformId !== "zhipu") return;
  zhuce_zhipu_denglu_zhenduan(page);
  try {
    const session = await context.newCDPSession(page);
    await session.send("Network.enable");
    await session.send("Network.clearBrowserCache");
    for (const origin of ["https://open.bigmodel.cn", "https://bigmodel.cn"]) {
      await session.send("Storage.clearDataForOrigin", { origin, storageTypes: "service_workers,cache_storage" });
    }
    await session.detach();
  } catch (error) {
    jilu_rizhi("warn", "zhipu-login", "智谱登录缓存刷新失败，将继续打开官方页面", {
      message: error instanceof Error ? error.message : "unknown",
    });
  }
}

// 只打开用户授权登录窗口；网络协议捕获必须由后续独立动作显式开启。
export async function dakai_pingtai_denglu(platformId: string, accountId: string, targetUrl: string) {
  const key = `${platformId}:${accountId}`;
  const existing = activeContexts.get(key);
  if (existing) {
    const pages = existing.pages();
    const page = pages.find((item) => panduan_pingtai_kongzhitai_url(platformId, item.url()))
      ?? [...pages].reverse().find((item) => !item.isClosed()) ?? await existing.newPage();
    const before = await jiance_context(existing, platformId);
    await zhunbei_pingtai_denglu(existing, page, platformId);
    await xianshi_shouquan_chuangkou(existing, page);
    if (!before.connected) {
      try {
        await page.goto(targetUrl, { waitUntil: "domcontentloaded", timeout: 30_000 });
      } catch (error) {
        jilu_rizhi("warn", "browser-session", "重新打开平台登录页超时，窗口保持打开", {
          platformId, message: error instanceof Error ? error.message : "unknown",
        });
      }
    }
    return { reused: true, browser: "existing", ...await jiance_context(existing, platformId) };
  }

  const userDataDir = anquan_mulu(platformId, accountId);
  fs.mkdirSync(userDataDir, { recursive: true });
  const executablePath = huoqu_liulanqi();
  const context = await chromium.launchPersistentContext(userDataDir, {
    executablePath,
    headless: false,
    chromiumSandbox: true,
    viewport: null,
    args: ["--start-maximized"],
  });
  activeContexts.set(key, context);
  context.on("close", () => activeContexts.delete(key));
  const page = context.pages()[0] ?? await context.newPage();
  await zhunbei_pingtai_denglu(context, page, platformId);
  try {
    await page.goto(targetUrl, { waitUntil: "domcontentloaded", timeout: 30_000 });
    await page.waitForTimeout(1200);
    await xianshi_shouquan_chuangkou(context, page);
  } catch (error) {
    jilu_rizhi("warn", "browser-session", "登录页面加载超时，窗口保持打开供用户重试", { platformId, message: error instanceof Error ? error.message : "unknown" });
  }
  return { reused: false, browser: path.basename(executablePath), ...await jiance_context(context, platformId) };
}

// 用户本人完成密码、短信、MFA 或验证码后，只根据公开控制台 URL 判断成功。
// 成功后关闭独立授权浏览器，Cookie 仍保存在该账号的本地资料目录中。
export function jianting_denglu_wancheng(
  platformId: string,
  accountId: string,
  onConnected: () => void | Promise<void>,
  timeoutMs = 10 * 60_000,
) {
  const key = `${platformId}:${accountId}`;
  const oldWatcher = loginWatchers.get(key);
  if (oldWatcher) clearInterval(oldWatcher);
  const startedAt = Date.now();
  let checking = false;
  const timer = setInterval(async () => {
    if (checking) return;
    checking = true;
    try {
      const context = activeContexts.get(key);
      if (!context || Date.now() - startedAt >= timeoutMs) {
        clearInterval(timer);
        loginWatchers.delete(key);
        return;
      }
      const state = await jiance_context(context, platformId);
      if (!state.connected) return;
      clearInterval(timer);
      loginWatchers.delete(key);
      await onConnected();
      jilu_rizhi("info", "browser-session", "平台登录完成，授权窗口已自动关闭", { platformId, accountId });
      await context.close();
    } catch (error) {
      jilu_rizhi("warn", "browser-session", "检查登录完成状态失败，将继续重试", {
        platformId, message: error instanceof Error ? error.message : "unknown",
      });
    } finally {
      checking = false;
    }
  }, 1_000);
  timer.unref();
  loginWatchers.set(key, timer);
}

export async function guanbi_pingtai_shouquan_chuangkou(platformId: string, accountId: string) {
  const key = `${platformId}:${accountId}`;
  const watcher = loginWatchers.get(key);
  if (watcher) clearInterval(watcher);
  loginWatchers.delete(key);
  const context = activeContexts.get(key);
  if (context) await context.close();
}

// 批量刷新接管浏览器生命周期时，只取消旧登录观察器，不关闭用户正在操作的窗口。
export function quxiao_denglu_zidong_guanbi(platformId:string,accountId:string){
  const key=`${platformId}:${accountId}`;const watcher=loginWatchers.get(key);if(watcher)clearInterval(watcher);loginWatchers.delete(key);
}

export async function guanbi_liulanqi_huihua() {
  for (const timer of loginWatchers.values()) clearInterval(timer);
  loginWatchers.clear();
  await Promise.allSettled([...activeContexts.values()].map((context) => context.close()));
  activeContexts.clear();
}
