<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { EduTongbuZhuangtai, MoxingEduJilu, MoxingEduZhaiyao, MoxingFenlei, Pingtai, QuanPingtaiShuaxinZhuangtai } from "../leixing";
import QuanPingtaiShuaxin from "./QuanPingtaiShuaxin.vue";

const props = defineProps<{ items: MoxingEduJilu[]; summaries: MoxingEduZhaiyao[]; statuses: EduTongbuZhuangtai[]; platforms: Pingtai[]; syncing: boolean; allRefreshState:QuanPingtaiShuaxinZhuangtai|null }>();
defineEmits<{ openPlatforms: []; sync: [platformId: string]; refreshAll:[] }>();

const tabSets: Record<string, Array<{ id: MoxingFenlei; label: string }>> = {
  "aliyun-bailian": [
    { id: "text", label: "大语言模型" }, { id: "vision", label: "视觉模型" }, { id: "multimodal", label: "全模态模型" },
    { id: "speech", label: "语音模型" }, { id: "embedding", label: "向量模型" },
  ],
  "volcengine-ark": [
    { id: "text", label: "语言模型" }, { id: "speech", label: "语音模型" }, { id: "vision", label: "视觉模型" },
    { id: "embedding", label: "向量模型" }, { id: "routing", label: "智能路由模型" },
  ],
  "tencent-hunyuan": [
    { id: "text", label: "语言模型" }, { id: "vision", label: "视觉模型" }, { id: "multimodal", label: "多模态理解" }, { id: "embedding", label: "向量模型" },
  ],
  "siliconflow": [
    { id: "text", label: "文本模型" }, { id: "vision", label: "图像/视频" }, { id: "multimodal", label: "多模态" }, { id: "speech", label: "语音" }, { id: "embedding", label: "向量" }, { id: "routing", label: "重排序" },
  ],
};
const syncSupported = new Set(["aliyun-bailian", "volcengine-ark", "tencent-hunyuan", "siliconflow"]);
const activePlatform = ref("aliyun-bailian");
const activeTab = ref<MoxingFenlei>("text");
const search = ref("");
const quotaFilter = ref<"all" | "available" | "claimable" | "limited" | "none">("all");
const page = ref(1);
const pageSize = 50;

const availablePlatforms = computed(() => props.platforms.filter((platform) => platform.accountCount > 0 || props.items.some((item) => item.platformId === platform.id)));
const platformInfo = computed(() => props.platforms.find((item) => item.id === activePlatform.value));
const tabs = computed(() => tabSets[activePlatform.value] ?? [{ id: "text" as MoxingFenlei, label: "模型" }]);
const platformItems = computed(() => props.items.filter((item) => item.platformId === activePlatform.value));
const currentSummary = computed(() => props.summaries.find((item) => item.platformId === activePlatform.value && item.category === activeTab.value));
const currentStatus = computed(() => props.statuses.find((item) => item.platformId === activePlatform.value && item.category === activeTab.value));
const filtered = computed(() => platformItems.value.filter((item) => {
  if (item.category !== activeTab.value) return false;
  const text = `${item.modelId}${item.displayName}${item.vendorName ?? ""}`.toLowerCase();
  if (search.value && !text.includes(search.value.toLowerCase())) return false;
  if (quotaFilter.value === "available" && !item.routingSafety.safe) return false;
  if (quotaFilter.value === "claimable" && item.trialState !== "claimable") return false;
  if (quotaFilter.value === "limited" && !["free", "limited_free"].includes(item.priceStatus)) return false;
  if (quotaFilter.value === "none" && (item.hasFreeQuota || item.freeAccess || item.trialState === "claimable")) return false;
  return true;
}));
const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize)));
const visibleItems = computed(() => filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize));
const healthyCount = computed(() => platformItems.value.filter((item) => item.category === activeTab.value && item.routingSafety.safe && (item.freeAccess || (item.remainingPercent ?? 0) > 50)).length);
const warningCount = computed(() => platformItems.value.filter((item) => item.category === activeTab.value && item.routingSafety.safe && item.hasFreeQuota && (item.remainingPercent ?? 0) <= 50).length);
const claimableCount = computed(() => platformItems.value.filter((item) => item.category === activeTab.value && item.trialState === "claimable").length);
const canSync = computed(() => syncSupported.has(activePlatform.value) && platformInfo.value?.status === "ready");
const refreshingAll=computed(()=>["running","waiting_login"].includes(props.allRefreshState?.status??"idle"));

watch(availablePlatforms, (platforms) => {
  if (!platforms.some((item) => item.id === activePlatform.value) && platforms[0]) activePlatform.value = platforms[0].id;
}, { immediate: true });
watch(activePlatform, () => { activeTab.value = tabs.value[0]?.id ?? "text"; search.value = ""; quotaFilter.value = "all"; page.value = 1; });
watch([activeTab, search, quotaFilter], () => { page.value = 1; });

function formatNumber(value: number | null) { return value === null ? "—" : new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 2 }).format(value); }
function formatDate(value: string | null) { return value ? new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value)) : "—"; }
function progress(item: MoxingEduJilu) { return Math.max(0, Math.min(100, item.remainingPercent ?? 0)); }
function unitLabel(item: MoxingEduJilu) { return item.unit === "tokens" ? "tokens" : "平台原始单位"; }
function trialLabel(state: MoxingEduJilu["trialState"]) { return ({active:"免费体验中",claimable:"可开启免费体验",exhausted:"免费体验已耗尽",unsupported:"不支持免费体验",unknown:"体验状态未知"} as const)[state]; }
function priceLabel(status:string){return({free:"免费模型",limited_free:"限时免费",paid:"付费模型",free_trial:"免费体验",mixed:"免费优先 · 已开后付费",none:"无计费方式",unknown:"价格未知"} as Record<string,string>)[status]??status;}
</script>

<template>
  <div class="page-stack">
    <section class="page-intro quota-intro">
      <div><span class="stage-badge">多平台实时额度</span><h2>模型与额度</h2><p>先切换平台，再查看该平台的模型分类、剩余额度、来源和采集时间。</p></div>
      <div class="page-intro-actions"><button class="secondary-button quota-single-sync" :disabled="syncing || refreshingAll || !canSync" @click="$emit('sync', activePlatform)">
        <span :class="{ spinning: syncing }">↻</span>{{ syncing ? `正在同步${platformInfo?.shortName ?? ''}额度…` : canSync ? `同步${platformInfo?.shortName ?? ''}额度` : "该平台额度同步待开发" }}
      </button><QuanPingtaiShuaxin :state="allRefreshState" :disabled="syncing" @refresh-all="$emit('refreshAll')" /></div>
    </section>

    <section class="platform-switcher panel" aria-label="额度平台切换">
      <button v-for="platform in availablePlatforms" :key="platform.id" :class="{ active: activePlatform === platform.id }" @click="activePlatform = platform.id">
        <span class="platform-mini-logo">{{ platform.shortName.slice(0, 1) }}</span><span><strong>{{ platform.shortName }}</strong><small>{{ items.filter((item) => item.platformId === platform.id).length }} 个模型</small></span><i :class="platform.status"></i>
      </button>
      <button class="add-platform-button" @click="$emit('openPlatforms')">＋ 连接更多平台</button>
    </section>

    <section v-if="platformItems.length === 0" class="empty-page panel tall">
      <div class="empty-orbit"><span>◇</span></div><h3>{{ platformInfo?.shortName ?? "该平台" }}还没有可展示的模型额度</h3>
      <p>{{ canSync ? `点击“同步${platformInfo?.shortName}额度”读取真实数据。` : "额度适配器尚未完成，请先确保账号连接有效。" }}</p>
      <button v-if="canSync" class="primary-button" :disabled="syncing" @click="$emit('sync', activePlatform)">开始同步</button>
      <button v-else class="primary-button" @click="$emit('openPlatforms')">前往平台与账号</button>
    </section>

    <section v-else class="panel quota-panel">
      <div class="quota-tabs" role="tablist"><button v-for="tab in tabs" :key="tab.id" :class="{ active: activeTab === tab.id }" @click="activeTab = tab.id">{{ tab.label }}<span>{{ summaries.find((item) => item.platformId === activePlatform && item.category === tab.id)?.totalModels ?? 0 }}</span></button></div>
      <div v-if="currentStatus?.status === 'partial'" class="quota-partial-alert"><strong>当前为部分结果</strong><span>平台报告 {{ currentStatus.reportedCount ?? '更多' }} 个模型，已解析 {{ currentStatus.extractedCount }} 个；可再次同步补充后续分页。</span></div>
      <div class="quota-overview">
        <div class="quota-total"><strong>{{ currentSummary?.totalModels ?? 0 }}</strong><span>模型总数</span><small>{{ platformInfo?.name }}</small></div>
        <div><i class="violet-dot"></i><span>额度充沛</span><strong>{{ healthyCount }}</strong></div>
        <div><i class="amber-dot"></i><span>剩余不高于 50%</span><strong>{{ warningCount }}</strong></div>
        <div><i class="red-dot"></i><span>{{ activePlatform === 'tencent-hunyuan' ? '可开启体验' : '无免费额度' }}</span><strong>{{ activePlatform === 'tencent-hunyuan' ? claimableCount : currentSummary?.withoutFreeQuota ?? 0 }}</strong></div>
        <p>采集时间：{{ currentSummary?.collectedAt ? new Date(currentSummary.collectedAt).toLocaleString('zh-CN') : '—' }}</p>
      </div>
      <div class="quota-toolbar"><div class="search-box"><span>⌕</span><input v-model="search" placeholder="搜索模型或厂商" /></div><select v-model="quotaFilter" aria-label="额度筛选"><option value="all">全部模型</option><option value="available">可免费使用</option><option v-if="activePlatform === 'tencent-hunyuan'" value="claimable">可开启免费体验</option><option v-if="activePlatform === 'siliconflow'" value="limited">免费 / 限免模型</option><option value="none">当前不可免费使用</option></select><span>共 {{ filtered.length }} 项</span></div>
      <div class="quota-table-wrap"><table class="quota-table extended"><thead><tr><th>模型 / 厂商</th><th>免费额度剩余量</th><th>RPM / TPM</th><th>到期时间</th><th>状态</th><th>额度与计费策略</th><th>数据来源</th></tr></thead><tbody>
        <tr v-for="item in visibleItems" :key="`${item.platformId}:${item.category}:${item.modelId}`">
          <td><strong>{{ item.displayName }}</strong><small class="model-meta">{{ item.modelId }}<template v-if="item.vendorName"> · {{ item.vendorName }}</template></small></td>
          <td><template v-if="item.hasFreeQuota"><div class="quota-progress"><span :style="{ width: `${progress(item)}%` }"></span></div><small>剩 {{ formatNumber(item.remaining) }} / 共 {{ formatNumber(item.total) }}（{{ unitLabel(item) }}）</small><small v-if="item.quotaScope !== 'model'" class="model-meta">{{item.quotaScope==='package'?'共享资源包额度':'账号共享额度'}}</small></template><span v-else-if="item.freeAccess" class="free-rate-badge">免费调用 · 无固定总额</span><span v-else-if="item.trialState === 'claimable'" class="claimable-badge">尚未开启，可领取免费体验</span><span v-else class="no-quota">无可用免费额度</span></td>
          <td><div class="rate-limit-cell"><span>RPM {{formatNumber(item.rpmLimit)}}</span><span>TPM {{formatNumber(item.tpmLimit)}}</span></div></td>
          <td>{{ formatDate(item.expiresAt ?? item.promotionExpiresAt) }}</td><td><span class="status-tag" :class="item.routingSafety.safe ? 'success' : ''">{{ item.routingSafety.safe ? '可安全路由' : '禁止路由' }}</span><small class="model-meta">{{ item.serviceStatus || item.quotaStatus }}</small><small v-if="item.region" class="model-meta">{{item.region}}</small></td>
          <td><template v-if="activePlatform === 'aliyun-bailian'"><span class="stop-badge" :class="{ enabled: item.freeTierOnly }">用完即停：{{ item.freeTierOnly ? "已开启" : "未开启" }}</span></template><template v-else-if="activePlatform === 'tencent-hunyuan'"><span class="stop-badge" :class="{ enabled: item.trialState === 'active' }">{{trialLabel(item.trialState)}}</span><small class="model-meta">{{priceLabel(item.priceStatus)}}</small><a v-if="item.trialState === 'claimable'" class="quota-action-link" :href="platformInfo?.consoleUrl ?? '#'" target="_blank" rel="noopener noreferrer">前往 TokenHub 开启 ↗</a></template><template v-else-if="activePlatform === 'siliconflow'"><span class="stop-badge" :class="{ enabled: item.freeAccess }">{{priceLabel(item.priceStatus)}}</span></template><span v-else class="stop-badge">平台免费包</span><small class="model-meta route-safety" :class="{safe:item.routingSafety.safe}">{{item.routingSafety.reason}}</small></td>
          <td><span class="source-badge">浏览器协议 · {{item.confidence === 'high' ? '高' : '中'}}可信</span></td>
        </tr>
      </tbody></table></div>
      <div class="quota-pagination"><button :disabled="page <= 1" @click="page--">上一页</button><span>第 {{ page }} / {{ pageCount }} 页</span><button :disabled="page >= pageCount" @click="page++">下一页</button></div>
    </section>
  </div>
</template>
