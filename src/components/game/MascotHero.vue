<script setup lang="ts">
/**
 * MascotHero — 小窩主視覺：貓咪 + 對話泡泡 + 等級經驗 + 小統計
 * 點擊貓咪會換一句台詞並跳一下。
 */
import { computed, ref, watch } from "vue";
import MascotCat from "./MascotCat.vue";
import XpBar from "./XpBar.vue";
import { useGameState } from "../../game/useGameState";

const { state, lines, catName } = useGameState();
const lineIndex = ref(0);
const jumping = ref(false);
const editingName = ref(false);
const nameDraft = ref(catName.value);

const line = computed(() => lines.value[lineIndex.value % Math.max(1, lines.value.length)] ?? "喵～");
watch(lines, () => { lineIndex.value = 0; });

function poke() {
  lineIndex.value++;
  jumping.value = false;
  requestAnimationFrame(() => { jumping.value = true; });
}
function saveName() {
  catName.value = nameDraft.value.trim().slice(0, 8) || "小招";
  nameDraft.value = catName.value;
  editingName.value = false;
}
const moodLabel = computed(() => ({ happy: "超開心", normal: "悠閒", sad: "有點失落", sleepy: "睡著了" }[state.value.mood]));
</script>

<template>
  <section class="game-card hero" aria-label="招財貓狀態">
    <div class="hero-cat">
      <button type="button" class="cat-button" :class="{ jump: jumping }" :aria-label="`戳戳${catName}`" @click="poke" @animationend="jumping = false">
        <MascotCat :mood="state.mood" :stage="state.level.stage" :size="132" />
      </button>
      <div class="bubble" aria-live="polite">{{ line }}</div>
    </div>

    <div class="hero-info">
      <div class="name-row">
        <span class="level-badge">Lv.{{ state.level.level }}</span>
        <form v-if="editingName" class="name-form" @submit.prevent="saveName">
          <input v-model="nameDraft" maxlength="8" aria-label="貓咪名字" autofocus @blur="saveName" />
        </form>
        <button v-else type="button" class="cat-name" title="點擊改名" @click="editingName = true">{{ catName }} <i class="pi pi-pencil" aria-hidden="true" /></button>
        <span class="stage-tag">{{ state.level.stageName }}</span>
      </div>
      <XpBar :progress="state.level.progress" :label="`${state.xp - state.level.levelStartXp} / ${state.level.nextLevelXp - state.level.levelStartXp} XP`" />
      <dl class="hero-stats">
        <div><dt>心情</dt><dd>{{ moodLabel }}</dd></div>
        <div><dt>🔥 連續記帳</dt><dd>{{ state.streak }} 個月</dd></div>
        <div><dt>📅 記帳月數</dt><dd>{{ state.recordedMonthCount }}</dd></div>
        <div><dt>⭐ 本月結算</dt><dd>{{ state.selected ? '★'.repeat(state.selected.starCount) + '☆'.repeat(3 - state.selected.starCount) : '未記帳' }}</dd></div>
      </dl>
    </div>
  </section>
</template>

<style scoped>
.hero { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 20px; align-items: center; padding: 20px 24px; background: linear-gradient(135deg, var(--peach-soft), var(--butter-soft) 55%, var(--mint-soft)); overflow: hidden; position: relative; }
.hero-cat { display: flex; align-items: center; gap: 14px; min-width: 0; }
.cat-button { flex-shrink: 0; border: 0; background: none; padding: 0; cursor: pointer; border-radius: 50%; }
.cat-button.jump { animation: poke .45s cubic-bezier(.34,1.56,.64,1); }
@keyframes poke { 0% { transform: scale(1); } 40% { transform: scale(1.12, .9) translateY(-8px); } 100% { transform: scale(1); } }
.bubble { position: relative; background: var(--surface-elev); border: var(--outline); border-radius: 20px; padding: 12px 16px; font-size: 15px; font-weight: 700; line-height: 1.55; box-shadow: var(--shadow-hard-sm); min-width: 0; overflow-wrap: anywhere; animation: bubble-in .35s cubic-bezier(.34,1.56,.64,1); }
.bubble::before { content: ""; position: absolute; left: -11px; top: 50%; width: 18px; height: 18px; background: var(--surface-elev); border-left: var(--outline); border-bottom: var(--outline); transform: translateY(-50%) rotate(45deg); }
@keyframes bubble-in { from { transform: scale(.85); } }
.hero-info { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.name-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.level-badge { padding: 4px 12px; border-radius: 999px; background: var(--primary); color: #fff; border: var(--outline); font-weight: 900; font-size: 15px; box-shadow: 0 2px 0 var(--ink); }
.cat-name { border: 0; background: none; color: var(--text-main); font: inherit; font-size: 22px; font-weight: 900; cursor: pointer; padding: 0; }
.cat-name i { font-size: 12px; color: var(--text-sub); }
.name-form input { width: 140px; font: inherit; font-size: 20px; font-weight: 800; padding: 2px 10px; border: var(--outline); border-radius: 12px; background: var(--surface-elev); color: var(--text-main); }
.stage-tag { font-size: 12px; font-weight: 800; padding: 3px 10px; border-radius: 999px; background: var(--lilac-soft); border: 1.5px solid var(--ink); }
.hero-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin: 0; }
.hero-stats div { background: color-mix(in srgb, var(--surface-elev) 75%, transparent); border: 2px solid var(--ink); border-radius: 14px; padding: 8px 10px; min-width: 0; }
.hero-stats dt { font-size: 11px; color: var(--text-sub); font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hero-stats dd { margin: 2px 0 0; font-size: 16px; font-weight: 900; font-variant-numeric: tabular-nums; }
@media (max-width: 900px) {
  .hero { grid-template-columns: minmax(0, 1fr); padding: 16px; }
  .hero-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 480px) {
  .hero-cat { flex-direction: column; text-align: center; }
  .bubble::before { left: 50%; top: -11px; transform: translateX(-50%) rotate(135deg); }
}
</style>
