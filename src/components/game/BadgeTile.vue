<script setup lang="ts">
/** BadgeTile — 成就徽章；未解鎖顯示進度，新解鎖顯示 NEW 可點擊領取 */
import type { Achievement } from "../../game/engine";
import type { UnlockedAchievement } from "../../services/gameApi";
defineProps<{ badge: Achievement; info?: UnlockedAchievement; small?: boolean }>();
const emit = defineEmits<{ claim: [id: string] }>();
</script>

<template>
  <div class="badge" :class="[badge.tier, { locked: !badge.unlocked, small, fresh: info && !info.seenAt }]" :title="badge.description">
    <span v-if="info && !info.seenAt" class="new-flag">NEW</span>
    <span class="badge-medal" aria-hidden="true">{{ badge.unlocked ? badge.icon : '🔒' }}</span>
    <strong>{{ badge.title }}</strong>
    <small v-if="!small">{{ badge.description }}</small>
    <template v-if="!small">
      <button v-if="info && !info.seenAt" type="button" class="badge-status claim" @click="emit('claim', badge.id)">領取 🎁</button>
      <span v-else-if="badge.unlocked" class="badge-status">{{ info ? `${info.unlockedAt.slice(0, 10)} 解鎖` : '已達成' }}</span>
      <span v-else class="badge-status todo">{{ badge.progress ?? '未解鎖' }}</span>
    </template>
  </div>
</template>

<style scoped>
.badge { position: relative; display: flex; flex-direction: column; align-items: center; gap: 4px; text-align: center; padding: 16px 10px 12px; border: var(--outline); border-radius: 20px; background: var(--surface-elev); box-shadow: var(--shadow-hard-sm); transition: transform .2s; min-width: 0; }
.badge:not(.locked):hover { transform: translateY(-3px) rotate(-1deg); }
.badge-medal { width: 64px; height: 64px; display: grid; place-items: center; font-size: 32px; border-radius: 50%; border: 3px solid var(--ink); margin-bottom: 4px; }
.bronze .badge-medal { background: radial-gradient(circle at 35% 30%, #ffe2c4, #f2a76b); }
.silver .badge-medal { background: radial-gradient(circle at 35% 30%, #ffffff, #b9c6d8); }
.gold .badge-medal { background: radial-gradient(circle at 35% 30%, #fff6c8, #ffc83d); box-shadow: 0 0 0 4px color-mix(in srgb, var(--butter) 45%, transparent); }
.locked { background: var(--app-bg); border-style: dashed; box-shadow: none; }
.locked .badge-medal { background: var(--line-soft); filter: grayscale(1); border-style: dashed; opacity: .7; }
.locked strong, .locked small { opacity: .6; }
.fresh { animation: fresh-glow 1.6s ease-in-out infinite; }
@keyframes fresh-glow { 50% { box-shadow: 0 3px 0 var(--ink), 0 0 0 6px color-mix(in srgb, var(--butter) 60%, transparent); } }
.new-flag { position: absolute; top: -10px; right: -6px; padding: 2px 8px; border-radius: 999px; background: var(--negative); color: #fff; border: 2px solid var(--ink); font-size: 11px; font-weight: 900; transform: rotate(8deg); }
.badge strong { font-size: 14px; font-weight: 900; }
.badge small { font-size: 12px; color: var(--text-sub); line-height: 1.4; }
.badge-status { margin-top: 6px; font-size: 11px; font-weight: 800; padding: 2px 10px; border-radius: 999px; background: var(--mint-soft); border: 1.5px solid var(--ink); }
.badge-status.todo { background: var(--surface); }
.claim { font: inherit; font-size: 12px; font-weight: 900; cursor: pointer; background: var(--butter); color: #4a3b35; padding: 4px 14px; box-shadow: 0 2px 0 var(--ink); }
.claim:active { transform: translateY(2px); box-shadow: none; }
.small { padding: 10px 6px; }
.small .badge-medal { width: 46px; height: 46px; font-size: 24px; }
.small strong { font-size: 12px; }
</style>
