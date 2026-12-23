/**
 * useBackupExport — 收集 store 資料並下載 Excel 備份。
 * 投資快照另外向後端取「全部期間」，避免只匯出畫面目前選的區間。
 */
import { ref } from "vue";
import { useToast } from "primevue/usetoast";
import { useAssetManagerStore } from "../stores";
import { useAuth } from "./useAuth";
import { useGameState } from "../game/useGameState";
import { isMockMode } from "../firebase";
import { getSnapshots } from "../services/holdingsApi";
import { downloadBackupExcel } from "../utils/exportBackup";

export function useBackupExport() {
  const store = useAssetManagerStore();
  const toast = useToast();
  const { user } = useAuth();
  const { state } = useGameState();
  const exporting = ref(false);

  async function exportBackup() {
    if (exporting.value) return;
    if (store.isLoading) {
      toast.add({ severity: "warn", summary: "資料還在載入，請稍候再匯出", life: 2500 });
      return;
    }
    exporting.value = true;
    try {
      if (isMockMode && !store.investmentSnapshots.length) await store.fetchInvestmentSnapshots();
      let snapshots = store.investmentSnapshots;
      if (!isMockMode) {
        try {
          snapshots = await getSnapshots();
        } catch (error) {
          console.error("取得投資快照失敗，改用畫面上的資料：", error);
        }
      }
      await downloadBackupExcel({
        userLabel: isMockMode ? "本地示範" : user.value?.email ?? user.value?.displayName ?? "未知",
        accounts: store.accounts,
        records: store.records,
        holdings: store.holdings,
        snapshots,
        journals: store.journals,
        unlocked: store.unlockedAchievements,
        achievements: state.value.achievements,
        fxRates: { ...store.fxRates },
        amountAtMonth: store.amountAtMonth,
        toTwd: store.toTwd,
      });
      toast.add({ severity: "success", summary: "📥 已下載 Excel 備份", detail: `${store.accounts.length} 個帳戶、${store.records.length} 筆月紀錄`, life: 3000 });
    } catch (error: any) {
      toast.add({ severity: "error", summary: "匯出失敗", detail: error?.message ?? "請稍後再試", life: 4000 });
    } finally {
      exporting.value = false;
    }
  }

  return { exporting, exportBackup };
}
