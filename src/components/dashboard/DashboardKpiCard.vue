<script setup lang="ts">
import Skeleton from "primevue/skeleton";
import { toRef } from "vue";
import { amountColor, changeColor } from "../../utils/valueColors";
import { formatTwd } from "../../utils/formatters";
import { useCountUp } from "../../composables/useCountUp";

const props = defineProps<{
  loading?: boolean;
  netWorth: string;
  totalAsset: string;
  totalLiability: string;
  netWorthValue?: number;
  totalAssetValue?: number;
  totalLiabilityValue?: number;
  delta?: string;
  deltaPct?: number | null;
  deltaValue?: number;
  comparisonMonth?: string | null;
  /** 淨資產創歷史新高 */
  isNewHigh?: boolean;
}>();

// 數字滾動：沒有數值時退回原本格式化字串
const animNet = useCountUp(toRef(props, "netWorthValue"));
const animAsset = useCountUp(toRef(props, "totalAssetValue"));
const animLiability = useCountUp(toRef(props, "totalLiabilityValue"));
const animDelta = useCountUp(toRef(props, "deltaValue"));
const fmt = (value: number) => formatTwd(Math.round(value));
const fmtSigned = (value: number) => `${Math.round(value) > 0 ? "+" : ""}${fmt(value)}`;
</script>

<template>
  <section class="summary" aria-label="所選月份資產摘要" :aria-busy="loading">
    <template v-if="loading">
      <div v-for="index in 4" :key="index" class="summary-item">
        <Skeleton width="5rem" height="0.75rem" />
        <Skeleton width="85%" height="1.75rem" />
      </div>
    </template>
    <template v-else>
      <div class="summary-item">
        <span class="muted-label"><span class="kpi-emoji" aria-hidden="true">💰</span>淨資產 · TWD<span v-if="isNewHigh" class="new-high-badge">🎉 歷史新高</span></span>
        <strong class="summary-value" :class="netWorthValue === undefined ? 'text-main' : amountColor(netWorthValue)">{{ netWorthValue === undefined ? netWorth : fmt(animNet) }}</strong>
      </div>
      <div class="summary-item">
        <span class="muted-label"><span class="kpi-emoji" aria-hidden="true">🐟</span>總資產 · TWD</span>
        <strong class="summary-value" :class="totalAssetValue === undefined ? 'text-main' : amountColor(totalAssetValue)">{{ totalAssetValue === undefined ? totalAsset : fmt(animAsset) }}</strong>
      </div>
      <div class="summary-item">
        <span class="muted-label"><span class="kpi-emoji" aria-hidden="true">🧶</span>總負債 · TWD</span>
        <strong class="summary-value" :class="totalLiabilityValue === undefined ? 'text-main' : amountColor(totalLiabilityValue)">{{ totalLiabilityValue === undefined ? totalLiability : fmt(animLiability) }}</strong>
      </div>
      <div class="summary-item">
        <span class="muted-label"><span class="kpi-emoji" aria-hidden="true">{{ (deltaValue ?? 0) >= 0 ? '🚀' : '🌧️' }}</span>淨資產月變動</span>
        <strong v-if="comparisonMonth" class="summary-value" :class="changeColor(deltaValue)">{{ deltaValue === undefined ? delta : fmtSigned(animDelta) }}</strong>
        <strong v-else class="summary-value summary-value--empty">無比較資料</strong>
      </div>
    </template>
  </section>
</template>

<style scoped>
.summary { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
.summary-item { display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 14px 16px; border: var(--outline); border-radius: var(--radius-lg); box-shadow: var(--shadow-hard); background: var(--surface); transition: transform .2s; }
.summary-item:hover { transform: translateY(-2px); }
.summary-item:nth-child(1) { background: var(--peach-soft); }
.summary-item:nth-child(2) { background: var(--sky-soft); }
.summary-item:nth-child(3) { background: var(--lilac-soft); }
.summary-item:nth-child(4) { background: var(--mint-soft); }
.summary-item > .muted-label { font-size: 13px; line-height: 20px; font-weight: 700; display: flex; align-items: center; flex-wrap: wrap; gap: 4px; }
.kpi-emoji { font-size: 18px; }
.summary-value { font-size: 25px; line-height: 1.25; font-weight: 900; color: var(--text-main); font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.summary-value--empty { font-size: 20px; color: var(--text-sub); }
.new-high-badge { display: inline-flex; margin-left: 8px; padding: 1px 8px; border-radius: 999px; background: var(--butter); color: var(--ink); border: 1.5px solid var(--ink); font-size: 12px; font-weight: 900; animation: badge-pop .5s cubic-bezier(.34,1.56,.64,1); }
@keyframes badge-pop { from { transform: scale(.4); opacity: 0; } to { transform: scale(1); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .new-high-badge { animation: none; } }
.summary-note { font-size: 13px; color: var(--text-sub); }
@media (max-width: 760px) {
  .summary { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .summary-item { padding: 12px; }
  .summary-value { font-size: clamp(15px, 4.6vw, 20px); overflow-wrap: normal; white-space: nowrap; }
}
</style>
