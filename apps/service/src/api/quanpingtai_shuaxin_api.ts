import type { FastifyInstance } from "fastify";
import { chaxun_quanpingtai_shuaxin, kaishi_quanpingtai_shuaxin } from "../quanpingtai_shuaxin.js";

// 全平台刷新 API 只负责启动和查询后台串行任务，避免一个 HTTP 请求长时间占用连接。
export async function zhuce_quanpingtai_shuaxin_api(app:FastifyInstance){
  app.post("/api/v1/platforms/refresh-all",async()=>({ok:true,state:kaishi_quanpingtai_shuaxin()}));
  app.get("/api/v1/platforms/refresh-all",async()=>({state:chaxun_quanpingtai_shuaxin()}));
}
