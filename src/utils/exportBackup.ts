/**
 * Excel 備份匯出（純前端產生 .xlsx，不經過任何第三方服務）
 *
 * 工作表：
 * 1. 說明          — 匯出時間、帳號、資料筆數、使用的匯率
 * 2. 帳戶          — 帳戶主檔
 * 3. 每月紀錄      — 原始月紀錄（長表，可用來還原）
 * 4. 每月餘額表    — 帳戶 × 月份 的對照表（空白＝當月未記錄，沿用前值）
 * 5. 每月總覽      — 每月資產／負債／淨資產（TWD，未記錄月份沿用前值）
 * 6. 投資持倉      — 目前持股
 * 7. 投資每日快照  — 每日市值與成本
 * 8. 月記          — 每月心情、事件、內容
 * 9. 徽章          — 已解鎖徽章與時間
 *
 * 套件以動態 import 載入，只有按下匯出時才下載。
 */
import type { Account, Holding, InvestmentSnapshotPoint, MonthlyRecord } from "../types";
import type { Journal, UnlockedAchievement } from "../services/gameApi";
import { JOURNAL_MOODS, JOURNAL_TAGS, type Achievement } from "../game/engine";

export interface BackupInput {
  userLabel: string;
  accounts: Account[];
  records: MonthlyRecord[];
  holdings: Holding[];
  snapshots: InvestmentSnapshotPoint[];
  journals: Journal[];
  unlocked: UnlockedAchievement[];
  achievements: Achievement[];
  fxRates: { USD: number; JPY: number };
  /** 某帳戶某月的原幣金額（沿用前值） */
  amountAtMonth: (accountId: string, month: string) => number;
  toTwd: (amount: number, currency: Account["currency"]) => number;
}

type Cell = { value?: string | number | null; fontWeight?: "bold"; backgroundColor?: string; format?: string; color?: string } | null;

const HEADER_BG = "#FFF4CC";
const MONEY = "#,##0.00";
const INT = "#,##0";

const header = (titles: string[]): Cell[] => titles.map((value) => ({ value, fontWeight: "bold", backgroundColor: HEADER_BG }));
const text = (value: string | null | undefined): Cell => (value === null || value === undefined || value === "" ? null : { value });
const num = (value: number | null | undefined, format = MONEY): Cell => (value === null || value === undefined || !Number.isFinite(value) ? null : { value, format });

function nowText() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/** 建立工作表資料（純函式，方便測試） */
export function buildBackupSheets(input: BackupInput) {
  const { accounts, records, holdings, snapshots, journals, unlocked, achievements, fxRates } = input;
  const accountMap = new Map(accounts.map((a) => [a.id, a]));
  const order = new Map(accounts.map((a, i) => [a.id, a.sort_order ?? i]));
  const months = [...new Set(records.map((r) => r.month))].sort();
  const typeLabel = (t: Account["type"]) => (t === "asset" ? "資產" : "負債");
  const exportedAt = nowText();

  // 1. 說明
  const info: Cell[][] = [
    header(["項目", "內容"]),
    [text("匯出時間"), text(exportedAt)],
    [text("帳號"), text(input.userLabel)],
    [text("帳戶數"), num(accounts.length, INT)],
    [text("每月紀錄筆數"), num(records.length, INT)],
    [text("紀錄月份範圍"), text(months.length ? `${months[0]} ～ ${months.at(-1)}` : "無")],
    [text("投資持倉數"), num(holdings.length, INT)],
    [text("投資快照天數"), num(snapshots.length, INT)],
    [text("月記篇數"), num(journals.length, INT)],
    [text("已解鎖徽章"), num(unlocked.length, INT)],
    [text("換算匯率（每月總覽用）"), text(`1 USD = ${fxRates.USD} TWD；1 JPY = ${fxRates.JPY} TWD（匯出當下匯率）`)],
    [text("注意"), text("本檔含個人財務資料，請妥善保存，勿上傳至公開位置。")],
  ];

  // 2. 帳戶
  const accountRows: Cell[][] = [
    header(["帳戶ID", "名稱", "別名", "分類", "類型", "幣別", "排序", "紀錄筆數", "最早月份", "最新月份"]),
    ...accounts.map((a, i) => {
      const own = records.filter((r) => r.accountId === a.id).map((r) => r.month).sort();
      return [text(a.id), text(a.name), text(a.alias), text(a.category), text(typeLabel(a.type)), text(a.currency),
        num(a.sort_order ?? i, INT), num(own.length, INT), text(own[0]), text(own.at(-1))];
    }),
  ];

  // 3. 每月紀錄（原始長表）
  const sortedRecords = [...records].sort((x, y) => x.month.localeCompare(y.month) || (order.get(x.accountId) ?? 0) - (order.get(y.accountId) ?? 0));
  const recordRows: Cell[][] = [
    header(["月份", "帳戶ID", "帳戶名稱", "分類", "類型", "幣別", "原幣金額"]),
    ...sortedRecords.map((r) => {
      const a = accountMap.get(r.accountId);
      return [text(r.month), text(r.accountId), text(a?.name ?? "（已刪除帳戶）"), text(a?.category), text(a ? typeLabel(a.type) : null), text(a?.currency), num(r.amount)];
    }),
  ];

  // 4. 每月餘額表（帳戶 × 月份）
  const recordKey = new Map(records.map((r) => [`${r.accountId}|${r.month}`, r.amount]));
  const pivotRows: Cell[][] = [
    header(["帳戶名稱", "分類", "類型", "幣別", ...months]),
    ...accounts.map((a) => [text(a.name), text(a.category), text(typeLabel(a.type)), text(a.currency),
      ...months.map((m) => num(recordKey.get(`${a.id}|${m}`)))]),
  ];

  // 5. 每月總覽（TWD）
  const summaryRows: Cell[][] = [
    header(["月份", "資產（TWD）", "負債（TWD）", "淨資產（TWD）", "較上月（TWD）", "當月更新帳戶數"]),
  ];
  let prevNet: number | null = null;
  for (const m of months) {
    let asset = 0; let liability = 0;
    for (const a of accounts) {
      const v = input.toTwd(input.amountAtMonth(a.id, m), a.currency);
      if (a.type === "asset") asset += v; else liability += v;
    }
    const net = asset - liability;
    summaryRows.push([text(m), num(asset), num(liability), num(net), num(prevNet === null ? null : net - prevNet),
      num(records.filter((r) => r.month === m && accountMap.has(r.accountId)).length, INT)]);
    prevNet = net;
  }

  // 6. 投資持倉
  const holdingRows: Cell[][] = [
    header(["代號", "名稱", "市場", "幣別", "股數", "平均成本", "投入成本", "現價", "市值", "未實現損益", "報酬率", "報價更新時間"]),
    ...holdings.map((h) => [text(h.symbol), text(h.name), text(h.market === "TW" ? "台股" : "美股"), text(h.currency),
      num(h.quantity, "#,##0.####"), num(h.avgCost), num(h.avgCost * h.quantity), num(h.currentPrice), num(h.marketValue), num(h.gainLoss),
      num(h.gainLossPct === null ? null : h.gainLossPct / 100, "0.00%"), text(h.updatedAt)]),
  ];

  // 7. 投資每日快照
  const snapshotRows: Cell[][] = [
    header(["日期", "台股市值（TWD）", "美股市值（USD）", "台股成本（TWD）", "美股成本（USD）", "當日美元匯率", "總市值（TWD）", "總成本（TWD）"]),
    ...[...snapshots].sort((x, y) => x.date.localeCompare(y.date)).map((s) => {
      const rate = s.usdTwd && s.usdTwd > 0 ? s.usdTwd : null;
      const r = rate ?? fxRates.USD;
      return [text(s.date), num(s.twValue), num(s.usValue), num(s.twCost), num(s.usCost), num(rate, "0.0000"),
        num(s.twValue + s.usValue * r), num(s.twCost + s.usCost * r)];
    }),
  ];

  // 8. 月記
  const moodLabel = (m: string) => JOURNAL_MOODS.find((x) => x.value === m)?.label ?? m;
  const tagLabel = (t: string) => JOURNAL_TAGS.find((x) => x.value === t)?.label ?? t;
  const journalRows: Cell[][] = [
    header(["月份", "心情", "事件標籤", "內容", "建立時間", "更新時間"]),
    ...[...journals].sort((x, y) => x.month.localeCompare(y.month)).map((j) => [text(j.month), text(moodLabel(j.mood)),
      text(j.tags.map(tagLabel).join("、")), text(j.note), text(j.createdAt), text(j.updatedAt)]),
  ];

  // 9. 徽章
  const meta = new Map(achievements.map((a) => [a.id, a]));
  const tierLabel = { bronze: "銅", silver: "銀", gold: "金" } as const;
  const badgeRows: Cell[][] = [
    header(["徽章ID", "名稱", "說明", "等級", "解鎖時間"]),
    ...[...unlocked].sort((x, y) => x.unlockedAt.localeCompare(y.unlockedAt)).map((u) => {
      const b = meta.get(u.achievementId);
      return [text(u.achievementId), text(b?.title), text(b?.description), text(b ? tierLabel[b.tier] : null), text(u.unlockedAt)];
    }),
  ];

  const widths = (...w: number[]) => w.map((width) => ({ width }));
  return [
    { sheet: "說明", data: info, columns: widths(22, 70) },
    { sheet: "帳戶", data: accountRows, columns: widths(24, 18, 12, 14, 8, 8, 8, 10, 10, 10), stickyRowsCount: 1 },
    { sheet: "每月紀錄", data: recordRows, columns: widths(10, 24, 18, 14, 8, 8, 16), stickyRowsCount: 1 },
    { sheet: "每月餘額表", data: pivotRows, columns: widths(18, 14, 8, 8, ...months.map(() => 14)), stickyRowsCount: 1, stickyColumnsCount: 1 },
    { sheet: "每月總覽", data: summaryRows, columns: widths(10, 18, 18, 18, 18, 14), stickyRowsCount: 1 },
    { sheet: "投資持倉", data: holdingRows, columns: widths(10, 18, 8, 8, 12, 12, 16, 12, 16, 16, 10, 20), stickyRowsCount: 1 },
    { sheet: "投資每日快照", data: snapshotRows, columns: widths(12, 18, 18, 18, 18, 14, 18, 18), stickyRowsCount: 1 },
    { sheet: "月記", data: journalRows, columns: widths(10, 10, 24, 60, 20, 20), stickyRowsCount: 1 },
    { sheet: "徽章", data: badgeRows, columns: widths(18, 16, 30, 8, 20), stickyRowsCount: 1 },
  ];
}

export function backupFileName(date = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `資產備份_${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}.xlsx`;
}

/** 產生並下載 .xlsx */
export async function downloadBackupExcel(input: BackupInput) {
  const { default: writeExcelFile } = await import("write-excel-file/browser");
  const sheets = buildBackupSheets(input);
  await writeExcelFile(sheets as any).toFile(backupFileName());
}
