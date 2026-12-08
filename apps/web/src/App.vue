<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { benjiFuwu } from "./api/benji_fuwu";
import type { EduTongbuZhuangtai, LinshiWenjian, MoxingEduJilu, MoxingEduZhaiyao, Pingtai, QuanPingtaiShuaxinZhuangtai, Rizhi, SkillMubiao, SkillShengchengJieguo, ZidongQingliPeizhi, Zonglan } from "./leixing";
import ZonglanYibiaopan from "./components/ZonglanYibiaopan.vue";
import PingtaiZhanghao from "./components/PingtaiZhanghao.vue";
import MoxingEdu from "./components/MoxingEdu.vue";
import LuyouCelue from "./components/LuyouCelue.vue";
import XitongRizhi from "./components/XitongRizhi.vue";
import WeihuQingli from "./components/WeihuQingli.vue";
import SkillShengcheng from "./components/SkillShengcheng.vue";
import YingyongJieru from "./components/YingyongJieru.vue";

type ViewId = "overview" | "platforms" | "applications" | "models" | "routing" | "logs" | "maintenance" | "skills";
const currentView = ref<ViewId>("overview");
const loading = ref(true);
const connected = ref(false);
const errorMessage = ref("");
const toast = ref("");
const overview = ref<Zonglan | null>(null);
const platforms = ref<Pingtai[]>([]);
const logs = ref<Rizhi[]>([]);
const tempFiles = ref<LinshiWenjian[]>([]);
const quotas = ref<MoxingEduJilu[]>([]);
const quotaSummaries = ref<MoxingEduZhaiyao[]>([]);
const quotaStatuses = ref<EduTongbuZhuangtai[]>([]);
const syncingQuotas = ref(false);
const loggingPlatformIds = ref<string[]>([]);
const loginPollingTimers = new Map<string, number>();
const automaticCleanup = ref<ZidongQingliPeizhi | null>(null);
const autoCleanupSaving = ref(false);
const generatingSkill = ref(false);
const generatedSkill = ref<SkillShengchengJieguo | null>(null);
const allRefreshState=ref<QuanPingtaiShuaxinZhuangtai|null>(null);
let allRefreshTimer:number|null=null;
let lastAllRefreshNotice="";

const navigation: Array<{ id: ViewId; label: string; icon: string }> = [
  { id: "overview", label: "总览", icon: "⌂" },
  { id: "platforms", label: "平台与账号", icon: "◫" },
  { id: "applications", label: "应用接入", icon: "◎" },
  { id: "models", label: "模型与额度", icon: "◇" },
  { id: "routing", label: "路由策略", icon: "⑂" },
  { id: "logs", label: "运行日志", icon: "≡" },
  { id: "maintenance", label: "维护与清理", icon: "⌁" },
  { id: "skills", label: "生成 SKILL", icon: "S" },
];
const currentLabel = computed(() => navigation.find((item) => item.id === currentView.value)?.label ?? "总览");

function showToast(message: string) {
  toast.value = message;
  window.setTimeout(() => { if (toast.value === message) toast.value = ""; }, 3200);
}

async function refresh() {
  loading.value = true;
  errorMessage.value = "";
  try {
    const [health, overviewData, platformData, quotaData, logData, tempData] = await Promise.all([
      benjiFuwu.health(), benjiFuwu.overview(), benjiFuwu.platforms(), benjiFuwu.quotas(), benjiFuwu.logs(), benjiFuwu.tempFiles(),
    ]);
    connected.value = health.ok;
    overview.value = overviewData;
    platforms.value = platformData;
    quotas.value = quotaData.items;
    quotaSummaries.value = quotaData.summaries;
    quotaStatuses.value = quotaData.statuses;
    logs.value = logData.items;
    tempFiles.value = tempData.items;
    automaticCleanup.value = tempData.automaticCleanup;
  } catch (error) {
    connected.value = false;
    errorMessage.value = error instanceof Error ? error.message : "本地服务连接失败";
  } finally {
    loading.value = false;
  }
}

async function syncPlatformQuotas(platformId: string) {
  syncingQuotas.value = true;
  try {
    const result = await benjiFuwu.syncPlatformQuotas(platformId);
    const name = platforms.value.find((item) => item.id === platformId)?.shortName ?? platformId;
    showToast(`已同步 ${result.modelCount} 个${name}模型额度`);
    await refresh();
  } catch (error) {
    showToast(error instanceof Error ? error.message : "百炼额度同步失败");
  } finally {
    syncingQuotas.value = false;
  }
}

function allRefreshRunning(state=allRefreshState.value){return Boolean(state&&["running","waiting_login"].includes(state.status));}
function stopAllRefreshPolling(){if(allRefreshTimer!==null)window.clearInterval(allRefreshTimer);allRefreshTimer=null;}
async function updateAllRefreshState(){
  try{
    const result=await benjiFuwu.refreshAllPlatformsState();allRefreshState.value=result.state;
    if(result.state.status==="waiting_login"&&result.state.message!==lastAllRefreshNotice){lastAllRefreshNotice=result.state.message;showToast(result.state.message);}
    if(!allRefreshRunning(result.state)){
      stopAllRefreshPolling();
      if(result.state.runId){showToast(result.state.message);await refresh();}
    }
  }catch(error){stopAllRefreshPolling();showToast(error instanceof Error?error.message:"全平台刷新状态读取失败");}
}
function startAllRefreshPolling(){stopAllRefreshPolling();let checking=false;allRefreshTimer=window.setInterval(async()=>{if(checking)return;checking=true;try{await updateAllRefreshState();}finally{checking=false;}},1_500);}
async function refreshAllPlatforms(){
  try{
    const result=await benjiFuwu.startRefreshAllPlatforms();allRefreshState.value=result.state;lastAllRefreshNotice="";
    if(result.state.total===0){showToast("尚未连接任何支持刷新的平台");return;}
    showToast(`已开始串行刷新 ${result.state.total} 个已连接平台`);startAllRefreshPolling();
  }catch(error){showToast(error instanceof Error?error.message:"全平台刷新启动失败");}
}

async function startLogin(platformId: string) {
  if (loggingPlatformIds.value.includes(platformId)) return;
  loggingPlatformIds.value = [...loggingPlatformIds.value, platformId];
  try {
    const result = await benjiFuwu.login(platformId);
    showToast(result.message);
    platforms.value = await benjiFuwu.platforms();
    if (!result.connected) pollLoginStatus(platformId);
  } catch (error) {
    showToast(error instanceof Error ? error.message : "登录功能尚未启用");
  } finally {
    loggingPlatformIds.value = loggingPlatformIds.value.filter((id) => id !== platformId);
  }
}

function pollLoginStatus(platformId: string) {
  const old = loginPollingTimers.get(platformId);
  if (old) window.clearInterval(old);
  let attempts = 0;
  const timer = window.setInterval(async () => {
    attempts += 1;
    try {
      platforms.value = await benjiFuwu.platforms();
      if (platforms.value.find((item) => item.id === platformId)?.status === "ready") {
        window.clearInterval(timer);
        loginPollingTimers.delete(platformId);
        const name = platforms.value.find((item) => item.id === platformId)?.shortName ?? platformId;
        showToast(`${name}账号登录成功，授权窗口已自动关闭。`);
      } else if (attempts >= 300) {
        window.clearInterval(timer);
        loginPollingTimers.delete(platformId);
      }
    } catch { /* 本地服务短暂繁忙时继续检查 */ }
  }, 2_000);
  loginPollingTimers.set(platformId, timer);
}

async function cleanup(ids: string[]) {
  try {
    const result = await benjiFuwu.cleanup(ids);
    tempFiles.value = result.items;
    showToast("临时文件清理完成");
  } catch (error) { showToast(error instanceof Error ? error.message : "清理失败"); }
}

async function updateAutomaticCleanup(config: { enabled: boolean; intervalHours: number; targetIds: string[] }) {
  autoCleanupSaving.value = true;
  try {
    const result = await benjiFuwu.updateAutomaticCleanup(config);
    automaticCleanup.value = result.automaticCleanup;
    showToast(config.enabled ? "自动清理计划已保存" : "自动清理计划已暂停");
  } catch (error) {
    showToast(error instanceof Error ? error.message : "自动清理计划保存失败");
  } finally {
    autoCleanupSaving.value = false;
  }
}

async function generateSkill(target: SkillMubiao) {
  generatingSkill.value = true;
  try {
    const response = await benjiFuwu.generateSkill(target);
    generatedSkill.value = response.result;
    showToast("SKILL 包已生成，可以下载使用");
  } catch (error) {
    showToast(error instanceof Error ? error.message : "SKILL 生成失败");
  } finally {
    generatingSkill.value = false;
  }
}

onMounted(() => {
  const requestedView = new URLSearchParams(window.location.search).get("view");
  if (navigation.some((item) => item.id === requestedView)) currentView.value = requestedView as ViewId;
  refresh();
  void benjiFuwu.refreshAllPlatformsState().then((result)=>{allRefreshState.value=result.state;if(allRefreshRunning(result.state))startAllRefreshPolling();}).catch(()=>undefined);
});
onBeforeUnmount(() => {
  for (const timer of loginPollingTimers.values()) window.clearInterval(timer);
  loginPollingTimers.clear();
  stopAllRefreshPolling();
});
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <div class="brand">
        <div class="brand-mark"><span></span><span></span><span></span></div>
        <div><strong>模型额度管家</strong><small>Token Control</small></div>
      </div>
      <nav aria-label="主导航">
        <button v-for="item in navigation" :key="item.id" class="nav-item" :class="{ active: currentView === item.id }" @click="currentView = item.id">
          <span class="nav-icon" aria-hidden="true">{{ item.icon }}</span><span>{{ item.label }}</span>
        </button>
      </nav>
      <div class="sidebar-foot">
        <div class="privacy-dot"></div>
        <div><strong>仅本机访问</strong><small>127.0.0.1 安全模式</small></div>
      </div>
    </aside>

    <main class="main-area">
      <header class="topbar">
        <div><p class="eyebrow">控制台 / {{ currentLabel }}</p><h1>{{ currentLabel }}</h1></div>
        <div class="top-actions">
          <span class="connection-pill" :class="connected ? 'online' : 'offline'"><i></i>{{ connected ? "本地服务正常" : "服务未连接" }}</span>
          <button class="icon-button" title="刷新当前本地界面数据" :disabled="loading" @click="refresh">↻</button>
          <div class="avatar">管</div>
        </div>
      </header>

      <div v-if="errorMessage" class="service-alert" role="alert">
        <strong>无法连接本地后台</strong><span>{{ errorMessage }}</span><button @click="refresh">重新连接</button>
      </div>

      <section class="content" :class="{ loading }">
        <ZonglanYibiaopan v-if="currentView === 'overview'" :overview="overview" :platforms="platforms" :loading="loading" @refresh="refresh" @open-platforms="currentView = 'platforms'" />
        <PingtaiZhanghao v-else-if="currentView === 'platforms'" :platforms="platforms" :logging-platform-ids="loggingPlatformIds" :all-refresh-state="allRefreshState" @login="startLogin" @refresh="refresh" @notice="showToast" @refresh-all="refreshAllPlatforms" />
        <YingyongJieru v-else-if="currentView === 'applications'" @notice="showToast" />
        <MoxingEdu v-else-if="currentView === 'models'" :items="quotas" :summaries="quotaSummaries" :statuses="quotaStatuses" :platforms="platforms" :syncing="syncingQuotas" :all-refresh-state="allRefreshState" @sync="syncPlatformQuotas" @refresh-all="refreshAllPlatforms" @open-platforms="currentView = 'platforms'" />
        <LuyouCelue v-else-if="currentView === 'routing'" @notice="showToast" />
        <XitongRizhi v-else-if="currentView === 'logs'" :logs="logs" @refresh="refresh" />
        <WeihuQingli v-else-if="currentView === 'maintenance'" :items="tempFiles" :automatic-cleanup="automaticCleanup" :auto-saving="autoCleanupSaving" @cleanup="cleanup" @update-automatic-cleanup="updateAutomaticCleanup" />
        <SkillShengcheng v-else :generating="generatingSkill" :result="generatedSkill" @generate="generateSkill" @notice="showToast" />
      </section>
    </main>
    <Transition name="toast"><div v-if="toast" class="toast" role="status">{{ toast }}</div></Transition>
  </div>
</template>
