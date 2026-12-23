<script setup lang="ts">
/** BadgeTile — 成就徽章；未解鎖顯示灰色剪影與進度提示 */
import type { Achievement } from "../../game/engine";
defineProps<{ badge: Achievement; small?: boolean }>();
</script>

<template>
  <div class="badge" :class="[badge.tier, { locked: !badge.unlocked, small }]" :title="badge.description">
    <span class="badge-medal" aria-hidden="true">{{ badge.unlocked ? badge.icon : '🔒' }}</span>
    <strong>{{ badge.title }}</strong>
    <small v-if="!small">{{ badge.description }}</small>
    <span v-if="!small" class="badge-status">{{ badge.unlocked ? '已解鎖' : (badge.hint ?? '未解鎖') }}</span>
  </div>
</template>

<style scoped>
.badge { display: flex; flex-direction: column; align-items: center; gap: 4px; text-align: center; padding: 16px 10px 12px; border: var(--outline); border-radius: 20px; background: var(--surface-elev); box-shadow: var(--shadow-hard-sm); transition: transform .2s; min-width: 0; }
.badge:not(.locked):hover { transform: translateY(-3px) rotate(-1deg); }
.badge-medal { width: 64px; height: 64px; display: grid; place-items: center; font-size: 32px; border-radius: 50%; border: 3px solid var(--ink); margin-bottom: 4px; }
.bronze .badge-medal { background: radial-gradient(circle at 35% 30%, #ffe2c4, #f2a76b); }
.silver .badge-medal { background: radial-gradient(circle at 35% 30%, #ffffff, #b9c6d8); }
.gold .badge-medal { background: radial-gradient(circle at 35% 30%, #fff6c8, #ffc83d); box-shadow: 0 0 0 4px color-mix(in srgb, var(--butter) 45%, transparent); }
.locked { background: var(--app-bg); border-style: dashed; box-shadow: none; }
.locked .badge-medal { background: var(--line-soft); filter: grayscale(1); border-style: dashed; opacity: .7; }
.locked strong, .locked small { opacity: .6; }
.badge strong { font-size: 14px; font-weight: 900; }
.badge small { font-size: 12px; color: var(--text-sub); line-height: 1.4; }
.badge-status { margin-top: 6px; font-size: 11px; font-weight: 800; padding: 2px 10px; border-radius: 999px; background: var(--mint-soft); border: 1.5px solid var(--ink); }
.locked .badge-status { background: var(--surface); }
.small { padding: 10px 6px; }
.small .badge-medal { width: 46px; height: 46px; font-size: 24px; }
.small strong { font-size: 12px; }
</style>
