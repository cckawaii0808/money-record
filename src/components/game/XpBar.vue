<script setup lang="ts">
/** XpBar — 經驗值進度條 */
defineProps<{ progress: number; label?: string; compact?: boolean }>();
</script>

<template>
  <div class="xp-bar" :class="{ compact }" role="progressbar" :aria-valuenow="Math.round(progress * 100)" aria-valuemin="0" aria-valuemax="100" :aria-label="label ?? '經驗值進度'">
    <span class="xp-fill" :style="{ width: `${Math.max(4, Math.min(100, progress * 100))}%` }" />
    <span v-if="label && !compact" class="xp-text">{{ label }}</span>
  </div>
</template>

<style scoped>
.xp-bar { position: relative; height: 22px; background: var(--app-bg); border: var(--outline); border-radius: 999px; overflow: hidden; }
.xp-bar.compact { height: 10px; border-width: 1.5px; }
.xp-fill { position: absolute; inset: 0 auto 0 0; border-radius: 999px; background: repeating-linear-gradient(-45deg, var(--butter) 0 10px, #ffe58f 10px 20px); background-size: 28px 28px; border-right: 2px solid var(--ink); transition: width .8s cubic-bezier(.34,1.56,.64,1); animation: xp-stripe 1.2s linear infinite; }
.compact .xp-fill { border-right-width: 1.5px; }
/* 填色是奶黃色，深淺模式都固定用深棕字確保對比 */
.xp-text { position: relative; display: block; text-align: center; font-size: 12px; line-height: 18px; font-weight: 800; color: #4a3b35; }
@keyframes xp-stripe { to { background-position: 28px 0; } }
</style>
