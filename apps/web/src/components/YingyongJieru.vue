<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { benjiFuwu } from "../api/benji_fuwu";
import type { YingyongXinxi, YongtuLeixing } from "../leixing";
const emit = defineEmits<{ notice: [message: string] }>();
const items = ref<YingyongXinxi[]>([]); const loading = ref(false); const name = ref(""); const task = ref<YongtuLeixing>("text"); const allowPaid = ref(false); const fallback = ref(true); const generatedKey = ref("");
const taskOptions: Array<{ id: YongtuLeixing; label: string; category: string }> = [
  {id:"text",label:"文本对话",category:"text"},{id:"reasoning",label:"文本推理",category:"text"},{id:"code",label:"代码",category:"text"},{id:"long_text",label:"长文本",category:"text"},{id:"translation",label:"翻译",category:"text"},{id:"vision",label:"图片理解",category:"vision"},{id:"ocr",label:"OCR",category:"vision"},{id:"multimodal",label:"多模态",category:"multimodal"},{id:"speech",label:"语音",category:"speech"},{id:"embedding",label:"向量嵌入",category:"embedding"},
];
const category = computed(() => taskOptions.find((item) => item.id === task.value)?.category ?? "text");
async function refresh(){ items.value=(await benjiFuwu.applications()).items; }
async function create(){ loading.value=true; try{const result=await benjiFuwu.createApplication({name:name.value,defaultTaskType:task.value,allowedCategories:[category.value],allowMultimodalFallback:fallback.value,allowPaid:allowPaid.value,maxConcurrency:2}); generatedKey.value=result.apiKey; name.value=""; await refresh(); emit("notice","应用已创建；调用密钥只显示这一次");}catch(error){emit("notice",error instanceof Error?error.message:"创建失败");}finally{loading.value=false;} }
async function rotate(appId:string){if(!window.confirm("轮换后旧调用密钥会立即失效，确定继续吗？"))return;const result=await benjiFuwu.rotateApplicationKey(appId);generatedKey.value=result.apiKey;emit("notice","应用调用密钥已轮换");}
async function remove(appId:string){if(!window.confirm("确定删除这个外部应用吗？"))return;await benjiFuwu.deleteApplication(appId);await refresh();emit("notice","应用已删除");}
async function copyKey(){await navigator.clipboard.writeText(generatedKey.value);emit("notice","调用密钥已复制，请安全保存");}
onMounted(()=>refresh().catch((e)=>emit("notice",e instanceof Error?e.message:"应用读取失败")));
</script>

<template><div class="page-stack">
  <section class="page-intro"><div><span class="stage-badge">统一调用入口</span><h2>应用接入</h2><p>为外部软件生成独立调用密钥，并限定用途、能力回退与付费权限。</p></div></section>
  <section class="application-layout">
    <article class="panel application-create"><div class="panel-heading"><div><span class="section-kicker">新增应用</span><h3>创建调用身份</h3></div><span class="status-tag success">平台密钥不外泄</span></div>
      <div class="application-form"><label class="form-field"><span>应用名称</span><input v-model="name" maxlength="80" placeholder="例如：文案生成工具" /></label><label class="form-field"><span>默认用途</span><select v-model="task"><option v-for="option in taskOptions" :key="option.id" :value="option.id">{{option.label}}</option></select></label>
      <label class="switch-row"><div><strong>同类型耗尽后允许多模态回退</strong><small>例如文本模型耗尽后，继续选择支持文本的全模态模型</small></div><input v-model="fallback" type="checkbox"/><span class="switch"></span></label>
      <label class="switch-row paid-warning"><div><strong>允许付费模型</strong><small>默认关闭；即使打开，价格未配置时仍会安全停止</small></div><input v-model="allowPaid" type="checkbox"/><span class="switch"></span></label>
      <button class="primary-button full" :disabled="loading || !name.trim()" @click="create">{{loading?'正在创建…':'创建应用并生成密钥'}}</button></div>
    </article>
    <article class="panel application-list"><div class="panel-heading"><div><span class="section-kicker">已接入软件</span><h3>{{items.length}} 个应用</h3></div></div>
      <div v-if="!items.length" class="simulation-empty compact-app-empty"><div>⌁</div><h3>还没有外部应用</h3><p>创建后可通过本机路由接口调用。</p></div>
      <div v-for="app in items" :key="app.id" class="application-row"><div class="application-symbol">{{app.name.slice(0,1)}}</div><div><strong>{{app.name}}</strong><p>{{taskOptions.find(t=>t.id===app.defaultTaskType)?.label}} · {{app.allowMultimodalFallback?'允许多模态回退':'仅同类型'}} · {{app.allowPaid?'已授权付费':'禁止付费'}}</p><small>{{app.id}}</small></div><span class="status-tag success">有效</span><button class="text-button" @click="rotate(app.id)">轮换密钥</button><button class="text-button danger-text" @click="remove(app.id)">删除</button></div>
    </article>
  </section>
  <section v-if="generatedKey" class="generated-key-panel"><div><strong>应用调用密钥（仅显示一次）</strong><p>请复制到外部软件。模型额度管家只保存哈希，关闭后无法找回。</p></div><code>{{generatedKey}}</code><button class="primary-button" @click="copyKey">复制密钥</button><button class="modal-close" @click="generatedKey=''">×</button></section>
</div></template>
