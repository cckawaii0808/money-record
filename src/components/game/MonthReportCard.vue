<script setup lang="ts">
/** MonthReportCard — 月度結算卡：三顆星評分 + 月記預覽（取代原本的本月任務） */
import { computed, ref } from "vue";
import { useGameState } from "../../game/useGameState";
import { ACTIVE_WINDOW, COVERAGE_TARGET, DEBT_HEALTHY, JOURNAL_MOODS, JOURNAL_TAGS, NET_TOLERANCE } from "../../game/engine";
import JournalDialog from "./JournalDialog.vue";

const props = defineProps<{ month: string; loading?: boolean }>();
const { state } = useGameState();
const journalOpen = ref(false);
const stat = computed(() => state.value.selected);
const journal = computed(() => state.value.journal);
const pct = (v: number | null | undefined) => v === null || v === undefined ? "—" : `${(v * 100).toFixed(1)}%`;

const criteria = computed(() => {
  const s = stat.value;
  if (!s) return [];
  return [
    { key: "coverage", icon: "🥫", title: "記帳覆蓋", ok: s.stars.coverage,
      value: `${s.updated} / ${s.active} 個活躍帳戶`, rule: `近 ${ACTIVE_WINDOW} 個月有更新的帳戶，更新 ${COVERAGE_TARGET * 100}% 以上` },
    { key: "net", icon: "💰", title: "淨資產表現", ok: s.stars.net,
      value: s.growthPct === null ? "首月紀錄" : `${s.growthPct >= 0 ? "+" : ""}${pct(s.growthPct)}`, rule: `成長，或跌幅在 ${Math.abs(NET_TOLERANCE * 100)}% 內（刷卡波動不扣星）` },
    { key: "debt", icon: "🧶", title: "負債比健康", ok: s.stars.debt,
      value: `負債比 ${pct(s.debtRatio)}`, rule: `低於 ${DEBT_HEALTHY * 100}%，或比上個紀錄月下降` },
  ];
});
const moodMeta = computed(() => JOURNAL_MOODS.find((m) => m.value === journal.value?.mood));
const tagMeta = computed(() => (journal.value?.tags ?? []).map((t) => JOURNAL_TAGS.find((x) => x.value === t)).filter(Boolean));
const rank = computed(() => ["再接再厲", "還不錯", "很棒", "完美通關"][stat.value?.starCount ?? 0]);
</script>

<template>
  <section class="game-card report" aria-labelledby="report-title">
    <div class="report-head">
      <h2 id="report-title" class="section-heading">🏁 {{ props.month }} 結算</h2>
      <span v-if="stat" class="xp-chip">+{{ stat.xp }} XP</span>
    </div>

    <p v-if="loading" class="muted-label empty">載入中…</p>
    <div v-else-if="!stat" class="empty">
      <p>這個月還沒有記帳紀錄喔 🐾</p>
      <RouterLink to="/records" class="go-link">去罐罐倉庫記一筆 →</RouterLink>
    </div>
    <template v-else>
      <div class="stars" :aria-label="`${stat.starCount} 顆星`">
        <span v-for="i in 3" :key="i" class="star" :class="{ on: i <= stat.starCount }" :style="{ animationDelay: `${i * 0.12}s` }">★</span>
        <strong class="rank">{{ rank }}</strong>
      </div>
      <ul class="criteria">
        <li v-for="c in criteria" :key="c.key" :class="{ ok: c.ok }" :title="c.rule">
          <span class="c-icon" aria-hidden="true">{{ c.icon }}</span>
          <div class="c-body"><strong>{{ c.title }}</strong><small>{{ c.rule }}</small></div>
          <span class="c-value">{{ c.value }}</span>
          <i :class="c.ok ? 'pi pi-star-fill' : 'pi pi-star'" class="c-star" :aria-label="c.ok ? '得星' : '未得星'" />
        </li>
      </ul>
    </template>

    <div class="journal-box" :class="{ filled: journal }">
      <template v-if="journal">
        <div class="journal-meta">
          <span class="j-mood">{{ moodMeta?.emoji }} {{ moodMeta?.label }}</span>
          <span v-for="t in tagMeta" :key="t!.value" class="j-tag">{{ t!.emoji }} {{ t!.label }}</span>
        </div>
        <p v-if="journal.note" class="j-note">「{{ journal.note }}」</p>
        <button type="button" class="j-edit" @click="journalOpen = true">編輯月記</button>
      </template>
      <button v-else type="button" class="j-write" @click="journalOpen = true">📔 寫下這個月的月記 <small>+20 XP</small></button>
    </div>
    <JournalDialog v-model:visible="journalOpen" :month="props.month" />
  </section>
</template>

<style scoped>
.report { display: flex; flex-direction: column; gap: 12px; }
.report-head { display: flex; justify-content: space-between; align-items: center; }
.xp-chip { font-weight: 900; font-size: 13px; padding: 2px 10px; border-radius: 999px; background: var(--butter); border: 2px solid var(--ink); color: #4a3b35; }
.empty { text-align: center; padding: 18px 0; font-weight: 700; }
.go-link { color: var(--primary); font-weight: 800; }
.stars { display: flex; align-items: center; gap: 4px; }
.star { font-size: 38px; line-height: 1; color: var(--line-strong); -webkit-text-stroke: 2px var(--ink); }
.star.on { color: var(--butter); animation: star-pop .5s cubic-bezier(.34,1.56,.64,1) both; }
@keyframes star-pop { from { transform: scale(0) rotate(-90deg); } }
.rank { margin-left: 10px; font-size: 18px; font-weight: 900; }
.criteria { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.criteria li { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-radius: 14px; border: 2px dashed var(--line-strong); background: var(--surface-elev); }
.criteria li.ok { border: 2px solid var(--ink); background: var(--mint-soft); }
.c-icon { font-size: 22px; }
.c-body { flex: 1; min-width: 0; }
.c-body strong { display: block; font-size: 14px; font-weight: 800; }
.c-body small { display: block; font-size: 11px; color: var(--text-sub); line-height: 1.4; }
.c-value { font-size: 13px; font-weight: 800; white-space: nowrap; font-variant-numeric: tabular-nums; }
.c-star { color: var(--line-strong); }
.ok .c-star { color: var(--warn); }
.journal-box { border-radius: 16px; border: 2px dashed var(--line-strong); padding: 10px 12px; background: var(--lilac-soft); }
.journal-box.filled { border: 2px solid var(--ink); }
.journal-meta { display: flex; flex-wrap: wrap; gap: 6px; }
.j-mood, .j-tag { font-size: 12px; font-weight: 800; padding: 2px 8px; border-radius: 999px; background: var(--surface-elev); border: 1.5px solid var(--ink); }
.j-note { margin: 8px 0 4px; font-weight: 700; line-height: 1.6; overflow-wrap: anywhere; }
.j-edit, .j-write { border: 0; background: none; color: var(--primary); font: inherit; font-weight: 800; cursor: pointer; padding: 0; }
.j-write { width: 100%; text-align: center; padding: 6px 0; font-size: 15px; }
.j-write small { color: var(--text-sub); font-weight: 700; }
</style>
