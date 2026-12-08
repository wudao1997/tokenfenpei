export type SiliconFlowFenlei = "text" | "vision" | "multimodal" | "speech" | "embedding" | "routing";
export interface SiliconFlowEduJilu {
  platformId: "siliconflow"; accountId: "siliconflow-primary"; modelId: string; displayName: string; vendorName: string | null;
  category: SiliconFlowFenlei; unit: "tokens" | "platform_original"; total: null; remaining: null; remainingPercent: null;
  expiresAt: string | null; quotaStatus: string; freeTierOnly: boolean; hasFreeQuota: boolean; source: "browser_protocol"; confidence: "medium" | "high"; collectedAt: string;
  serviceId: null; region: null; serviceStatus: string; trialState: "unsupported"; billingModes: string[]; rpmLimit: number | null; tpmLimit: number | null;
  priceStatus: "free" | "limited_free" | "paid" | "unknown"; freeAccess: boolean; routeEligible: boolean; quotaScope: "account"; quotaGroupId: null;
}
type Raw = Record<string, unknown>;
function text(value: unknown) { return typeof value === "string" && value.trim() ? value.trim() : null; }
function num(value: unknown) { if (typeof value === "number" && Number.isFinite(value)) return value; if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value); return null; }
function objects(value: unknown, depth = 0): Raw[] { if (!value || typeof value !== "object" || depth > 10) return []; if (Array.isArray(value)) return value.flatMap((item) => objects(item, depth + 1)); const obj=value as Raw; return [obj,...Object.values(obj).flatMap((item)=>objects(item,depth+1))]; }
function pick(obj: Raw, keys: string[]) { for(const key of keys) if(obj[key]!==undefined&&obj[key]!==null)return obj[key]; return null; }
function deep(obj: Raw, pattern: RegExp, depth=0): unknown { if(depth>4)return null; for(const [key,value] of Object.entries(obj))if(pattern.test(key)&&value!==null&&typeof value!=="object")return value; for(const value of Object.values(obj))if(value&&typeof value==="object"&&!Array.isArray(value)){const found=deep(value as Raw,pattern,depth+1);if(found!==null)return found;} return null; }
function category(modelId:string,obj:Raw):SiliconFlowFenlei{const value=`${modelId} ${JSON.stringify(obj).slice(0,2000)}`;if(/embedding/i.test(value))return"embedding";if(/rerank/i.test(value))return"routing";if(/speech|tts|asr|audio/i.test(value))return"speech";if(/image|video/i.test(value))return"vision";if(/vision|vl\b|multimodal/i.test(value))return"multimodal";return"text";}

// 硅基流动限免属于“零价格 + 独立模型速率窗口”，不是可递减的 Token 资源包。
export function shipei_siliconflow_moxing(responses: unknown[], collectedAt = new Date().toISOString()) {
  const result=new Map<string,SiliconFlowEduJilu>();
  for(const response of responses)for(const obj of objects(response)){
    const modelId=text(pick(obj,["model_id","modelId","id","name","ModelName"])); if(!modelId||!modelId.includes("/")||modelId.length>180)continue;
    const evidence=Object.keys(obj).filter((key)=>/(price|free|limit|rpm|tpm|model|context)/i.test(key)).length;if(evidence<2)continue;
    const inputPrice=num(deep(obj,/InputPrice|input_price|inputPrice|promptPrice/i));const outputPrice=num(deep(obj,/OutputPrice|output_price|outputPrice|completionPrice/i));
    const freeFlag=deep(obj,/IsFree|is_free|FreeModel|freeModel/i);const limitedFlag=deep(obj,/LimitedFree|limited_free|Promotion|promotion/i);
    const free=freeFlag===true||freeFlag===1||freeFlag==="1"||(inputPrice===0&&outputPrice===0);const limited=limitedFlag===true||limitedFlag===1||limitedFlag==="1"||/限免/i.test(JSON.stringify(obj).slice(0,3000));
    const paid=/^Pro\//.test(modelId)||(inputPrice!==null&&inputPrice>0)||(outputPrice!==null&&outputPrice>0);
    const priceStatus:SiliconFlowEduJilu["priceStatus"]=free&&limited?"limited_free":free?"free":paid?"paid":"unknown";
    const rpm=num(deep(obj,/^RPM$|RpmLimit|rpm_limit|request.*minute/i));const tpm=num(deep(obj,/^TPM$|TpmLimit|tpm_limit|token.*minute/i));
    const enabled=deep(obj,/Enabled|Available|is_available/i)!==false;
    const item:SiliconFlowEduJilu={platformId:"siliconflow",accountId:"siliconflow-primary",modelId,displayName:text(pick(obj,["display_name","displayName","name"]))??modelId,vendorName:text(pick(obj,["provider","vendor","organization"])),category:category(modelId,obj),unit:"tokens",total:null,remaining:null,remainingPercent:null,expiresAt:text(deep(obj,/Promotion.*Expire|Free.*Expire|EndTime/i)),quotaStatus:enabled?"VALID":"UNAVAILABLE",freeTierOnly:free,hasFreeQuota:false,source:"browser_protocol",confidence:evidence>=4?"high":"medium",collectedAt,serviceId:null,region:null,serviceStatus:enabled?"RUNNING":"UNAVAILABLE",trialState:"unsupported",billingModes:[priceStatus],rpmLimit:rpm,tpmLimit:tpm,priceStatus,freeAccess:free,routeEligible:enabled&&free,quotaScope:"account",quotaGroupId:null};
    const old=result.get(modelId);if(!old||((old.rpmLimit===null||old.tpmLimit===null)&&(rpm!==null||tpm!==null)))result.set(modelId,item);
  }
  return [...result.values()];
}
