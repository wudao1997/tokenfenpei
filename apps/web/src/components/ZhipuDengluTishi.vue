<script setup lang="ts">
import { ref } from "vue";
import type { ZhipuDengluWenti } from "../leixing";
import { benjiFuwu } from "../api/benji_fuwu";

defineProps<{ issue: ZhipuDengluWenti }>();
const emit = defineEmits<{ notice: [message: string] }>();
const switching = ref<"account" | "wechat" | null>(null);

async function switchMode(mode: "account" | "wechat") {
  if (switching.value) return;
  switching.value = mode;
  try {
    const result = await benjiFuwu.switchZhipuLoginMode(mode);
    emit("notice", `智谱登录窗口已切换到${result.label}`);
  } catch (error) {
    emit("notice", error instanceof Error ? error.message : "智谱登录方式切换失败");
  } finally {
    switching.value = null;
  }
}
</script>

<template>
  <div class="zhipu-login-issue" role="alert">
    <div><strong>短信接口暂不可用</strong><small>{{ issue.message }}</small></div>
    <p>{{ issue.suggestion }}</p>
    <div class="zhipu-login-options">
      <button :disabled="Boolean(switching)" @click="switchMode('account')">{{ switching === 'account' ? '切换中…' : '账号登录' }}</button>
      <button :disabled="Boolean(switching)" @click="switchMode('wechat')">{{ switching === 'wechat' ? '切换中…' : '微信扫码' }}</button>
    </div>
  </div>
</template>

