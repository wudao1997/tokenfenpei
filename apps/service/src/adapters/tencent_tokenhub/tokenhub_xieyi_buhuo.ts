import fs from "node:fs";
import path from "node:path";
import type { BrowserContext, Response } from "playwright-core";
import { TUOMIN_BUHUO_MULU } from "../../lujing.js";
import { tuomin_json } from "../aliyun_bailian/bailian_xieyi_buhuo.js";
import { shipei_tokenhub_edu } from "./tokenhub_edu_shipeiqi.js";

const TOKENHUB_URL = "https://console.cloud.tencent.com/tokenhub/inference?serviceType=";
const TABS = ["语言模型", "视觉模型", "多模态理解", "向量模型"];
const FEATURES = /(model|endpoint|service|quota|free|remain|charge|billing|rpm|tpm|trial)/i;
interface Candidate { url: string; status: number; score: number; arrayPaths: Array<{path:string;count:number;keys:string[]}>; body: unknown; }
function sanitizeUrl(raw:string){const url=new URL(raw);const keys=[...new Set(url.searchParams.keys())].sort();return `${url.origin}${url.pathname}${keys.length?`?${keys.map((key)=>`${encodeURIComponent(key)}=<redacted>`).join("&")}`:""}`;}
function allowed(raw:string){try{const url=new URL(raw);return url.protocol==="https:"&&(url.hostname==="console.cloud.tencent.com"||url.hostname.endsWith("tencentcloudapi.com"));}catch{return false;}}
function arrays(value:unknown,current="$",depth=0):Array<{path:string;count:number;keys:string[]}>{if(!value||typeof value!=="object"||depth>10)return[];if(Array.isArray(value)){const keys=[...new Set(value.slice(0,8).flatMap((item)=>item&&typeof item==="object"&&!Array.isArray(item)?Object.keys(item as Record<string,unknown>):[]))];const own=value.length&&keys.some((key)=>FEATURES.test(key))?[{path:current,count:value.length,keys}]:[];return [...own,...value.slice(0,2).flatMap((item,index)=>arrays(item,`${current}[${index}]`,depth+1))];}return Object.entries(value as Record<string,unknown>).flatMap(([key,item])=>arrays(item,`${current}.${key}`,depth+1));}
async function parse(response:Response):Promise<Candidate|null>{if(!["xhr","fetch"].includes(response.request().resourceType())||!allowed(response.url()))return null;const type=(await response.headerValue("content-type"))??"";if(!/json/i.test(type)||Number(await response.headerValue("content-length")??0)>6_000_000)return null;try{const body=tuomin_json(await response.json());const arrayPaths=arrays(body).slice(0,20);const endpointPath=arrayPaths.some((item)=>item.path.endsWith(".Response.ModelEndpointSet")&&item.keys.includes("ModelId"));if(!endpointPath)return null;const hits=(JSON.stringify(body).match(/"(?:model|endpoint|service|quota|free|remain|charge|billing|rpm|tpm|trial)[^"]*"/gi)??[]).length;const score=arrayPaths.reduce((sum,item)=>sum+item.keys.filter((key)=>FEATURES.test(key)).length,0)+hits;return{url:sanitizeUrl(response.url()),status:response.status(),score,arrayPaths,body};}catch{return null;}}

// 只读点击分类页签；绝不点击“免费体验”“启用后付费”或任何账号安全操作。
export async function buhuo_tokenhub_edu_xieyi(context:BrowserContext){
  const page=context.pages().find((item)=>item.url().includes("console.cloud.tencent.com/tokenhub"))??context.pages()[0]??await context.newPage();const captured:Candidate[]=[];const pending=new Set<Promise<void>>();
  const onResponse=(response:Response)=>{const task=parse(response).then((item)=>{if(item)captured.push(item);});pending.add(task);void task.finally(()=>pending.delete(task));};page.on("response",onResponse);
  try{await page.goto(TOKENHUB_URL,{waitUntil:"domcontentloaded",timeout:30_000});await page.waitForTimeout(5_000);for(const label of TABS){const tab=page.getByText(label,{exact:true}).first();if(await tab.isVisible().catch(()=>false)){await tab.click({timeout:10_000});await page.waitForTimeout(3_000);}}await Promise.allSettled([...pending]);}finally{page.off("response",onResponse);}
  const unique=[...new Map(captured.map((item)=>[`${item.url}:${JSON.stringify(item.arrayPaths)}`,item])).values()].sort((a,b)=>b.score-a.score);const capturedAt=new Date().toISOString();fs.mkdirSync(TUOMIN_BUHUO_MULU,{recursive:true});const fileName=`tokenhub_candidates_${capturedAt.replace(/[:.]/g,"-")}.json`;fs.writeFileSync(path.join(TUOMIN_BUHUO_MULU,fileName),JSON.stringify({capturedAt,responses:unique},null,2),"utf8");
  const records=shipei_tokenhub_edu(unique.map((item)=>item.body),capturedAt);return{fileName,responseCount:unique.length,records,candidates:unique.map(({body:_body,...item})=>item).slice(0,40)};
}
