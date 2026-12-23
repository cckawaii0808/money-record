<script setup lang="ts">
/** RecordHeatmap — 記帳日曆：每格一個月，顏色＝活躍帳戶更新比例，顯示星等與月記 */
import { computed } from "vue";
import { useGameState } from "../../game/useGameState";
import { useAssetManagerStore } from "../../stores";
import { JOURNAL_MOODS } from "../../game/engine";

const props = defineProps<{ selectedMonth: string }>();
const emit = defineEmits<{ "select-month": [month: string] }>();
const store = useAssetManagerStore();
const { state } = useGameState();
const statMap = computed(() => new Map(state.value.stats.map((s) => [s.month, s])));
const now = new Date();
const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
const years = computed(() => {
  const first = state.value.stats[0]?.month.slice(0, 4);
  const end = now.getFullYear();
  const start = Math.max(Number(first ?? end), end - 3);
  return Array.from({ length: end - start + 1 }, (_, i) => end - i);
});
function level(month: string) {
  const s = statMap.value.get(month);
  if (!s) return 0;
  return s.coverage >= 1 ? 4 : s.coverage >= 0.6 ? 3 : s.coverage >= 0.3 ? 2 : 1;
}
function moodEmoji(month: string) {
  const j = store.journalByMonth.get(month);
  return j ? JOURNAL_MOODS.find((m) => m.value === j.mood)?.emoji ?? "📔" : "";
}
function title(month: string) {
  const s = statMap.value.get(month);
  if (!s) return `${month}：沒有紀錄`;
  return `${month}：更新 ${s.updated}/${s.active} 個活躍帳戶，${s.starCount} 顆星`;
}
const MONTHS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
</script>

<template>
  <section class="workspace-panel heatmap-panel">
    <div class="head">
      <h2 class="section-heading">🗓️ 記帳日曆</h2>
      <span class="muted-label streak">🔥 連續 {{ state.streak }} 個月・最長 {{ state.bestStreak }} 個月</span>
    </div>
    <div class="grid-wrap">
      <div class="grid" role="grid" aria-label="每月記帳熱力圖">
        <div class="row header" role="row"><span /><span v-for="m in MONTHS" :key="m" class="mh">{{ m }}</span></div>
        <div v-for="y in years" :key="y" class="row" role="row">
          <span class="yh">{{ y }}</span>
          <button v-for="(m, i) in MONTHS" :key="m" type="button" role="gridcell"
            class="cell" :class="[`lv-${level(`${y}-${String(i + 1).padStart(2, '0')}`)}`, { selected: `${y}-${String(i + 1).padStart(2, '0')}` === selectedMonth, future: `${y}-${String(i + 1).padStart(2, '0')}` > thisMonth }]"
            :title="title(`${y}-${String(i + 1).padStart(2, '0')}`)" :aria-label="title(`${y}-${String(i + 1).padStart(2, '0')}`)"
            :disabled="`${y}-${String(i + 1).padStart(2, '0')}` > thisMonth"
            @click="emit('select-month', `${y}-${String(i + 1).padStart(2, '0')}`)">
            <span class="mood">{{ moodEmoji(`${y}-${String(i + 1).padStart(2, '0')}`) }}</span>
            <span v-if="statMap.get(`${y}-${String(i + 1).padStart(2, '0')}`)?.starCount === 3" class="star">★</span>
          </button>
        </div>
      </div>
    </div>
    <div class="legend muted-label">
      少 <i class="cell lv-1" /><i class="cell lv-2" /><i class="cell lv-3" /><i class="cell lv-4" /> 多
      <span>★ 三星　😊 有月記</span>
    </div>
  </section>
</template>

<style scoped>
.heatmap-panel { padding: 18px; display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.streak { font-size: 12px; font-weight: 700; }
.grid-wrap { overflow-x: auto; }
.grid { display: flex; flex-direction: column; gap: 5px; min-width: 330px; }
.row { display: grid; grid-template-columns: 40px repeat(12, minmax(0, 1fr)); gap: 5px; align-items: center; }
.mh, .yh { font-size: 11px; font-weight: 800; color: var(--text-sub); text-align: center; }
.cell { position: relative; aspect-ratio: 1; border-radius: 8px; border: 2px solid var(--line-soft); background: var(--app-bg); padding: 0; cursor: pointer; display: grid; place-items: center; font-size: 12px; transition: transform .15s; }
.cell:not(:disabled):hover { transform: scale(1.15); z-index: 1; }
.cell.future { opacity: .35; cursor: default; border-style: dashed; }
.lv-1 { background: #ffe8d9; border-color: #f6c7a6; }
.lv-2 { background: #ffd0ad; border-color: #f3a877; }
.lv-3 { background: #f8964f; border-color: #dd6a26; }
.lv-4 { background: #dd6a26; border-color: var(--ink); }
:root[data-theme="dark"] .lv-1 { background: #4a3546; }
.cell.selected { outline: 3px solid var(--ink); outline-offset: 1px; }
.mood { line-height: 1; }
.star { position: absolute; top: -7px; right: -5px; font-size: 11px; color: var(--butter); -webkit-text-stroke: 1px var(--ink); }
.legend { display: flex; align-items: center; gap: 4px; font-size: 11px; font-weight: 700; flex-wrap: wrap; }
.legend i.cell { width: 14px; height: 14px; border-radius: 4px; cursor: default; }
.legend span { margin-left: auto; }
</style>
