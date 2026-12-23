<script setup lang="ts">
/** FeedCan — 罐頭裝滿進度（SVG），ratio 0–1 */
import { computed } from "vue";
const props = withDefaults(defineProps<{ ratio: number; size?: number }>(), { size: 54 });
const level = computed(() => Math.max(0, Math.min(1, props.ratio)));
// 罐身內部 y 從 18 到 58（高 40）
const fillY = computed(() => 58 - 40 * level.value);
const uid = `can-${Math.random().toString(36).slice(2, 8)}`;
</script>

<template>
  <svg :width="size" :height="size * 1.1" viewBox="0 0 60 66" role="img" :aria-label="`罐頭裝滿 ${Math.round(level * 100)}%`" class="feed-can" :class="{ full: level >= 1 }">
    <defs><clipPath :id="uid"><rect x="10" y="16" width="40" height="44" rx="4" /></clipPath></defs>
    <rect x="10" y="16" width="40" height="44" rx="4" fill="var(--surface-elev)" />
    <g :clip-path="`url(#${uid})`">
      <rect class="food" x="6" :y="fillY" width="48" height="50" fill="var(--peach)" />
      <path class="wave" :d="`M6 ${fillY} q6 -4 12 0 t12 0 t12 0 t12 0 v6 h-48 z`" fill="var(--primary)" opacity=".55" />
    </g>
    <rect x="10" y="16" width="40" height="44" rx="4" fill="none" stroke="var(--ink)" stroke-width="3" />
    <rect x="8" y="10" width="44" height="8" rx="3" fill="var(--butter)" stroke="var(--ink)" stroke-width="3" />
    <text x="30" y="44" text-anchor="middle" font-size="13">🐟</text>
  </svg>
</template>

<style scoped>
.feed-can { display: block; overflow: visible; }
.food, .wave { transition: y .8s cubic-bezier(.34,1.56,.64,1), d .8s; }
.wave { animation: wave 2s ease-in-out infinite; }
@keyframes wave { 50% { transform: translateX(-6px); } }
.full { animation: can-bounce .6s cubic-bezier(.34,1.56,.64,1); }
@keyframes can-bounce { 40% { transform: scale(1.15) rotate(-6deg); } }
</style>
