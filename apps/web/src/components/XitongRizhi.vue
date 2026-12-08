<script setup lang="ts">
import type { Rizhi } from "../leixing";
defineProps<{ logs: Rizhi[] }>(); defineEmits<{ refresh: [] }>();
const time = (value: string) => new Intl.DateTimeFormat("zh-CN", { dateStyle: "short", timeStyle: "medium" }).format(new Date(value));
</script>
<template><div class="page-stack"><section class="page-intro"><div><span class="stage-badge">默认脱敏</span><h2>运行日志</h2><p>只记录运行状态和关联信息，不保存 Cookie、API Key、提示词或模型回复。</p></div><button class="secondary-button compact" @click="$emit('refresh')">↻ 刷新日志</button></section>
  <section class="panel log-panel"><div v-if="logs.length" class="log-list"><div v-for="(log, index) in logs" :key="index" class="log-row"><span class="log-level" :class="log.level">{{ log.level }}</span><time>{{ time(log.time) }}</time><strong>{{ log.module }}</strong><p>{{ log.message }}</p></div></div><div v-else class="empty-page"><div>≡</div><h3>暂无运行日志</h3><p>后台任务启动后，脱敏日志会显示在这里。</p></div></section></div></template>
