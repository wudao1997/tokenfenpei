<script setup lang="ts">
import { onMounted, ref } from "vue";
import { benjiFuwu } from "../api/benji_fuwu";
import type { MoxingWangguanXinxi } from "../leixing";

const emit = defineEmits<{ notice: [message: string] }>();
const info = ref<MoxingWangguanXinxi | null>(null);

async function copy(value: string, message: string) {
  await navigator.clipboard.writeText(value);
  emit("notice", message);
}

onMounted(async () => { info.value = await benjiFuwu.modelGateway(); });
</script>

<template>
  <section class="panel gateway-panel">
    <div class="panel-heading">
      <div><span class="section-kicker">QClaw / OpenClaw / Hermes</span><h3>本地 OpenAI 兼容网关</h3></div>
      <span class="status-tag success">免费模型自动换路</span>
    </div>
    <p class="gateway-lead">外部软件只连接一个虚拟模型。工具会按用途选择同类型免费模型；同类型都不可用时，再回退兼容多模态模型。</p>
    <div v-if="info" class="gateway-setup-grid">
      <div class="gateway-setting"><span>Base URL</span><code>{{ info.baseUrl }}</code><button class="text-button" @click="copy(info.baseUrl, 'Base URL 已复制')">复制</button></div>
      <div class="gateway-setting"><span>推荐模型</span><code>token-auto</code><button class="text-button" @click="copy('token-auto', '模型名已复制')">复制</button></div>
      <div class="gateway-setting"><span>API Key</span><strong>使用“应用接入”页面生成的 tm_app_… 密钥</strong></div>
    </div>
    <div class="gateway-flow">
      <span>1. 保存平台 API Key</span><i>→</i><span>2. 创建应用密钥</span><i>→</i><span>3. QClaw 添加自定义模型</span><i>→</i><span>4. 选择 token-auto</span>
    </div>
    <div v-if="info" class="gateway-models">
      <span v-for="model in info.models" :key="model.id" :title="model.description">{{ model.id }}</span>
    </div>
    <div class="safe-note"><strong>付费保护：</strong>{{ info?.paidProtection || '正在读取…' }}。平台 Cookie、API Key、短信码和 MFA 不会写入 SKILL。</div>
  </section>
</template>
