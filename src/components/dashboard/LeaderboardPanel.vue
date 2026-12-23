<script setup lang="ts">
import { computed } from "vue";
import { storeToRefs } from "pinia";
import MascotCat from "../game/MascotCat.vue";
import Button from "primevue/button";
import { useAssetManagerStore } from "../../stores";
import { isMockMode } from "../../firebase";
import { amountColor } from "../../utils/valueColors";
import { formatDecimal } from "../../utils/formatters";

const store = useAssetManagerStore();
const { leaderboard, leaderboardLoading, leaderboardError, leaderboardOffset, myRank } = storeToRefs(store);
const medal = (rank: number) => (["🥇", "🥈", "🥉"][rank - 1] ?? null);
// 頒獎台：只在第一頁顯示前三名，排列順序 2-1-3
const podium = computed(() => {
  if (!leaderboard.value || leaderboardOffset.value !== 0) return [];
  const top = leaderboard.value.entries.filter((e) => e.rank <= 3).sort((a, b) => a.rank - b.rank);
  return [top[1], top[0], top[2]].filter(Boolean);
});
</script>

<template>
  <section class="workspace-panel leaderboard-panel" aria-labelledby="leaderboard-title" :aria-busy="leaderboardLoading">
    <div class="leaderboard-heading">
      <div>
        <h2 id="leaderboard-title" class="section-heading">🏁 淨資產賽道</h2>
      </div>
      <Button label="刷新" icon="pi pi-refresh" size="small" severity="secondary" :disabled="leaderboardLoading" @click="store.fetchLeaderboard()" />
    </div>
    <p v-if="isMockMode" class="demo-note">僅本地示範資料：只有一筆虛構的自己，不連線同步暱稱或取得排行榜。</p>
    <div class="leaderboard-summary">
      <span>總人數 <strong :class="amountColor(leaderboard?.totalUsers)">{{ leaderboard?.totalUsers ?? '—' }}</strong></span>
      <span>我的名次 <strong :class="amountColor(myRank)">{{ myRank === null ? '尚無名次' : `第 ${myRank} 名` }}</strong></span>
    </div>
    <div v-if="podium.length && !leaderboardLoading && !leaderboardError" class="podium" aria-label="前三名頒獎台">
      <div v-for="entry in podium" :key="entry.publicId" class="podium-spot" :class="[`rank-${entry.rank}`, { me: entry.isCurrentUser }]">
        <MascotCat :mood="entry.rank === 1 ? 'happy' : 'normal'" :stage="entry.rank === 1 ? 4 : 3" :size="entry.rank === 1 ? 84 : 66" />
        <strong class="podium-name">{{ entry.displayName }}<span v-if="entry.isCurrentUser"> (我)</span></strong>
        <span class="podium-amount">{{ formatDecimal(entry.netWorthTwd) }}</span>
        <div class="podium-block"><span>{{ medal(entry.rank) }}</span>{{ entry.rank }}</div>
      </div>
    </div>
    <p v-if="leaderboardLoading" class="leaderboard-state" role="status">排行榜載入中…</p>
    <p v-if="leaderboardError" class="leaderboard-error" role="alert">{{ leaderboardError }} 請按刷新重試。</p>
    <template v-if="leaderboard && !leaderboardLoading && !leaderboardError">
      <p v-if="!leaderboard.entries.length" class="leaderboard-state">目前此頁沒有排行榜資料。</p>
      <div v-else class="leaderboard-table-wrap">
        <table class="leaderboard-table">
          <thead><tr><th scope="col">名次</th><th scope="col">暱稱</th><th scope="col" class="amount">淨資產（TWD）</th><th scope="col">更新時間</th></tr></thead>
          <tbody>
            <tr v-for="entry in leaderboard.entries" :key="entry.publicId" :class="{ 'current-user': entry.isCurrentUser }">
              <td data-label="名次"><span class="rank-pill" :class="{ top: entry.rank <= 3 }">{{ medal(entry.rank) ?? entry.rank }}</span></td>
              <td data-label="暱稱" class="nickname">{{ entry.displayName }} <span v-if="entry.isCurrentUser" class="self-badge">🐾 我</span></td>
              <td data-label="淨資產（TWD）" class="amount" :class="amountColor(entry.netWorthTwd)">{{ formatDecimal(entry.netWorthTwd) }}</td>
              <td data-label="更新時間" class="updated-at">{{ entry.updatedAt ?? '尚無更新紀錄' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="leaderboard-note fx-details">
        <span v-if="!isMockMode && leaderboard.fx.isStale" class="stale-note">匯率已過期或尚無可用匯率</span>
        <span v-if="leaderboard.fx.USD > 0">1 USD = {{ formatDecimal(leaderboard.fx.USD) }} TWD</span>
        <span v-else>USD {{ isMockMode ? '本地示範未提供匯率' : '暫無可用匯率（本次無非零外幣餘額）' }}</span>
        <span v-if="leaderboard.fx.JPY > 0">1 JPY = {{ formatDecimal(leaderboard.fx.JPY) }} TWD</span>
        <span v-else>JPY {{ isMockMode ? '本地示範未提供匯率' : '暫無可用匯率（本次無非零外幣餘額）' }}</span>
        <span>匯率更新：{{ leaderboard.fx.updatedAt ?? '尚無更新時間' }}</span>
        <span>排行榜產生：{{ leaderboard.generatedAt }}</span>
      </div>
    </template>
    <p v-if="!leaderboard && !leaderboardLoading && !leaderboardError" class="leaderboard-state">登入後載入排行榜。</p>
    <div class="leaderboard-pagination">
      <Button label="上一頁" icon="pi pi-angle-left" size="small" severity="secondary" :disabled="leaderboardLoading || leaderboardOffset === 0" @click="store.fetchLeaderboard(Math.max(0, leaderboardOffset - store.leaderboardLimit))" />
      <span>第 {{ Math.floor(leaderboardOffset / store.leaderboardLimit) + 1 }} 頁</span>
      <Button label="下一頁" icon="pi pi-angle-right" icon-pos="right" size="small" severity="secondary" :disabled="leaderboardLoading || !leaderboard || leaderboardOffset + store.leaderboardLimit >= leaderboard.totalUsers" @click="store.fetchLeaderboard(leaderboardOffset + store.leaderboardLimit)" />
    </div>
  </section>
</template>

<style scoped>
.podium { display: flex; justify-content: center; align-items: flex-end; gap: 12px; padding: 20px 8px 0; margin: 6px 0 18px; background: radial-gradient(ellipse at 50% 100%, var(--butter-soft), transparent 70%); border-bottom: var(--outline); }
.podium-spot { display: flex; flex-direction: column; align-items: center; gap: 4px; width: min(160px, 30%); min-width: 0; }
.podium-name { font-size: 14px; font-weight: 900; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.podium-amount { font-size: 12px; font-weight: 700; color: var(--text-sub); font-variant-numeric: tabular-nums; }
.podium-block { width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; padding-top: 8px; font-size: 22px; font-weight: 900; border: var(--outline); border-bottom: 0; border-radius: 16px 16px 0 0; }
.podium-block span { font-size: 26px; }
.rank-1 .podium-block { height: 110px; background: var(--butter); }
.rank-2 .podium-block { height: 80px; background: var(--sky-soft); }
.rank-3 .podium-block { height: 60px; background: var(--peach-soft); }
.podium-spot.me .podium-name { color: var(--primary); }
.rank-pill { display: inline-grid; place-items: center; min-width: 32px; height: 32px; padding: 0 6px; border-radius: 999px; background: var(--app-bg); border: 2px solid var(--line-strong); font-weight: 900; font-size: 14px; }
.rank-pill.top { font-size: 20px; background: var(--butter-soft); border-color: var(--ink); }
.leaderboard-panel { padding: 18px; color: var(--text-main); min-width: 0; }
.leaderboard-heading, .leaderboard-summary, .leaderboard-pagination { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.leaderboard-summary { justify-content: flex-start; gap: 24px; margin: 14px 0; font-size: 14px; }
.leaderboard-summary strong { margin-left: 6px; font-variant-numeric: tabular-nums; }
.leaderboard-note { margin: 8px 0; font-size: 12px; line-height: 1.7; color: var(--text-sub); }
.demo-note, .stale-note { color: var(--primary); font-size: 13px; font-weight: 600; }
.leaderboard-state { padding: 18px 0; color: var(--text-sub); }
.leaderboard-error { color: var(--negative); overflow-wrap: anywhere; }
.leaderboard-table-wrap { overflow-x: auto; }
.leaderboard-table { width: 100%; table-layout: auto; border-collapse: collapse; font-size: 15px; }
th, td { padding: 12px 10px; border-bottom: 2px dotted var(--line-soft); text-align: left; }
th { color: var(--text-sub); font-size: 12px; font-weight: 800; }
.amount { text-align: left; font-variant-numeric: tabular-nums; white-space: nowrap; }
.leaderboard-table th:not(:last-child), .leaderboard-table td:not(:last-child) { width: 1%; white-space: nowrap; padding-right: 28px; }
.leaderboard-table th:last-child, .leaderboard-table td:last-child { width: auto; }
.nickname { overflow-wrap: anywhere; }
.updated-at { color: var(--text-sub); font-size: 12px; overflow-wrap: anywhere; }
.current-user { background: var(--peach-soft); }
.current-user td:first-child { border-left: 3px solid var(--primary); }
.self-badge { display: inline-block; color: var(--ink); background: var(--butter); border: 1.5px solid var(--ink); border-radius: 999px; padding: 0 8px; font-size: 11px; font-weight: 800; margin-left: 6px; white-space: nowrap; }
.fx-details { display: flex; flex-wrap: wrap; gap: 4px 16px; overflow-wrap: anywhere; }
.leaderboard-pagination { justify-content: flex-end; margin-top: 16px; font-size: 12px; color: var(--text-sub); }
@media (max-width: 600px) {
  .leaderboard-panel { padding: 14px; }
  .leaderboard-table thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .leaderboard-table, tbody, tr, td { display: block; }
  tr { padding: 8px 0; border-bottom: 1px solid var(--line-soft); }
  td { display: flex; justify-content: space-between; gap: 12px; padding: 6px 10px; border: 0; text-align: right; }
  td::before { content: attr(data-label); color: var(--text-sub); font-size: 12px; flex-shrink: 0; }
  .nickname { flex-wrap: wrap; }
  .leaderboard-table th:not(:last-child), .leaderboard-table td:not(:last-child) { width: auto; white-space: normal; padding-right: 10px; }
  .amount { white-space: normal; overflow-wrap: anywhere; }
  .current-user { border-left: 3px solid var(--primary); }
  .current-user td:first-child { border-left: 0; }
  .leaderboard-pagination { justify-content: space-between; gap: 6px; }
}
</style>
