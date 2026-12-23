/**
 * useGameState — 把 assetManager store 的資料轉成遊戲狀態（唯讀衍生值）。
 * useAchievementSync — 只在 App.vue 呼叫一次：把達成的徽章寫入後端並跳出通知。
 */
import { computed, ref, watch } from "vue";
import { storeToRefs } from "pinia";
import { useToast } from "primevue/usetoast";
import { useAssetManagerStore } from "../stores";
import { catLines, computeGame } from "./engine";
import { fireConfetti } from "../utils/confetti";

const CAT_NAME_KEY = "mr-cat-name";
const catName = ref(typeof localStorage !== "undefined" ? localStorage.getItem(CAT_NAME_KEY) || "小招" : "小招");
watch(catName, (name) => localStorage.setItem(CAT_NAME_KEY, name.trim() || "小招"));

function thisMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function useGameState() {
  const store = useAssetManagerStore();
  const { accounts, records, holdings, selectedMonth, journals, unlockedAchievements } = storeToRefs(store);

  const state = computed(() => computeGame({
    accounts: accounts.value,
    records: records.value,
    holdings: holdings.value,
    journals: journals.value,
    currentMonth: thisMonth(),
    selectedMonth: selectedMonth.value,
    totalsAt: (month) => accounts.value.reduce((t, a) => {
      t[a.type] += store.toTwd(store.amountAtMonth(a.id, month), a.currency);
      return t;
    }, { asset: 0, liability: 0 }),
  }));

  const lines = computed(() => catLines(state.value, catName.value));
  /** 後端記錄的解鎖資訊（解鎖時間、是否已看過） */
  const unlockInfo = computed(() => new Map(unlockedAchievements.value.map((a) => [a.achievementId, a])));

  return { state, lines, catName, unlockInfo };
}

export function useAchievementSync() {
  const store = useAssetManagerStore();
  const toast = useToast();
  const { state } = useGameState();
  const { gameDataLoaded, isLoading } = storeToRefs(store);
  let syncing = false;

  watch(() => [gameDataLoaded.value, isLoading.value, state.value.achievements.filter((a) => a.unlocked).map((a) => a.id).join(",")] as const,
    async ([loaded, loading]) => {
      if (!loaded || loading || syncing) return;
      const reached = state.value.achievements.filter((a) => a.unlocked).map((a) => a.id);
      syncing = true;
      try {
        const added = await store.recordUnlockedAchievements(reached);
        if (!added.length) return;
        const meta = new Map(state.value.achievements.map((a) => [a.id, a]));
        const shown = added.slice(0, 3);
        for (const item of shown) {
          const badge = meta.get(item.achievementId);
          if (badge) toast.add({ severity: "success", summary: `${badge.icon} 解鎖徽章：${badge.title}`, detail: badge.description, life: 5000 });
        }
        if (added.length > shown.length) toast.add({ severity: "success", summary: `🎖️ 還有 ${added.length - shown.length} 枚新徽章`, detail: "到徽章牆看看吧！", life: 5000 });
        fireConfetti({ count: 120 });
      } finally {
        syncing = false;
      }
    }, { immediate: true });
}
