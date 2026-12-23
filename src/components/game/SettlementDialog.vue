<script setup lang="ts">
/** SettlementDialog — 「一口氣餵食」完成後的結算卡：星等、XP、新徽章、邀請寫月記 */
import { computed, ref } from "vue";
import Dialog from "primevue/dialog";
import Button from "primevue/button";
import MascotCat from "./MascotCat.vue";
import JournalDialog from "./JournalDialog.vue";
import { useGameState } from "../../game/useGameState";
import { formatShort, type Achievement } from "../../game/engine";
import { useAssetManagerStore } from "../../stores";

const props = defineProps<{ visible: boolean; month: string; saved: number; xpGained: number; newBadges: Achievement[]; levelUp: boolean }>();
const emit = defineEmits<{ "update:visible": [value: boolean] }>();
const store = useAssetManagerStore();
const { state } = useGameState();
const journalOpen = ref(false);
const stat = computed(() => state.value.stats.find((s) => s.month === props.month) ?? null);
const prevStat = computed(() => { const i = state.value.stats.findIndex((s) => s.month === props.month); return i > 0 ? state.value.stats[i - 1] : null; });
const change = computed(() => stat.value && prevStat.value ? stat.value.net - prevStat.value.net : null);
const hasJournal = computed(() => store.journalByMonth.has(props.month));
const mood = computed(() => (stat.value?.starCount ?? 0) >= 2 ? "happy" : "normal");
</script>

<template>
  <Dialog :visible="visible" modal :draggable="false" :showHeader="false" style="width: min(440px, 94vw)" :pt="{ content: { class: 'settle-content' } }" @update:visible="emit('update:visible', $event)">
    <div class="settle">
      <div class="ribbon">🎉 {{ month }} 餵食完成！</div>
      <MascotCat :mood="mood" :stage="state.level.stage" :size="110" />
      <div class="stars" :aria-label="`${stat?.starCount ?? 0} 顆星`">
        <span v-for="i in 3" :key="i" class="star" :class="{ on: i <= (stat?.starCount ?? 0) }" :style="{ animationDelay: `${0.2 + i * 0.18}s` }">★</span>
      </div>
      <dl class="results">
        <div><dt>🐟 本次更新</dt><dd>{{ saved }} 個帳戶</dd></div>
        <div v-if="change !== null"><dt>💰 淨資產變化</dt><dd :class="change >= 0 ? 'text-positive' : 'text-negative'">{{ change >= 0 ? '+' : '' }}{{ formatShort(change) }}</dd></div>
        <div><dt>✨ 獲得經驗</dt><dd class="xp">+{{ xpGained }} XP</dd></div>
      </dl>
      <p v-if="levelUp" class="level-up">⬆️ 升級了！現在是 Lv.{{ state.level.level }} {{ state.level.stageName }}</p>
      <div v-if="newBadges.length" class="badges">
        <strong>🎖️ 解鎖新徽章</strong>
        <div class="badge-row"><span v-for="b in newBadges" :key="b.id" class="mini-badge" :title="b.description">{{ b.icon }} {{ b.title }}</span></div>
      </div>
      <div class="actions">
        <Button v-if="!hasJournal" label="寫下這個月的月記 (+20 XP)" icon="pi pi-book" @click="journalOpen = true" />
        <Button label="好喔！" :severity="hasJournal ? undefined : 'secondary'" @click="emit('update:visible', false)" />
      </div>
    </div>
    <JournalDialog v-model:visible="journalOpen" :month="month" />
  </Dialog>
</template>

<style scoped>
.settle { display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; padding-top: 18px; }
.ribbon { font-size: 18px; font-weight: 900; padding: 6px 18px; border-radius: 999px; background: var(--butter); border: var(--outline); box-shadow: var(--shadow-hard-sm); color: #4a3b35; animation: drop .5s cubic-bezier(.34,1.56,.64,1); }
@keyframes drop { from { transform: translateY(-20px) scale(.8); opacity: 0; } }
.stars { display: flex; gap: 6px; }
.star { font-size: 44px; line-height: 1; color: var(--line-strong); -webkit-text-stroke: 2px var(--ink); }
.star.on { color: var(--butter); animation: star-pop .55s cubic-bezier(.34,1.56,.64,1) both; }
@keyframes star-pop { from { transform: scale(0) rotate(-120deg); } }
.results { width: 100%; margin: 0; display: flex; flex-direction: column; gap: 6px; }
.results div { display: flex; justify-content: space-between; padding: 8px 14px; border-radius: 14px; border: 2px solid var(--ink); background: var(--surface-elev); font-weight: 700; }
.results dd { margin: 0; font-weight: 900; font-variant-numeric: tabular-nums; }
.xp { color: var(--primary); }
.level-up { margin: 0; font-weight: 900; color: var(--primary); animation: drop .5s .4s both; }
.badges { width: 100%; padding: 10px; border-radius: 16px; background: var(--lilac-soft); border: 2px solid var(--ink); }
.badge-row { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 6px; }
.mini-badge { font-size: 12px; font-weight: 800; padding: 3px 10px; border-radius: 999px; background: var(--surface-elev); border: 1.5px solid var(--ink); }
.actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin: 6px 0 4px; }
</style>
