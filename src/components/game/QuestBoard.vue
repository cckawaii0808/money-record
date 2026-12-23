<script setup lang="ts">
/** QuestBoard — 本月任務卡；任務從未完成變成完成時放彩帶 */
import { computed, watch } from "vue";
import { useGameState } from "../../game/useGameState";
import { fireConfetti } from "../../utils/confetti";

const props = defineProps<{ month: string; loading?: boolean }>();
const { state } = useGameState();
const quests = computed(() => state.value.quests);
const doneCount = computed(() => quests.value.filter((q) => q.done).length);

// 同月份內，某任務由未完成→完成才慶祝（避免切月份就放彩帶）
watch(quests, (now, before) => {
  if (props.loading || !before) return;
  const newlyDone = now.some((q) => q.done && before.some((b) => b.id === q.id && !b.done));
  if (newlyDone && now.length === before.length) fireConfetti({ count: 80 });
});
</script>

<template>
  <section class="game-card quest-board" aria-labelledby="quest-title">
    <div class="quest-head">
      <h2 id="quest-title" class="section-heading">📜 本月任務</h2>
      <span class="quest-count">{{ doneCount }} / {{ quests.length }}</span>
    </div>
    <p class="muted-label quest-month">{{ month }}</p>
    <ul class="quest-list">
      <li v-for="q in quests" :key="q.id" class="quest" :class="{ done: q.done }">
        <span class="quest-icon" aria-hidden="true">{{ q.icon }}</span>
        <div class="quest-body">
          <strong>{{ q.title }}</strong>
          <small>{{ q.description }}</small>
          <div v-if="q.target > 1" class="quest-progress"><span :style="{ width: `${Math.min(100, q.current / q.target * 100)}%` }" /></div>
        </div>
        <span class="quest-reward">
          <template v-if="q.done"><i class="pi pi-check" aria-hidden="true" /><span class="sr-only">已完成</span></template>
          <template v-else-if="q.target > 1">{{ q.current }}/{{ q.target }}</template>
          <template v-else>+{{ q.xp }}</template>
        </span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.quest-board { display: flex; flex-direction: column; }
.quest-head { display: flex; justify-content: space-between; align-items: center; }
.quest-count { font-weight: 900; padding: 2px 10px; border-radius: 999px; background: var(--butter); border: 2px solid var(--ink); color: var(--ink); font-size: 13px; }
.quest-month { font-size: 12px; margin: 2px 0 10px; }
.quest-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.quest { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border: 2px dashed var(--line-strong); border-radius: 16px; background: var(--surface-elev); transition: background .3s, border-color .3s; }
.quest.done { border: 2px solid var(--ink); background: var(--mint-soft); }
.quest-icon { font-size: 24px; width: 40px; height: 40px; display: grid; place-items: center; border-radius: 12px; background: var(--butter-soft); flex-shrink: 0; }
.quest.done .quest-icon { animation: quest-pop .5s cubic-bezier(.34,1.56,.64,1); }
@keyframes quest-pop { 40% { transform: scale(1.25) rotate(-8deg); } }
.quest-body { flex: 1; min-width: 0; }
.quest-body strong { display: block; font-size: 14px; font-weight: 800; }
.quest.done .quest-body strong { text-decoration: line-through; text-decoration-thickness: 2px; text-decoration-color: var(--positive); }
.quest-body small { display: block; color: var(--text-sub); font-size: 12px; margin-top: 2px; }
.quest-progress { height: 6px; border-radius: 999px; background: var(--app-bg); margin-top: 6px; overflow: hidden; }
.quest-progress span { display: block; height: 100%; background: var(--primary); border-radius: 999px; transition: width .5s; }
.quest-reward { flex-shrink: 0; min-width: 44px; text-align: center; font-size: 12px; font-weight: 900; padding: 4px 8px; border-radius: 999px; background: var(--butter-soft); border: 1.5px solid var(--ink); }
.quest.done .quest-reward { background: var(--positive); color: #fff; }
</style>
