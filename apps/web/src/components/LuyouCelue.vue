<script setup lang="ts">
import { ref } from "vue";
import { benjiFuwu } from "../api/benji_fuwu";
const emit = defineEmits<{ notice: [message: string] }>();
const allowPaid = ref(false);
const running = ref(false);
const result = ref<{ decision: string; reason: string; candidate: { id: string } | null } | null>(null);
async function simulate() {
  running.value = true;
  try { result.value = await benjiFuwu.simulate(allowPaid.value); }
  catch (error) { emit("notice", error instanceof Error ? error.message : "模拟失败"); }
  finally { running.value = false; }
}
</script>
<template>
  <div class="page-stack"><section class="page-intro"><div><span class="stage-badge">可解释路由</span><h2>路由策略模拟器</h2><p>用测试候选验证“免费优先”和“未授权禁止付费”，不会发起真实模型请求。</p></div></section>
    <section class="routing-layout"><article class="panel policy-card"><div class="panel-heading"><div><span class="section-kicker">应用策略</span><h3>默认安全策略</h3></div><span class="status-tag success">已启用</span></div>
      <div class="policy-list"><div><span>1</span><p><strong>能力硬条件</strong><small>文本对话 + 工具调用</small></p></div><div><span>2</span><p><strong>免费额度安全余量</strong><small>预计用量额外保留 10%</small></p></div><div><span>3</span><p><strong>最早到期优先</strong><small>减少免费资源过期浪费</small></p></div></div>
      <label class="switch-row"><div><strong>允许付费候选</strong><small>此开关只影响本次模拟</small></div><input v-model="allowPaid" type="checkbox" /><span class="switch"></span></label>
      <button class="primary-button full" :disabled="running" @click="simulate">{{ running ? "正在计算" : "运行路由模拟" }}</button></article>
      <article class="panel simulation-card"><span class="section-kicker">模拟结果</span><div v-if="!result" class="simulation-empty"><div>⑂</div><h3>等待运行</h3><p>当前测试候选的免费额度均为 0。</p></div><div v-else class="decision" :class="result.decision"><span>{{ result.decision === 'stopped' ? '已停止' : result.decision === 'paid' ? '付费候选' : '免费候选' }}</span><h3>{{ result.candidate?.id ?? '未选择任何模型' }}</h3><p>{{ result.reason }}</p></div></article>
    </section>
  </div>
</template>
