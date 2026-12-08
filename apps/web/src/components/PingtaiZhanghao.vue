<script setup lang="ts">
import { computed, ref } from "vue";
import type { Pingtai, QuanPingtaiShuaxinZhuangtai } from "../leixing";
import { benjiFuwu } from "../api/benji_fuwu";
import PingtaiMiyao from "./PingtaiMiyao.vue";
import QuanPingtaiShuaxin from "./QuanPingtaiShuaxin.vue";
import ZhipuDengluTishi from "./ZhipuDengluTishi.vue";
const props = defineProps<{ platforms: Pingtai[]; loggingPlatformIds: string[]; allRefreshState:QuanPingtaiShuaxinZhuangtai|null }>();
const emit = defineEmits<{ login: [platformId: string]; refresh: []; notice: [message: string]; refreshAll:[] }>();
const query = ref("");
const credentialPlatform = ref<Pingtai | null>(null);
const credentialSaving = ref(false);
const filtered = computed(() => props.platforms.filter((item) => `${item.name}${item.models}`.toLowerCase().includes(query.value.toLowerCase())));
const refreshingAll=computed(()=>["running","waiting_login"].includes(props.allRefreshState?.status??"idle"));
async function saveCredential(input: { platformId: string; alias: string; apiKey: string; apiBase?: string }) { credentialSaving.value=true; try { await benjiFuwu.savePlatformCredential(input.platformId,input); credentialPlatform.value=null; emit("notice","API Key 已使用 Windows DPAPI 加密保存"); emit("refresh"); } catch(error){ emit("notice",error instanceof Error?error.message:"API Key 保存失败"); } finally { credentialSaving.value=false; } }
async function deleteCredential(platformId:string){ if(!window.confirm("确定删除该平台保存的 API Key 吗？"))return; credentialSaving.value=true; try{await benjiFuwu.deletePlatformCredential(platformId);credentialPlatform.value=null;emit("notice","平台 API Key 已删除");emit("refresh");}catch(error){emit("notice",error instanceof Error?error.message:"删除失败");}finally{credentialSaving.value=false;} }
</script>

<template>
  <div class="page-stack">
    <section class="page-intro"><div><span class="stage-badge">18 个平台目录</span><h2>平台与账号</h2><p>每个账号使用独立浏览器会话，本地保存；全平台刷新会逐个检查，验证成功后自动关闭浏览器。</p></div><div class="platform-intro-actions"><label class="search-box"><span>⌕</span><input v-model="query" placeholder="搜索平台或模型" /></label><QuanPingtaiShuaxin :state="allRefreshState" @refresh-all="$emit('refreshAll')" /></div></section>
    <section class="platform-grid">
      <article v-for="platform in filtered" :key="platform.id" class="platform-card">
        <div class="platform-card-top"><div class="platform-logo large">{{ platform.shortName.slice(0, 1) }}</div><span class="priority-chip">P{{ platform.priority }}</span></div>
        <h3>{{ platform.name }}</h3><p>{{ platform.models }} · {{ platform.accountCount }} 个账号</p>
        <div class="source-line" :class="{ connected: platform.status === 'ready', waiting: platform.status === 'warning' }"><span class="source-dot"></span>{{ platform.status === 'ready' ? '已连接 · 浏览器会话有效' : platform.status === 'warning' ? '等待登录完成或状态检查' : '尚未配置数据源' }}</div>
        <ZhipuDengluTishi v-if="platform.id === 'zhipu' && platform.loginIssue" :issue="platform.loginIssue" @notice="$emit('notice', $event)" />
        <div class="credential-line" :class="{ configured: platform.apiCredentialConfigured }"><span>钥</span><div><strong>{{ platform.apiCredentialConfigured ? 'API Key 已保存' : 'API Key 未配置' }}</strong><small>{{ platform.maskedApiKey || '配置后可供本机统一网关调用' }}</small></div></div>
        <div class="platform-card-actions">
          <button class="secondary-button" :class="{ connected: platform.status === 'ready', working: loggingPlatformIds.includes(platform.id) }" :disabled="refreshingAll || !platform.loginSupported || loggingPlatformIds.includes(platform.id)" @click="$emit('login', platform.id)">
            {{ !platform.loginSupported ? '连接待开发' : loggingPlatformIds.includes(platform.id) ? '正在打开…' : platform.status === 'ready' ? '检查连接' : platform.status === 'warning' ? '继续登录' : '连接账号' }}
            <span>{{ loggingPlatformIds.includes(platform.id) ? '◌' : platform.status === 'ready' ? '✓' : platform.loginSupported ? '→' : '·' }}</span>
          </button>
          <a v-if="platform.consoleUrl" class="platform-open-button" :href="platform.consoleUrl" target="_blank" rel="noopener noreferrer" title="在浏览器中打开官方平台">打开平台 <span>↗</span></a>
          <button class="platform-key-button" :class="{ configured: platform.apiCredentialConfigured }" @click="credentialPlatform=platform">{{platform.apiCredentialConfigured?'管理密钥':'配置密钥'}} <span>⌁</span></button>
        </div>
      </article>
      <div v-if="filtered.length === 0" class="empty-page"><div>⌕</div><h3>没有匹配的平台</h3><p>换一个关键词试试。</p></div>
    </section>
    <PingtaiMiyao :platform="credentialPlatform" :saving="credentialSaving" @close="credentialPlatform=null" @save="saveCredential" @delete="deleteCredential" />
  </div>
</template>
