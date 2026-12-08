import { chuangjian_fuwu } from "./fuwu_chuangjian.js";
import { huoqu_shujuku, guanbi_shujuku } from "./shujuku.js";
import { jilu_rizhi } from "./rizhi.js";
import { guanbi_liulanqi_huihua } from "./liulanqi_huihua.js";
import { qidong_zidong_qingli, tingzhi_zidong_qingli } from "./zidong_qingli.js";

const HOST = "127.0.0.1";
const PORT = Number(process.env.TOKEN_TOOL_PORT ?? 43120);

huoqu_shujuku();
qidong_zidong_qingli();
const app = await chuangjian_fuwu();
await app.listen({ host: HOST, port: PORT });
jilu_rizhi("info", "service", "本地服务已启动", { host: HOST, port: PORT });
console.log(`模型额度管家已启动：http://${HOST}:${PORT}`);

async function guanbi() {
  tingzhi_zidong_qingli();
  await guanbi_liulanqi_huihua();
  await app.close();
  guanbi_shujuku();
}
process.on("SIGINT", guanbi);
process.on("SIGTERM", guanbi);
