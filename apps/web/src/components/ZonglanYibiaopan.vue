<script setup lang="ts">
import { computed } from "vue";
import type { Pingtai, Zonglan } from "../leixing";
const props = defineProps<{ overview: Zonglan | null; platforms: Pingtai[]; loading: boolean }>();
defineEmits<{ refresh: []; openPlatforms: [] }>();
const usagePercent = computed(() => props.overview?.freeQuotaUsagePercent ?? null);
const usageLabel = computed(() => usagePercent.value === null ? "--" : usagePercent.value.toFixed(1));
const gaugeStyle = computed(() => ({ "--gauge-progress": `${usagePercent.value ?? 0}` }));
const freshness = computed(() => {
  if (!props.overview?.lastUpdatedAt) return "尚未采集";
  const date = new Date(props.overview.lastUpdatedAt);
  return Number.isNaN(date.getTime()) ? props.overview.lastUpdatedAt : `最后同步 ${date.toLocaleString("zh-CN", { hour12: false })}`;
});
</script>

<template>
  <div class="page-stack">
    <section class="welcome-panel">
      <div><span class="stage-badge">M0 工程骨架</span><h2>先把每一份免费额度，用在最合适的地方</h2><p>统一查看平台额度、费用和健康状态。真实数据将在账号授权连接后显示。</p></div>
      <button class="primary-button" :disabled="loading" @click="$emit('refresh')"><span>↻</span>{{ loading ? "正在刷新" : "刷新全部数据" }}</button>
    </section>

    <section class="metric-grid">
      <article class="metric-card"><div class="metric-icon violet">◫</div><div><span>支持平台</span><strong>{{ overview?.platformCount ?? 18 }}</strong><small>首批接入 6 个</small></div></article>
      <article class="metric-card"><div class="metric-icon cyan">●</div><div><span>已连接账号</span><strong>{{ overview?.accountCount ?? 0 }}</strong><small>{{ overview?.activeAccounts ?? 0 }} 个状态正常</small></div></article>
      <article class="metric-card"><div class="metric-icon amber">◇</div><div><span>已发现模型</span><strong>{{ overview?.modelCount ?? 0 }}</strong><small>连接平台后自动同步</small></div></article>
      <article class="metric-card"><div class="metric-icon green">¥</div><div><span>今日付费</span><strong>¥{{ (overview?.paidToday ?? 0).toFixed(2) }}</strong><small>默认禁止自动付费</small></div></article>
    </section>

    <section class="dashboard-grid">
      <article class="panel quota-panel">
        <div class="panel-heading"><div><span class="section-kicker">额度健康度</span><h3>免费额度使用概览</h3></div><span class="freshness">{{ freshness }}</span></div>
        <div class="quota-body">
          <div class="gauge" :style="gaugeStyle">
            <svg viewBox="0 0 200 110" aria-hidden="true"><path class="gauge-base" d="M20 100 A80 80 0 0 1 180 100" pathLength="100"/><path class="gauge-progress" d="M20 100 A80 80 0 0 1 180 100" pathLength="100"/></svg>
            <div class="gauge-value">{{ usageLabel }}<small>{{ usagePercent === null ? '暂无可计算额度' : '% 平均已使用' }}</small></div>
          </div>
          <div class="quota-stats">
            <div><i class="dot violet-dot"></i><span>额度充足</span><strong>{{ overview?.freeQuotaHealthy ?? 0 }}</strong></div>
            <div><i class="dot amber-dot"></i><span>低于预警线</span><strong>{{ overview?.freeQuotaWarning ?? 0 }}</strong></div>
            <div><i class="dot red-dot"></i><span>额度已耗尽</span><strong>{{ overview?.freeQuotaExhausted ?? 0 }}</strong></div>
          </div>
        </div>
        <div v-if="overview?.dataState === 'ready'" class="empty-inline ready"><span>✓</span><p><strong>已汇总真实额度数据</strong>{{ overview.measuredQuotaModels }} 个模型参与使用率计算；另有 {{ overview.freeQuotaUnavailable }} 个模型当前无可用免费额度。速率型限免和未知额度不会被伪造成 0%。</p></div>
        <div v-else class="empty-inline"><span>i</span><p><strong>还没有额度数据</strong>连接并同步一个平台账号后，这里会显示真实免费额度、有效期、来源和最后更新时间。</p></div>
      </article>

      <article class="panel priority-panel">
        <div class="panel-heading"><div><span class="section-kicker">接入计划</span><h3>首批平台</h3></div><button class="text-button" @click="$emit('openPlatforms')">查看全部 →</button></div>
        <div class="platform-list">
          <div v-for="platform in platforms.slice(0, 6)" :key="platform.id" class="platform-row">
            <div class="platform-logo">{{ platform.shortName.slice(0, 1) }}</div>
            <div class="platform-copy"><strong>{{ platform.shortName }}</strong><span>{{ platform.models }}</span></div>
            <span class="status-tag" :class="{ success: platform.status === 'ready', warning: platform.status === 'warning' }">{{ platform.status === 'ready' ? '已连接' : platform.status === 'warning' ? '待验证' : '待连接' }}</span>
          </div>
        </div>
      </article>
    </section>

    <section class="guardrail-banner"><div class="shield">✓</div><div><strong>付费保护已启用</strong><p>所有应用默认禁止付费。免费额度耗尽后立即停止，只有单独授权的应用才能切换付费模型。</p></div><span class="guard-status">强制生效</span></section>
  </div>
</template>
