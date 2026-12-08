import type { BrowserContext, Page, Response } from "playwright-core";
import { jilu_rizhi } from "./rizhi.js";

export type ZhipuDengluFangshi = "sms" | "account" | "wechat";

export interface ZhipuDengluWenti {
  code: "ZHIPU_SMS_METHOD_NOT_ALLOWED";
  status: 405;
  occurredAt: string;
  message: string;
  suggestion: string;
}

const YI_ZHUCE_YEMIAN = new WeakSet<Page>();
let zuijinWenti: ZhipuDengluWenti | null = null;

export function panduan_zhipu_duanxin_405(input: { url: string; status: number; method: string; resourceType: string }) {
  if (input.status !== 405 || !["xhr", "fetch"].includes(input.resourceType) || input.method !== "POST") return false;
  try {
    const url = new URL(input.url);
    return ["open.bigmodel.cn", "bigmodel.cn", "www.bigmodel.cn"].includes(url.hostname)
      && url.pathname === "/api/biz/code/smsCode/TencentVerifyCaptcha";
  } catch {
    return false;
  }
}

function jilu_duanxin_405(response: Response) {
  const url = new URL(response.url());
  zuijinWenti = {
    code: "ZHIPU_SMS_METHOD_NOT_ALLOWED",
    status: 405,
    occurredAt: new Date().toISOString(),
    message: "智谱官方短信验证码接口返回 405（请求方法不允许）。",
    suggestion: "请在官方登录窗口改用账号登录或微信扫码登录；也可稍后重试手机号登录。",
  };
  // 只记录固定路径和状态，不读取请求正文、手机号、验证码、Cookie 或请求头。
  jilu_rizhi("warn", "zhipu-login", "智谱官方短信验证码接口返回 405", {
    method: "POST",
    origin: url.origin,
    path: url.pathname,
    status: 405,
  });
}

export function zhuce_zhipu_denglu_zhenduan(page: Page) {
  if (YI_ZHUCE_YEMIAN.has(page)) return;
  YI_ZHUCE_YEMIAN.add(page);
  page.on("response", (response) => {
    const request = response.request();
    if (panduan_zhipu_duanxin_405({ url: response.url(), status: response.status(), method: request.method(), resourceType: request.resourceType() })) jilu_duanxin_405(response);
  });
}

export function chaxun_zhipu_denglu_zhenduan() {
  return zuijinWenti;
}

export function qingchu_zhipu_denglu_zhenduan() {
  zuijinWenti = null;
}

function denglu_biaoqian_wenzi(mode: ZhipuDengluFangshi) {
  if (mode === "account") return "账号登录";
  if (mode === "wechat") return "微信扫码登录";
  return "手机号登录";
}

export async function qiehuan_zhipu_denglu_fangshi(context: BrowserContext, mode: ZhipuDengluFangshi) {
  const pages = context.pages().filter((page) => !page.isClosed());
  const page = [...pages].reverse().find((item) => {
    try { return ["open.bigmodel.cn", "bigmodel.cn", "www.bigmodel.cn"].includes(new URL(item.url()).hostname); }
    catch { return false; }
  });
  if (!page) throw new Error("智谱登录窗口未打开，请先点击连接账号");
  const label = denglu_biaoqian_wenzi(mode);
  const tab = page.getByText(label, { exact: true }).first();
  if (!await tab.isVisible().catch(() => false)) throw new Error(`智谱官方页面未找到“${label}”入口，请在登录窗口手动选择`);
  await tab.click();
  await page.bringToFront();
  return { ok: true, mode, label };
}
