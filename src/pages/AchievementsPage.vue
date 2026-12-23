<script setup lang="ts">
/** AchievementsPage — 成就徽章牆 + 經驗值來源說明 */
import { computed, ref } from "vue";
import PageHeader from "../components/common/PageHeader.vue";
import BadgeTile from "../components/game/BadgeTile.vue";
import MascotCat from "../components/game/MascotCat.vue";
import XpBar from "../components/game/XpBar.vue";
import { useGameState } from "../game/useGameState";
import { STAGE_NAMES, XP_PER_FULL_MONTH, XP_PER_RECORD, XP_PER_STREAK_MONTH, xpForLevel } from "../game/engine";

const { state, catName } = useGameState();
const filter = ref<"all" | "unlocked" | "locked">("all");
const badges = computed(() => state.value.achievements.filter((b) => filter.value === "all" || (filter.value === "unlocked" ? b.unlocked : !b.unlocked)));
const unlockedCount = computed(() => state.value.achievements.filter((b) => b.unlocked).length);
const stages = [
  { stage: 1 as const, from: 1 }, { stage: 2 as const, from: 5 }, { stage: 3 as const, from: 10 }, { stage: 4 as const, from: 20 },
];
</script>

<template>
  <div class="workspace-page achievements-page">
    <PageHeader title="成就徽章牆" :subtitle="`已收集 ${unlockedCount} / ${state.achievements.length} 枚徽章`" emoji="🎖️" />

    <div class="top-grid">
      <section class="game-card level-card" aria-labelledby="level-title">
        <h2 id="level-title" class="section-heading">⭐ {{ catName }} 的等級</h2>
        <div class="level-main">
          <span class="big-level">Lv.{{ state.level.level }}</span>
          <span class="stage-name">{{ state.level.stageName }}</span>
        </div>
        <XpBar :progress="state.level.progress" :label="`${state.xp.toLocaleString()} / ${state.level.nextLevelXp.toLocaleString()} XP`" />
        <dl class="xp-sources">
          <div><dt>🐟 每筆紀錄 +{{ XP_PER_RECORD }}</dt><dd>{{ state.breakdown.records.toLocaleString() }}</dd></div>
          <div><dt>🥫 記滿一個月 +{{ XP_PER_FULL_MONTH }}</dt><dd>{{ state.breakdown.fullMonths.toLocaleString() }}</dd></div>
          <div><dt>🔥 最長連續加成 +{{ XP_PER_STREAK_MONTH }}/月</dt><dd>{{ state.breakdown.streak.toLocaleString() }}</dd></div>
        </dl>
      </section>

      <section class="game-card growth-card" aria-labelledby="growth-title">
        <h2 id="growth-title" class="section-heading">🐱 成長圖鑑</h2>
        <ol class="growth-list">
          <li v-for="s in stages" :key="s.stage" :class="{ reached: state.level.level >= s.from, current: state.level.stage === s.stage }">
            <MascotCat :stage="s.stage" :mood="state.level.level >= s.from ? 'happy' : 'sleepy'" :size="70" :animated="state.level.stage === s.stage" />
            <strong>{{ STAGE_NAMES[s.stage] }}</strong>
            <small>Lv.{{ s.from }}・{{ xpForLevel(s.from).toLocaleString() }} XP</small>
          </li>
        </ol>
      </section>
    </div>

    <section class="badges-section" aria-labelledby="badges-title">
      <div class="badges-head">
        <h2 id="badges-title" class="section-heading">🏅 徽章收藏</h2>
        <div class="segmented-control" role="group" aria-label="徽章篩選">
          <button type="button" :aria-pressed="filter === 'all'" @click="filter = 'all'">全部</button>
          <button type="button" :aria-pressed="filter === 'unlocked'" @click="filter = 'unlocked'">已解鎖 {{ unlockedCount }}</button>
          <button type="button" :aria-pressed="filter === 'locked'" @click="filter = 'locked'">未解鎖</button>
        </div>
      </div>
      <div class="badge-grid">
        <BadgeTile v-for="b in badges" :key="b.id" :badge="b" />
      </div>
      <p v-if="!badges.length" class="muted-label empty">這裡還沒有徽章喔～</p>
    </section>
  </div>
</template>

<style scoped>
.top-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); gap: 18px; }
.level-card { display: flex; flex-direction: column; gap: 14px; background: linear-gradient(135deg, var(--butter-soft), var(--peach-soft)); }
.level-main { display: flex; align-items: baseline; gap: 10px; }
.big-level { font-size: 44px; font-weight: 900; color: var(--primary); line-height: 1; }
.stage-name { font-weight: 800; padding: 3px 12px; border-radius: 999px; background: var(--lilac-soft); border: 2px solid var(--ink); font-size: 13px; }
.xp-sources { margin: 0; display: flex; flex-direction: column; gap: 6px; }
.xp-sources div { display: flex; justify-content: space-between; gap: 8px; padding: 8px 12px; border-radius: 12px; background: color-mix(in srgb, var(--surface-elev) 70%, transparent); border: 2px solid var(--ink); font-size: 13px; font-weight: 700; }
.xp-sources dd { margin: 0; font-weight: 900; font-variant-numeric: tabular-nums; }
.growth-list { list-style: none; margin: 14px 0 0; padding: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.growth-list li { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 12px 6px; border-radius: 18px; border: 2px dashed var(--line-strong); text-align: center; opacity: .55; filter: grayscale(.7); }
.growth-list li.reached { opacity: 1; filter: none; border-style: solid; border-color: var(--ink); background: var(--surface-elev); }
.growth-list li.current { background: var(--butter-soft); box-shadow: var(--shadow-hard-sm); transform: translateY(-3px); }
.growth-list strong { font-size: 13px; font-weight: 900; }
.growth-list small { font-size: 11px; color: var(--text-sub); font-weight: 700; }
.badges-section { margin-top: 22px; }
.badges-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }
.badge-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 14px; }
.empty { text-align: center; padding: 30px; }
@media (max-width: 900px) { .top-grid { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 520px) {
  .growth-list { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .badge-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
}
</style>
