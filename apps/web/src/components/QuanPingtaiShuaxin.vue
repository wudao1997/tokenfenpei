<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { QuanPingtaiShuaxinZhuangtai } from "../leixing";

// 两个管理页面共用的全平台刷新按钮与串行任务进度面板。
const props=defineProps<{state:QuanPingtaiShuaxinZhuangtai|null;disabled?:boolean}>();
const emit=defineEmits<{refreshAll:[]}>();
const expanded=ref(false);
const running=computed(()=>["running","waiting_login"].includes(props.state?.status??"idle"));
const progress=computed(()=>props.state?.total?Math.round(props.state.completed/props.state.total*100):0);
const buttonLabel=computed(()=>running.value?(props.state?.status==="waiting_login"?"等待账号登录…":`刷新中 ${props.state?.completed??0}/${props.state?.total??0}`):"全平台刷新");
watch(()=>props.state?.runId,(value)=>{if(value)expanded.value=true;});
function start(){expanded.value=true;emit("refreshAll");}
function itemIcon(status:string){if(status==="success")return"✓";if(["error","login_timeout"].includes(status))return"!";if(status==="waiting_login")return"钥";if(["checking","syncing"].includes(status))return"↻";return"·";}
</script>

<template>
  <div class="all-refresh-control">
    <button class="all-refresh-button" :class="{working:running}" :disabled="disabled||running" @click="start"><span :class="{spinning:running}">↻</span>{{buttonLabel}}</button>
    <button v-if="state?.runId" class="refresh-detail-toggle" type="button" @click="expanded=!expanded">{{expanded?'收起进度':'查看进度'}}</button>
    <section v-if="expanded&&state?.runId" class="all-refresh-panel" aria-live="polite">
      <header><div><strong>全平台串行刷新</strong><small>一次只运行一个受管浏览器，完成后自动关闭</small></div><button type="button" aria-label="关闭进度" @click="expanded=false">×</button></header>
      <div class="all-refresh-progress"><span :style="{width:`${progress}%`}"></span></div>
      <p :class="{login:state.status==='waiting_login'}">{{state.message}}</p>
      <div class="all-refresh-counts"><span>{{state.completed}} / {{state.total}} 已处理</span><span>{{state.succeeded}} 成功</span><span v-if="state.failed">{{state.failed}} 待处理</span></div>
      <ul><li v-for="item in state.items" :key="item.platformId" :class="item.status"><i>{{itemIcon(item.status)}}</i><div><strong>{{item.platformName}}</strong><small>{{item.message}}<template v-if="item.modelCount!==null"> · {{item.modelCount}} 个模型</template></small></div></li></ul>
    </section>
  </div>
</template>

<style scoped>
.all-refresh-control{position:relative;display:flex;align-items:center;gap:8px;justify-content:flex-end}.all-refresh-button{height:40px;padding:0 18px;border:0;border-radius:12px;background:linear-gradient(135deg,#6656ff,#7657e8);color:#fff;font-weight:700;box-shadow:0 10px 24px rgba(102,86,255,.22);cursor:pointer;white-space:nowrap}.all-refresh-button:disabled{cursor:not-allowed;opacity:.62}.all-refresh-button span{display:inline-block;margin-right:7px}.refresh-detail-toggle{border:0;background:transparent;color:#6455df;font-size:12px;cursor:pointer;white-space:nowrap}.all-refresh-panel{position:absolute;right:0;top:50px;width:min(430px,calc(100vw - 48px));padding:16px;border:1px solid #e2e3f1;border-radius:16px;background:#fff;box-shadow:0 18px 48px rgba(34,35,72,.18);z-index:30}.all-refresh-panel header{display:flex;justify-content:space-between;gap:16px}.all-refresh-panel header div{display:grid;gap:3px}.all-refresh-panel header strong{color:#20213f}.all-refresh-panel header small{color:#7a7d96}.all-refresh-panel header button{border:0;background:#f3f2ff;border-radius:8px;width:28px;height:28px;cursor:pointer}.all-refresh-progress{height:7px;margin:14px 0 10px;border-radius:9px;background:#efeff8;overflow:hidden}.all-refresh-progress span{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#6255f5,#8d6bff);transition:width .35s}.all-refresh-panel>p{margin:0;padding:10px 12px;border-radius:10px;background:#f5f5fb;color:#555873;font-size:13px}.all-refresh-panel>p.login{background:#fff7e7;color:#94610b}.all-refresh-counts{display:flex;gap:12px;margin:10px 0;color:#777a91;font-size:12px}.all-refresh-panel ul{list-style:none;margin:0;padding:0;max-height:250px;overflow:auto}.all-refresh-panel li{display:flex;align-items:center;gap:10px;padding:9px 2px;border-top:1px solid #f0f0f6}.all-refresh-panel li i{display:grid;place-items:center;width:24px;height:24px;border-radius:8px;background:#f0efff;color:#6656ec;font-style:normal}.all-refresh-panel li.success i{background:#e7f8f1;color:#188967}.all-refresh-panel li.error i,.all-refresh-panel li.login_timeout i{background:#fff0ee;color:#d84e49}.all-refresh-panel li div{display:grid;min-width:0}.all-refresh-panel li strong{font-size:13px;color:#2d2f4d}.all-refresh-panel li small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#85889d}.spinning{animation:spin 1s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}
</style>
