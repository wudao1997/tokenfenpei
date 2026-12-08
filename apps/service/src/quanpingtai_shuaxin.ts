import type { BrowserContext } from "playwright-core";
import { buhuo_bailian_edu_xieyi } from "./adapters/aliyun_bailian/bailian_xieyi_buhuo.js";
import { buhuo_siliconflow_edu_xieyi } from "./adapters/siliconflow/siliconflow_xieyi_buhuo.js";
import { buhuo_tokenhub_edu_xieyi } from "./adapters/tencent_tokenhub/tokenhub_xieyi_buhuo.js";
import { buhuo_fangzhou_edu_xieyi } from "./adapters/volcengine_ark/fangzhou_xieyi_buhuo.js";
import { baocun_bailian_edu, baocun_fangzhou_edu, baocun_kuozhan_moxing_edu } from "./edu_fuwu.js";
import { dakai_pingtai_denglu, guanbi_pingtai_shouquan_chuangkou, huoqu_huihua_zhuangtai, quxiao_denglu_zidong_guanbi, shiyong_yishouquan_huihua } from "./liulanqi_huihua.js";
import { huoqu_pingtai_denglu_peizhi } from "./pingtai_denglu_peizhi.js";
import { PINGTAI_MULU } from "./pingtai_mulu.js";
import { jilu_rizhi } from "./rizhi.js";
import { huoqu_shujuku } from "./shujuku.js";

export type QuanPingtaiShuaxinXiangZhuangtai = "pending" | "checking" | "waiting_login" | "syncing" | "success" | "login_timeout" | "skipped" | "error";
export interface QuanPingtaiShuaxinXiang {
  platformId: string; platformName: string; status: QuanPingtaiShuaxinXiangZhuangtai; message: string;
  modelCount: number | null; startedAt: string | null; finishedAt: string | null;
}
export interface QuanPingtaiShuaxinZhuangtai {
  runId: string | null; status: "idle" | "running" | "waiting_login" | "completed" | "partial";
  currentPlatformId: string | null; currentPlatformName: string | null; message: string;
  total: number; completed: number; succeeded: number; failed: number;
  startedAt: string | null; finishedAt: string | null; items: QuanPingtaiShuaxinXiang[];
}

const EDU_PINGTAI = new Set(["aliyun-bailian", "volcengine-ark", "tencent-hunyuan", "siliconflow"]);
let zhuangtai: QuanPingtaiShuaxinZhuangtai = chuangjian_kong_zhuangtai();

function chuangjian_kong_zhuangtai(): QuanPingtaiShuaxinZhuangtai {
  return { runId:null,status:"idle",currentPlatformId:null,currentPlatformName:null,message:"尚未开始全平台刷新",total:0,completed:0,succeeded:0,failed:0,startedAt:null,finishedAt:null,items:[] };
}
function dengdai(ms:number){return new Promise<void>((resolve)=>setTimeout(resolve,ms));}
function fuben(){return structuredClone(zhuangtai);}
function xiugai_xiang(platformId:string, patch:Partial<QuanPingtaiShuaxinXiang>){const item=zhuangtai.items.find((value)=>value.platformId===platformId);if(item)Object.assign(item,patch);}

// 只选择已创建本地主账号的平台；从未连接的平台继续由用户在平台卡片中手动开始。
export function goujian_quanpingtai_shuaxin_duilie(configuredPlatformIds:string[]){
  const configured=new Set(configuredPlatformIds);
  return PINGTAI_MULU.filter((platform)=>configured.has(platform.id)&&Boolean(huoqu_pingtai_denglu_peizhi(platform.id)));
}

async function dengdai_yonghu_denglu(platformId:string,accountId:string,timeoutMs=10*60_000){
  const started=Date.now();
  while(Date.now()-started<timeoutMs){
    await dengdai(1_000);
    const state=await huoqu_huihua_zhuangtai(platformId,accountId);
    if(state.connected)return true;
    if(!state.active)return false;
  }
  return false;
}

async function tongbu_edu(platformId:string,accountId:string,context:BrowserContext){
  if(platformId==="aliyun-bailian"){
    const result=await buhuo_bailian_edu_xieyi(context);baocun_bailian_edu(result.records,result.capturedCategories);return result.records.length;
  }
  if(platformId==="volcengine-ark"){
    const result=await buhuo_fangzhou_edu_xieyi(context);baocun_fangzhou_edu(result.records,["text","speech","vision","embedding","routing"],result.reportedTotals);return result.records.length;
  }
  if(platformId==="tencent-hunyuan"){
    const result=await buhuo_tokenhub_edu_xieyi(context);baocun_kuozhan_moxing_edu(platformId,accountId,result.records,["text","vision","multimodal","embedding"]);return result.records.length;
  }
  if(platformId==="siliconflow"){
    const result=await buhuo_siliconflow_edu_xieyi(context);baocun_kuozhan_moxing_edu(platformId,accountId,result.records,["text","vision","multimodal","speech","embedding","routing"]);return result.records.length;
  }
  return null;
}

async function zhixing_quanpingtai_shuaxin(){
  const db=huoqu_shujuku();
  for(const platform of zhuangtai.items){
    const platformId=platform.platformId;const accountId=`${platformId}-primary`;const config=huoqu_pingtai_denglu_peizhi(platformId);
    if(!config){xiugai_xiang(platformId,{status:"skipped",message:"登录适配器尚未开发",finishedAt:new Date().toISOString()});zhuangtai.completed+=1;continue;}
    zhuangtai.currentPlatformId=platformId;zhuangtai.currentPlatformName=platform.platformName;zhuangtai.status="running";zhuangtai.message=`正在检查 ${platform.platformName} 登录状态`;
    xiugai_xiang(platformId,{status:"checking",message:"正在检查浏览器会话",startedAt:new Date().toISOString()});
    try{
      quxiao_denglu_zidong_guanbi(platformId,accountId);
      const opened=await dakai_pingtai_denglu(platformId,accountId,config.loginUrl);
      db.prepare("INSERT INTO accounts(id,platform_id,alias,status) VALUES(?,?,?,'login_window_open') ON CONFLICT(id) DO UPDATE SET status=excluded.status").run(accountId,platformId,"主账号");
      if(!opened.connected){
        zhuangtai.status="waiting_login";zhuangtai.message=`${platform.platformName} 登录已失效，请在当前浏览器窗口完成登录`;
        xiugai_xiang(platformId,{status:"waiting_login",message:"等待你完成登录、短信、MFA 或验证码"});
        const connected=await dengdai_yonghu_denglu(platformId,accountId);
        if(!connected){
          xiugai_xiang(platformId,{status:"login_timeout",message:"登录窗口已关闭或等待超时",finishedAt:new Date().toISOString()});zhuangtai.failed+=1;zhuangtai.completed+=1;continue;
        }
      }
      db.prepare("UPDATE accounts SET status='ready',last_collected_at=CURRENT_TIMESTAMP WHERE id=?").run(accountId);
      let modelCount:number|null=null;
      if(EDU_PINGTAI.has(platformId)){
        zhuangtai.status="running";zhuangtai.message=`${platform.platformName} 登录有效，正在同步最新额度`;
        xiugai_xiang(platformId,{status:"syncing",message:"登录有效，正在同步模型额度"});
        modelCount=await shiyong_yishouquan_huihua(platformId,accountId,(context)=>tongbu_edu(platformId,accountId,context));
      }
      xiugai_xiang(platformId,{status:"success",message:modelCount===null?"连接状态已刷新":"模型额度同步完成",modelCount,finishedAt:new Date().toISOString()});
      zhuangtai.succeeded+=1;zhuangtai.completed+=1;
    }catch(error){
      const message=error instanceof Error?error.message:"刷新失败";xiugai_xiang(platformId,{status:"error",message,finishedAt:new Date().toISOString()});zhuangtai.failed+=1;zhuangtai.completed+=1;
      jilu_rizhi("warn","refresh-all-platforms","全平台刷新单项失败",{platformId,message});
    }finally{
      await guanbi_pingtai_shouquan_chuangkou(platformId,accountId).catch(()=>undefined);
    }
  }
  zhuangtai.currentPlatformId=null;zhuangtai.currentPlatformName=null;zhuangtai.finishedAt=new Date().toISOString();zhuangtai.status=zhuangtai.failed?"partial":"completed";
  zhuangtai.message=zhuangtai.total===0?"尚未连接任何支持刷新的平台":zhuangtai.failed?`刷新完成：${zhuangtai.succeeded} 个成功，${zhuangtai.failed} 个需要处理`:`全部 ${zhuangtai.succeeded} 个已连接平台刷新完成`;
  jilu_rizhi("info","refresh-all-platforms","全平台刷新任务结束",{total:zhuangtai.total,succeeded:zhuangtai.succeeded,failed:zhuangtai.failed});
}

export function kaishi_quanpingtai_shuaxin(){
  if(["running","waiting_login"].includes(zhuangtai.status))return fuben();
  const db=huoqu_shujuku();
  const rows=db.prepare("SELECT DISTINCT platform_id AS platformId FROM accounts").all() as Array<{platformId:string}>;
  const queue=goujian_quanpingtai_shuaxin_duilie(rows.map((item)=>item.platformId));const now=new Date().toISOString();
  zhuangtai={runId:`refresh-${Date.now()}`,status:"running",currentPlatformId:null,currentPlatformName:null,message:queue.length?"全平台刷新已开始，将逐个平台检查":"尚未连接任何支持刷新的平台",total:queue.length,completed:0,succeeded:0,failed:0,startedAt:now,finishedAt:queue.length?null:now,items:queue.map((platform)=>({platformId:platform.id,platformName:platform.shortName,status:"pending",message:"等待检查",modelCount:null,startedAt:null,finishedAt:null}))};
  if(queue.length)void zhixing_quanpingtai_shuaxin();else zhuangtai.status="completed";
  return fuben();
}

export function chaxun_quanpingtai_shuaxin(){return fuben();}
