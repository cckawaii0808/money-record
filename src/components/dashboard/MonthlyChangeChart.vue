<script setup lang="ts">
/** MonthlyChangeChart — 每月淨資產變化長條圖（漲＝薄荷、跌＝珊瑚），點擊切換月份 */
import { computed, onMounted, onUnmounted, ref } from "vue";
import type { ChartData, ChartOptions, Plugin } from "chart.js";
import Chart from "../common/LineChart.vue";
import { useGameState } from "../../game/useGameState";
import { formatShort } from "../../game/engine";

const props = defineProps<{ selectedMonth: string; loading?: boolean }>();
const emit = defineEmits<{ "select-month": [month: string] }>();
const { state } = useGameState();
const range = ref<12 | 24>(12);

const rows = computed(() => state.value.stats.slice(1).slice(-range.value).map((s) => {
  const index = state.value.stats.findIndex((x) => x.month === s.month);
  return { month: s.month, change: s.net - state.value.stats[index - 1].net, stars: s.starCount };
}));
const best = computed(() => rows.value.reduce((m, r) => (r.change > (m?.change ?? -Infinity) ? r : m), null as null | (typeof rows.value)[number]));
const worst = computed(() => rows.value.reduce((m, r) => (r.change < (m?.change ?? Infinity) ? r : m), null as null | (typeof rows.value)[number]));
const ups = computed(() => rows.value.filter((r) => r.change > 0).length);

const colors = ref({ pos: "#2e9e6e", neg: "#e0555f", text: "#8a7468", line: "#f0e2d2", ink: "#4a3b35", surface: "#fff" });
let observer: MutationObserver | undefined;
function refresh() {
  const css = getComputedStyle(document.documentElement);
  const read = (n: string) => css.getPropertyValue(n).trim();
  colors.value = { pos: read("--mint") || colors.value.pos, neg: read("--rose") || colors.value.neg, text: read("--text-sub"), line: read("--line-soft"), ink: read("--ink"), surface: read("--surface-elev") };
}
onMounted(() => { refresh(); observer = new MutationObserver(refresh); observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] }); });
onUnmounted(() => observer?.disconnect());

const data = computed<ChartData<"bar">>(() => ({
  labels: rows.value.map((r) => r.month.slice(2).replace("-", "/")),
  datasets: [{
    data: rows.value.map((r) => r.change),
    backgroundColor: rows.value.map((r) => (r.change >= 0 ? colors.value.pos : colors.value.neg)),
    borderColor: rows.value.map((r) => (r.month === props.selectedMonth ? colors.value.ink : "transparent")),
    borderWidth: 2.5, borderRadius: 8, borderSkipped: false, maxBarThickness: 28,
  }],
}));
const options = computed<ChartOptions<"bar">>(() => ({
  responsive: true, maintainAspectRatio: false, layout: { padding: { top: 22 } },
  onClick: (_e, els) => { const r = rows.value[els[0]?.index ?? -1]; if (r) emit("select-month", r.month); },
  plugins: {
    legend: { display: false },
    tooltip: { backgroundColor: colors.value.surface, titleColor: colors.value.ink, bodyColor: colors.value.ink, borderColor: colors.value.ink, borderWidth: 2, cornerRadius: 12,
      callbacks: { title: (items) => rows.value[items[0].dataIndex]?.month ?? "", label: (ctx) => `淨資產 ${Number(ctx.parsed.y) >= 0 ? "+" : ""}${formatShort(Number(ctx.parsed.y))}`, footer: (items) => `結算 ${"★".repeat(rows.value[items[0].dataIndex]?.stars ?? 0)}` } },
  },
  scales: {
    x: { grid: { display: false }, ticks: { color: colors.value.text, maxRotation: 0, autoSkip: true, maxTicksLimit: 12 } },
    y: { grid: { color: colors.value.line }, border: { display: false }, ticks: { color: colors.value.text, maxTicksLimit: 5, callback: (v) => formatShort(Number(v)).replace(" 元", "") } },
  },
}));
// 最大漲幅與跌幅上方放表情
const emojiPlugin: Plugin<"bar"> = {
  id: "barEmoji",
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    const meta = chart.getDatasetMeta(0);
    ctx.save(); ctx.textAlign = "center"; ctx.font = "16px sans-serif";
    rows.value.forEach((r, i) => {
      const bar = meta.data[i] as any;
      if (!bar) return;
      if (best.value && r.month === best.value.month && r.change > 0) ctx.fillText("🚀", bar.x, bar.y - 6);
      if (worst.value && r.month === worst.value.month && r.change < 0) ctx.fillText("🌧️", bar.x, bar.base - 6);
    });
    ctx.restore();
  },
};
</script>

<template>
  <section class="workspace-panel change-panel" :aria-busy="loading">
    <div class="toolbar head">
      <div>
        <h2 class="section-heading">📊 每月存糧變化</h2>
        <p class="muted-label sub">近 {{ rows.length }} 個紀錄月中，{{ ups }} 個月成長</p>
      </div>
      <div class="segmented-control" role="group" aria-label="期間">
        <button type="button" :aria-pressed="range === 12" @click="range = 12">12 月</button>
        <button type="button" :aria-pressed="range === 24" @click="range = 24">24 月</button>
      </div>
    </div>
    <div class="facts" v-if="best && worst">
      <span class="fact up">🚀 最會存 {{ best.month }} <b>+{{ formatShort(best.change) }}</b></span>
      <span v-if="worst.change < 0" class="fact down">🌧️ 最燒錢 {{ worst.month }} <b>{{ formatShort(worst.change) }}</b></span>
    </div>
    <div class="chart-box">
      <p v-if="!rows.length" class="muted-label empty">累積兩個月以上紀錄後就能看到每月變化 🐾</p>
      <Chart v-else type="bar" :data="data" :options="options" :plugins="[emojiPlugin]" label="每月淨資產變化長條圖" />
    </div>
  </section>
</template>

<style scoped>
.change-panel { padding: 18px; display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.head { justify-content: space-between; }
.sub { margin: 2px 0 0; font-size: 12px; }
.facts { display: flex; flex-wrap: wrap; gap: 6px; }
.fact { font-size: 12px; font-weight: 700; padding: 3px 10px; border-radius: 999px; border: 1.5px solid var(--ink); }
.fact.up { background: var(--mint-soft); }
.fact.down { background: var(--rose-soft); }
.fact b { font-weight: 900; }
.chart-box { height: 230px; }
.empty { text-align: center; padding-top: 80px; }
</style>
