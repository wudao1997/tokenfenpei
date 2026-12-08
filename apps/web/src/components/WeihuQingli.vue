<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { LinshiWenjian, ZidongQingliPeizhi } from "../leixing";

const props = defineProps<{ items: LinshiWenjian[]; automaticCleanup: ZidongQingliPeizhi | null; autoSaving: boolean }>();
const emit = defineEmits<{
  cleanup: [ids: string[]];
  updateAutomaticCleanup: [config: { enabled: boolean; intervalHours: number; targetIds: string[] }];
}>();
const editing = ref(false);
const selected = ref<string[]>([]);
const autoEnabled = ref(true);
const autoIntervalHours = ref(72);
const autoTargetIds = ref<string[]>([]);
const total = computed(() => props.items.reduce((sum, item) => sum + item.bytes, 0));
const selectedBytes = computed(() => props.items.filter((item) => selected.value.includes(item.id)).reduce((sum, item) => sum + item.bytes, 0));
const allSelected = computed(() => props.items.length > 0 && selected.value.length === props.items.length);

watch(() => props.items, (items) => {
  const available = new Set(items.map((item) => item.id));
  selected.value = selected.value.filter((id) => available.has(id));
}, { deep: true });
watch(() => props.automaticCleanup, (config) => {
  if (!config) return;
  autoEnabled.value = config.enabled;
  autoIntervalHours.value = config.intervalHours;
  autoTargetIds.value = [...config.targetIds];
}, { immediate: true, deep: true });

const format = (bytes: number) => bytes < 1024 ? `${bytes} B` : bytes < 1024 ** 2 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`;
function startEditing() { editing.value = true; }
function cancelEditing() { editing.value = false; selected.value = []; }
function selectAll() { selected.value = props.items.map((item) => item.id); }
function invertSelection() { const chosen = new Set(selected.value); selected.value = props.items.filter((item) => !chosen.has(item.id)).map((item) => item.id); }
function cleanup() {
  if (!selected.value.length) return;
  if (window.confirm(`将清理 ${selected.value.length} 个白名单目录（${format(selectedBytes.value)}），是否继续？`)) {
    emit("cleanup", [...selected.value]);
    selected.value = [];
    editing.value = false;
  }
}
function saveAutomaticCleanup() {
  if (!autoTargetIds.value.length) return;
  emit("updateAutomaticCleanup", {
    enabled: autoEnabled.value,
    intervalHours: Number(autoIntervalHours.value),
    targetIds: [...autoTargetIds.value],
  });
}
const formatTime = (value: string | null | undefined) => value ? new Date(value).toLocaleString("zh-CN", { hour12: false }) : "尚未执行";
</script>

<template>
  <div class="page-stack">
    <section class="page-intro">
      <div><span class="stage-badge">安全白名单</span><h2>维护与清理</h2><p>源码、数据库、加密凭据和测试夹具永远不会进入自动清理范围。</p></div>
      <div class="storage-total"><small>可清理空间</small><strong>{{ format(total) }}</strong></div>
    </section>
    <section class="panel automatic-cleanup-card">
      <div class="automatic-cleanup-heading">
        <div class="automatic-cleanup-icon">↻</div>
        <div><strong>定时自动清理</strong><p>按计划自动清理所选安全目录，无需再次手动确认。</p></div>
        <label class="automatic-switch"><input v-model="autoEnabled" type="checkbox" /><span></span><b>{{ autoEnabled ? "已开启" : "已关闭" }}</b></label>
      </div>
      <div class="automatic-cleanup-settings">
        <label><span>执行周期</span><select v-model.number="autoIntervalHours" :disabled="!autoEnabled"><option :value="6">每 6 小时</option><option :value="12">每 12 小时</option><option :value="24">每天</option><option :value="72">每 3 天</option><option :value="168">每 7 天</option></select></label>
        <div class="auto-targets"><span>自动清理范围</span><label v-for="item in items" :key="item.id"><input v-model="autoTargetIds" type="checkbox" :value="item.id" :disabled="!autoEnabled" /><i>✓</i>{{ item.id }}</label></div>
        <div class="auto-schedule-state"><span>下次执行</span><strong>{{ autoEnabled ? formatTime(automaticCleanup?.nextRunAt) : "计划已暂停" }}</strong><small>上次释放 {{ format(automaticCleanup?.lastFreedBytes ?? 0) }}</small></div>
        <button class="primary-button" :disabled="autoSaving || !autoTargetIds.length" @click="saveAutomaticCleanup">{{ autoSaving ? "正在保存…" : "保存自动清理计划" }}</button>
      </div>
    </section>
    <section class="panel cleanup-panel">
      <div class="cleanup-toolbar">
        <div><strong>临时目录</strong><span>{{ editing ? `已选择 ${selected.length} 项 · ${format(selectedBytes)}` : `共 ${items.length} 项` }}</span></div>
        <div v-if="editing" class="batch-tools">
          <button class="secondary-button compact" :disabled="allSelected" @click="selectAll">全选</button>
          <button class="secondary-button compact" @click="invertSelection">反选</button>
          <button class="secondary-button compact" :disabled="!selected.length" @click="selected = []">取消选择</button>
          <button class="secondary-button compact" @click="cancelEditing">完成</button>
        </div>
        <button v-else class="secondary-button compact" :disabled="!items.length" @click="startEditing">多选编辑</button>
      </div>
      <div v-for="item in items" :key="item.id" class="cleanup-row" :class="{ selected: selected.includes(item.id), editing }" @click="editing && (selected = selected.includes(item.id) ? selected.filter((id) => id !== item.id) : [...selected, item.id])">
        <label v-if="editing" @click.stop><input v-model="selected" type="checkbox" :value="item.id" /><span class="checkbox-ui">✓</span></label>
        <div v-else class="selection-placeholder"></div>
        <div class="folder-icon">▱</div><div class="cleanup-copy"><strong>{{ item.id }}</strong><p :title="item.path">{{ item.path }}</p></div><span>{{ format(item.bytes) }}</span>
      </div>
      <div v-if="!items.length" class="empty-page compact-empty"><h3>没有可清理的临时目录</h3><p>当前开发临时文件已清理干净。</p></div>
      <div class="cleanup-actions"><p>{{ editing ? `已选择 ${selected.length} 个目录，共 ${format(selectedBytes)}` : '点击“多选编辑”后可以批量选择' }}</p><button class="danger-button" :disabled="!selected.length" @click="cleanup">清理所选临时文件</button></div>
    </section>
  </div>
</template>
