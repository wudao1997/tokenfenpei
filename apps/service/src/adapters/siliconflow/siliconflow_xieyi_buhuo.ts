import fs from "node:fs";
import path from "node:path";
import type { BrowserContext, Response } from "playwright-core";
import { TUOMIN_BUHUO_MULU } from "../../lujing.js";
import { tuomin_json } from "../aliyun_bailian/bailian_xieyi_buhuo.js";
import { shipei_siliconflow_moxing } from "./siliconflow_edu_shipeiqi.js";

const PAGE_URL="https://cloud.siliconflow.cn/me/models";const FEATURE=/(model|price|free|limit|rpm|tpm|context)/i;
interface Candidate{url:string;status:number;score:number;arrayPaths:Array<{path:string;count:number;keys:string[]}>;body:unknown;}
interface DomModel{model_id:string;display_name:string;limited_free:boolean;is_free:boolean;rpm_limit:number|null;tpm_limit:number|null;enabled:true;source:"dom_readonly";}
function safeUrl(raw:string){const url=new URL(raw);const keys=[...new Set(url.searchParams.keys())].sort();return`${url.origin}${url.pathname}${keys.length?`?${keys.map((key)=>`${encodeURIComponent(key)}=<redacted>`).join("&")}`:""}`;}
function arrays(value:unknown,current="$",depth=0):Array<{path:string;count:number;keys:string[]}>{if(!value||typeof value!=="object"||depth>10)return[];if(Array.isArray(value)){const keys=[...new Set(value.slice(0,10).flatMap((item)=>item&&typeof item==="object"&&!Array.isArray(item)?Object.keys(item as Record<string,unknown>):[]))];return[...(value.length&&keys.some((key)=>FEATURE.test(key))?[{path:current,count:value.length,keys}]:[]),...value.slice(0,2).flatMap((item,index)=>arrays(item,`${current}[${index}]`,depth+1))];}return Object.entries(value as Record<string,unknown>).flatMap(([key,item])=>arrays(item,`${current}.${key}`,depth+1));}
async function parse(response:Response):Promise<Candidate|null>{if(!["xhr","fetch"].includes(response.request().resourceType()))return null;let url:URL;try{url=new URL(response.url());}catch{return null;}if(url.hostname!=="cloud.siliconflow.cn"&&!url.hostname.endsWith("siliconflow.cn"))return null;const type=(await response.headerValue("content-type"))??"";if(!/json/i.test(type)||Number(await response.headerValue("content-length")??0)>6_000_000)return null;try{const body=tuomin_json(await response.json());const arrayPaths=arrays(body).slice(0,20);const hits=(JSON.stringify(body).match(/"(?:model|price|free|limit|rpm|tpm|context)[^"]*"/gi)??[]).length;const score=arrayPaths.reduce((sum,item)=>sum+item.keys.filter((key)=>FEATURE.test(key)).length,0)+hits;if(score<4)return null;return{url:safeUrl(response.url()),status:response.status(),score,arrayPaths,body};}catch{return null;}}

async function duqu_dom_moxing(page:import("playwright-core").Page):Promise<DomModel[]>{
  const raw=await page.locator("body").evaluate((body)=>{
    const modelPattern=/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_./:-]+$/;
    const values:Array<{model_id:string;display_name:string;limited_free:boolean}>=[];
    for(const element of Array.from(body.querySelectorAll("*"))){
      if(element.children.length)continue;const name=(element.textContent??"").trim();if(!modelPattern.test(name)||name.length>180)continue;
      let current:Element|null=element;let nearby=name;
      for(let depth=0;current&&depth<7;depth+=1,current=current.parentElement){const text=(current.textContent??"").replace(/\s+/g," ").trim();if(text.length>=name.length&&text.length<1800)nearby=text;}
      values.push({model_id:name,display_name:name,limited_free:/限免/.test(nearby)});
    }
    return [...new Map(values.map((item)=>[item.model_id,item])).values()];
  });
  const result:DomModel[]=raw.map((item)=>({...item,is_free:item.limited_free,rpm_limit:null,tpm_limit:null,enabled:true,source:"dom_readonly"}));
  for(const item of result.filter((model)=>model.limited_free).slice(0,20)){
    const target=page.getByText(item.model_id,{exact:true}).first();if(!await target.isVisible().catch(()=>false))continue;
    await target.click({timeout:8_000}).catch(()=>undefined);await page.waitForTimeout(700);
    const text=await page.locator("body").innerText().catch(()=>"");
    const limits=text.match(/最高\s*RPM\s*为\s*([\d,]+)[\s\S]{0,160}?最高\s*TPM\s*为\s*([\d,]+)/i);
    if(limits?.[1]&&limits[2]){item.rpm_limit=Number(limits[1].replace(/,/g,""));item.tpm_limit=Number(limits[2].replace(/,/g,""));}
    await page.keyboard.press("Escape").catch(()=>undefined);await page.waitForTimeout(250);
  }
  return result;
}

export async function buhuo_siliconflow_edu_xieyi(context:BrowserContext){const page=context.pages().find((item)=>item.url().includes("cloud.siliconflow.cn"))??context.pages()[0]??await context.newPage();const captured:Candidate[]=[];const pending=new Set<Promise<void>>();const onResponse=(response:Response)=>{const task=parse(response).then((item)=>{if(item)captured.push(item);});pending.add(task);void task.finally(()=>pending.delete(task));};page.on("response",onResponse);let domModels:DomModel[]=[];try{await page.goto(PAGE_URL,{waitUntil:"domcontentloaded",timeout:30_000});await page.waitForTimeout(5_000);for(let i=0;i<5;i+=1){await page.mouse.wheel(0,900);await page.waitForTimeout(700);}domModels=await duqu_dom_moxing(page);await Promise.allSettled([...pending]);}finally{page.off("response",onResponse);}const unique=[...new Map(captured.map((item)=>[`${item.url}:${JSON.stringify(item.arrayPaths)}`,item])).values()].sort((a,b)=>b.score-a.score);const capturedAt=new Date().toISOString();fs.mkdirSync(TUOMIN_BUHUO_MULU,{recursive:true});const fileName=`siliconflow_candidates_${capturedAt.replace(/[:.]/g,"-")}.json`;fs.writeFileSync(path.join(TUOMIN_BUHUO_MULU,fileName),JSON.stringify({capturedAt,responses:unique,domModels},null,2),"utf8");const records=shipei_siliconflow_moxing([...unique.map((item)=>item.body),domModels],capturedAt);return{fileName,responseCount:unique.length,domModelCount:domModels.length,records,candidates:unique.map(({body:_body,...item})=>item).slice(0,40)};}
