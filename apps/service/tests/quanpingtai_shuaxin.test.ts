import assert from "node:assert/strict";
import test from "node:test";
import { goujian_quanpingtai_shuaxin_duilie } from "../src/quanpingtai_shuaxin.js";

test("全平台刷新只选择已配置且已有登录适配器的平台",()=>{
  const queue=goujian_quanpingtai_shuaxin_duilie(["aliyun-bailian","siliconflow","baidu-qianfan","unknown-platform"]);
  assert.deepEqual(queue.map((item)=>item.id),["aliyun-bailian","siliconflow"]);
});

test("未配置账号时全平台刷新队列保持为空",()=>{
  assert.deepEqual(goujian_quanpingtai_shuaxin_duilie([]),[]);
});
