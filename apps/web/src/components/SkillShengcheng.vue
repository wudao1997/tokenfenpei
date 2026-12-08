<script setup lang="ts">
import { ref } from "vue";
import type { SkillShengchengJieguo, SkillMubiao } from "../leixing";
import MoxingWangguan from "./MoxingWangguan.vue";

defineProps<{ generating: boolean; result: SkillShengchengJieguo | null }>();
const emit = defineEmits<{ generate: [target: SkillMubiao]; notice: [message: string] }>();
const target = ref<SkillMubiao>("universal");
const options: Array<{ id: SkillMubiao; name: string; description: string }> = [
  { id: "universal", name: "通用包", description: "同时适用于 QClaw/OpenClaw 与 Hermes，推荐日常导出。" },
  { id: "openclaw", name: "OpenClaw", description: "按 OpenClaw 模板组织，包含本地网关、额度查询与自动换路。" },
  { id: "hermes", name: "Hermes", description: "包含 OpenAI 兼容网关、REST/MCP 接入与付费保护边界。" },
];
const format = (bytes: number) => bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
</script>

<template>
  <div class="page-stack">
    <section class="page-intro"><div><span class="stage-badge">Agent 接入</span><h2>生成 SKILL</h2><p>让 QClaw、OpenClaw 或 Hermes 通过本地网关使用已接入平台，模型额度不足时自动换路。</p></div></section>
    <MoxingWangguan @notice="emit('notice', $event)" />
    <section class="panel skill-generator-panel">
      <div class="skill-generator-heading"><div class="skill-package-icon">S</div><div><strong>token-quota-manager</strong><p>生成标准 SKILL.md，以及 API、平台和路由规则参考文件。</p></div><span>不包含账号凭据</span></div>
      <div class="skill-target-grid">
        <label v-for="option in options" :key="option.id" :class="{ selected: target === option.id }">
          <input v-model="target" type="radio" :value="option.id" />
          <i>{{ option.id === 'universal' ? '通' : option.id === 'openclaw' ? 'O' : 'H' }}</i>
          <strong>{{ option.name }}</strong><p>{{ option.description }}</p><span>✓</span>
        </label>
      </div>
      <div class="skill-generator-actions">
        <div><strong>安全边界已写入</strong><p>默认禁止付费；不读取 Cookie、API Key、密码、短信码或验证码。</p></div>
        <button class="primary-button" :disabled="generating" @click="emit('generate', target)">{{ generating ? "正在生成…" : "生成 SKILL 包" }}</button>
      </div>
      <div v-if="result" class="skill-result">
        <div><span>✓</span><div><strong>生成成功 · {{ result.targetName }}</strong><p>{{ result.fileName }} · {{ format(result.bytes) }}</p></div></div>
        <a class="primary-button" :href="result.downloadUrl" download>下载 ZIP</a>
      </div>
    </section>
  </div>
</template>
