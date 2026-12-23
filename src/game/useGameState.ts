/**
 * useGameState — 把 assetManager store 的資料轉成遊戲狀態（唯讀衍生值，不另存狀態）
 * 只有貓咪名字存在 localStorage。
 */
import { computed, ref, watch } from "vue";
import { storeToRefs } from "pinia";
import { useAssetManagerStore } from "../stores";
import { catLines, computeGame } from "./engine";

const CAT_NAME_KEY = "mr-cat-name";
const catName = ref(typeof localStorage !== "undefined" ? localStorage.getItem(CAT_NAME_KEY) || "小招" : "小招");
watch(catName, (name) => localStorage.setItem(CAT_NAME_KEY, name.trim() || "小招"));

function thisMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function useGameState() {
  const store = useAssetManagerStore();
  const { accounts, records, holdings, selectedMonth } = storeToRefs(store);

  const state = computed(() => computeGame({
    accounts: accounts.value,
    records: records.value,
    holdings: holdings.value,
    currentMonth: thisMonth(),
    selectedMonth: selectedMonth.value,
    netAt: (month) => accounts.value.reduce((sum, a) => {
      const v = store.toTwd(store.amountAtMonth(a.id, month), a.currency);
      return sum + (a.type === "asset" ? v : -v);
    }, 0),
    liabilityAt: (month) => accounts.value.reduce((sum, a) => a.type === "liability" ? sum + store.toTwd(store.amountAtMonth(a.id, month), a.currency) : sum, 0),
  }));

  const lines = computed(() => catLines(state.value, catName.value));

  return { state, lines, catName };
}
