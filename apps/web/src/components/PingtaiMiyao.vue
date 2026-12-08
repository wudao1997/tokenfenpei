<script setup lang="ts">
import { ref, watch } from "vue";
import type { Pingtai } from "../leixing";
const props = defineProps<{ platform: Pingtai | null; saving: boolean }>();
const emit = defineEmits<{ close: []; save: [input: { platformId: string; alias: string; apiKey: string; apiBase?: string }]; delete: [platformId: string] }>();
const alias = ref("主 API Key");
const apiKey = ref("");
const apiBase = ref("");
const visible = ref(false);
watch(() => props.platform, (platform) => { alias.value = "主 API Key"; apiKey.value = ""; apiBase.value = ""; visible.value = false; if (platform) document.body.style.overflow = "hidden"; else document.body.style.overflow = ""; });
function submit() { if (props.platform) emit("save", { platformId: props.platform.id, alias: alias.value, apiKey: apiKey.value, apiBase: apiBase.value || undefined }); }
</script>

<template>
  <Teleport to="body"><div v-if="platform" class="modal-backdrop" @click.self="$emit('close')">
    <section class="credential-modal" role="dialog" aria-modal="true" :aria-label="`${platform.name} API Key 配置`">
      <header><div class="platform-logo large">{{ platform.shortName.slice(0,1) }}</div><div><span class="section-kicker">本机加密保险箱</span><h3>{{ platform.name }} API Key</h3></div><button class="modal-close" title="关闭" @click="$emit('close')">×</button></header>
      <div class="credential-security"><span>◆</span><p><strong>Windows DPAPI 加密保存</strong><small>明文不会返回给网页、日志、MCP、SKILL 或其他软件。</small></p></div>
      <label class="form-field"><span>密钥备注</span><input v-model="alias" maxlength="60" placeholder="例如：主账号生产密钥" /></label>
      <label class="form-field"><span>API Key</span><div class="secret-input"><input v-model="apiKey" :type="visible ? 'text' : 'password'" autocomplete="new-password" placeholder="粘贴平台生成的 API Key" /><button type="button" @click="visible=!visible">{{ visible ? '隐藏' : '显示' }}</button></div><small v-if="platform.apiCredentialConfigured">当前已保存：{{ platform.maskedApiKey }}；留空不会自动保留，请输入新密钥后再保存。</small></label>
      <label class="form-field"><span>自定义 API 地址（可选）</span><input v-model="apiBase" type="url" placeholder="默认使用平台官方地址" /><small>仅接受 HTTPS；本机 localhost 可使用 HTTP。</small></label>
      <footer><button v-if="platform.apiCredentialConfigured" class="danger-button" :disabled="saving" @click="$emit('delete', platform.id)">删除密钥</button><span></span><button class="secondary-button" @click="$emit('close')">取消</button><button class="primary-button" :disabled="saving || apiKey.length < 8" @click="submit">{{ saving ? '正在加密…' : '加密保存' }}</button></footer>
    </section>
  </div></Teleport>
</template>
