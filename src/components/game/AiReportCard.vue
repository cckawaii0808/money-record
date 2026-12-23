<script setup lang="ts">
/**
 * AiReportCard — 小招的 AI 月度分析。
 * 金鑰只在 Worker；此元件只傳月份給後端。
 */
import { ref, watch } from "vue";
import Button from "primevue/button";
import { isMockMode } from "../../firebase";
import { generateAiReport, getAiReport, type AiReport } from "../../services/gameApi";
import MascotCat from "./MascotCat.vue";

const props = defineProps<{ month: string }>();
const report = ref<AiReport | null>(null);
const loading = ref(false);
const generating = ref(false);
const error = ref("");

watch(() => props.month, async (month) => {
  report.value = null;
  error.value = "";
  if (isMockMode) return;
  loading.value = true;
  try {
    const result = await getAiReport(month);
    if (month === props.month) report.value = result;
  } catch (e: any) {
    if (month === props.month) error.value = e.message.replace("[Worker API] ", "");
  } finally {
    loading.value = false;
  }
}, { immediate: true });

async function generate() {
  generating.value = true;
  error.value = "";
  try {
    report.value = await generateAiReport(props.month);
  } catch (e: any) {
    error.value = e.message.replace("[Worker API] ", "");
  } finally {
    generating.value = false;
  }
}
</script>

<template>
  <section class="game-card ai-card" aria-labelledby="ai-title" :aria-busy="loading || generating">
    <div class="ai-head">
      <h2 id="ai-title" class="section-heading">🔮 小招的 AI 分析</h2>
      <span v-if="report" class="muted-label meta">{{ report.createdAt }} · 今日剩 {{ report.remaining }} 次</span>
    </div>

    <div v-if="generating" class="thinking">
      <MascotCat mood="happy" :stage="3" :size="72" />
      <p>小招正在翻帳本…🐾</p>
    </div>
    <template v-else-if="report">
      <div class="score-row">
        <div class="score" :style="{ '--score': report.content.score }"><strong>{{ report.content.score }}</strong><small>健康分</small></div>
        <div><h3>{{ report.content.headline }}</h3><p>{{ report.content.summary }}</p></div>
      </div>
      <div class="lists">
        <div><h4>👀 觀察</h4><ul><li v-for="(h, i) in report.content.highlights" :key="i">{{ h }}</li></ul></div>
        <div><h4>💡 建議</h4><ul><li v-for="(s, i) in report.content.suggestions" :key="i">{{ s }}</li></ul></div>
      </div>
      <p class="cat-say">🐱 「{{ report.content.catComment }}」</p>
    </template>
    <p v-else-if="loading" class="muted-label">載入中…</p>
    <p v-else class="intro">讓小招讀讀你的 {{ month }} 帳本：淨資產趨勢、負債比、資產配置，還會參考你的月記。</p>

    <p v-if="error" class="ai-error" role="alert">{{ error }}</p>
    <p v-if="isMockMode" class="muted-label note">示範模式不會呼叫 AI；登入後由後端安全地產生分析。</p>
    <Button v-else :label="report ? '重新分析' : '請小招分析這個月'" icon="pi pi-sparkles" size="small" :severity="report ? 'secondary' : undefined" :loading="generating" @click="generate" />
  </section>
</template>

<style scoped>
.ai-card { display: flex; flex-direction: column; gap: 12px; background: linear-gradient(160deg, var(--lilac-soft), var(--sky-soft)); }
.ai-head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.meta { font-size: 12px; }
.thinking { display: flex; align-items: center; gap: 12px; font-weight: 800; }
.thinking :deep(svg) { animation: think 1s ease-in-out infinite; }
@keyframes think { 50% { transform: rotate(-8deg); } }
.score-row { display: flex; gap: 14px; align-items: center; }
.score { --deg: calc(var(--score) * 3.6deg); flex-shrink: 0; width: 76px; height: 76px; border-radius: 50%; border: var(--outline); display: grid; place-content: center; text-align: center; background: radial-gradient(closest-side, var(--surface-elev) 72%, transparent 73%), conic-gradient(var(--primary) var(--deg), var(--line-soft) 0); }
.score strong { font-size: 24px; font-weight: 900; line-height: 1; }
.score small { font-size: 10px; font-weight: 800; color: var(--text-sub); }
.score-row h3 { margin: 0 0 4px; font-size: 18px; font-weight: 900; }
.score-row p { margin: 0; font-size: 14px; line-height: 1.6; }
.lists { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.lists > div { background: var(--surface-elev); border: 2px solid var(--ink); border-radius: 14px; padding: 10px 12px; }
.lists h4 { margin: 0 0 4px; font-size: 14px; font-weight: 900; }
.lists ul { margin: 0; padding-left: 18px; font-size: 13px; line-height: 1.6; }
.cat-say { margin: 0; padding: 10px 14px; border-radius: 16px; background: var(--butter-soft); border: 2px solid var(--ink); font-weight: 800; }
.intro { margin: 0; font-size: 14px; line-height: 1.6; font-weight: 600; }
.ai-error { margin: 0; color: var(--negative); font-weight: 800; font-size: 13px; }
.note { font-size: 12px; margin: 0; }
.ai-card :deep(.p-button) { align-self: flex-start; }
@media (max-width: 640px) { .lists { grid-template-columns: 1fr; } }
</style>
