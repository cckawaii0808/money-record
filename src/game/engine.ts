/**
 * 招財喵遊戲引擎（純函式）
 *
 * 設計前提：
 * - 使用者通常「一個月來記一次」，且不是每個帳戶每月都會更新 → 以「活躍帳戶」與「當月有記帳」計分。
 * - 信用卡等負債每月必然波動 → 一律看「負債比」（負債 ÷ 資產），不看負債絕對金額。
 * - 淨資產小幅下跌（2% 內）視為正常波動。
 *
 * 徽章 ID 需與後端 money-record-api/src/utils/gameConstants.ts 白名單一致。
 */
import type { Account, Holding, MonthlyRecord } from "../types";
import type { Journal } from "../services/gameApi";

export type CatMood = "happy" | "normal" | "sad" | "sleepy";
export type CatStage = 1 | 2 | 3 | 4;
export type BadgeCategory = "habit" | "wealth" | "growth" | "debt" | "invest" | "journal" | "fun";

export interface GameInput {
  accounts: Account[];
  records: MonthlyRecord[];
  holdings: Holding[];
  journals: Journal[];
  currentMonth: string;
  selectedMonth: string;
  /** 某月資產 / 負債總額（TWD，沿用最近紀錄） */
  totalsAt: (month: string) => { asset: number; liability: number };
}

export interface LevelInfo {
  xp: number; level: number; levelStartXp: number; nextLevelXp: number; progress: number;
  stage: CatStage; stageName: string;
}

export interface MonthStat {
  month: string;
  updated: number;
  active: number;
  coverage: number;
  net: number;
  asset: number;
  liability: number;
  debtRatio: number | null;
  growthPct: number | null;
  isNewHigh: boolean;
  stars: { coverage: boolean; net: boolean; debt: boolean };
  starCount: number;
  xp: number;
}

export interface Achievement {
  id: string; icon: string; title: string; description: string; category: BadgeCategory;
  tier: "bronze" | "silver" | "gold"; unlocked: boolean; progress?: string;
}

// ---- 規則參數 ----
export const ACTIVE_WINDOW = 3;          // 近 N 個月有更新過才算活躍帳戶
export const COVERAGE_TARGET = 0.6;      // 活躍帳戶更新 60% 得星
export const NET_TOLERANCE = -0.02;      // 淨資產跌幅 2% 內仍得星
export const DEBT_HEALTHY = 0.4;         // 負債比 40% 以下得星
export const XP_MONTH_BASE = 30;
export const XP_PER_ACCOUNT = 5;
export const XP_ACCOUNT_CAP = 12;
export const XP_PER_STAR = 20;
export const XP_JOURNAL = 20;
/** 有正當理由的支出標籤：淨資產下跌時不讓貓難過 */
const EXPLAINED_TAGS = new Set(["travel", "big-purchase", "medical", "family", "moving", "market-drop"]);

export const STAGE_NAMES: Record<CatStage, string> = { 1: "小奶貓", 2: "見習招財貓", 3: "招財貓", 4: "招財貓大王" };
export const CATEGORY_LABELS: Record<BadgeCategory, string> = {
  habit: "🐾 記帳習慣", wealth: "💰 資產里程碑", growth: "📈 成長", debt: "🧶 負債管理",
  invest: "🌿 投資", journal: "📔 月記", fun: "🎲 其他",
};

export function xpForLevel(level: number) { return 50 * (level - 1) ** 2; }

export function levelFromXp(xp: number): LevelInfo {
  const level = Math.floor(Math.sqrt(Math.max(0, xp) / 50)) + 1;
  const levelStartXp = xpForLevel(level);
  const nextLevelXp = xpForLevel(level + 1);
  const stage: CatStage = level >= 20 ? 4 : level >= 10 ? 3 : level >= 5 ? 2 : 1;
  return { xp, level, levelStartXp, nextLevelXp, progress: (xp - levelStartXp) / (nextLevelXp - levelStartXp), stage, stageName: STAGE_NAMES[stage] };
}

export function addMonths(month: string, diff: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + diff, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** 連續月份長度（以 set 中的月份計） */
function runEndingAt(set: Set<string>, month: string) {
  let n = 0; let cursor = month;
  while (set.has(cursor)) { n++; cursor = addMonths(cursor, -1); }
  return n;
}
function longestRun(set: Set<string>) {
  let best = 0;
  for (const m of set) if (!set.has(addMonths(m, -1))) {
    let n = 0; let cursor = m;
    while (set.has(cursor)) { n++; cursor = addMonths(cursor, 1); }
    best = Math.max(best, n);
  }
  return best;
}
/** 依序陣列中，條件連續成立的最長次數 */
function longestTrue(values: boolean[]) {
  let best = 0; let cur = 0;
  for (const v of values) { cur = v ? cur + 1 : 0; best = Math.max(best, cur); }
  return best;
}

export function computeGame(input: GameInput) {
  const { accounts, records, holdings, journals, currentMonth, selectedMonth, totalsAt } = input;
  const ids = new Set(accounts.map((a) => a.id));
  const valid = records.filter((r) => ids.has(r.accountId));
  const byMonth = new Map<string, Set<string>>();
  for (const r of valid) {
    if (!byMonth.has(r.month)) byMonth.set(r.month, new Set());
    byMonth.get(r.month)!.add(r.accountId);
  }
  const months = [...byMonth.keys()].sort();
  const monthSet = new Set(months);
  const journalMap = new Map(journals.map((j) => [j.month, j]));

  // ---- 每月結算 ----
  const stats: MonthStat[] = [];
  let peak = -Infinity;
  for (const month of months) {
    const updatedSet = byMonth.get(month)!;
    // 活躍帳戶：本月或前 ACTIVE_WINDOW 個月內有更新
    const activeSet = new Set<string>(updatedSet);
    for (let i = 1; i <= ACTIVE_WINDOW; i++) byMonth.get(addMonths(month, -i))?.forEach((id) => activeSet.add(id));
    const t = totalsAt(month);
    const net = t.asset - t.liability;
    const prev = stats.at(-1);
    const growthPct = prev && prev.net !== 0 ? (net - prev.net) / Math.abs(prev.net) : null;
    const debtRatio = t.asset > 0 ? t.liability / t.asset : null;
    const coverage = activeSet.size ? updatedSet.size / activeSet.size : 0;
    const starsObj = {
      coverage: coverage >= COVERAGE_TARGET,
      net: prev ? (growthPct === null ? net >= prev.net : growthPct >= NET_TOLERANCE) : net > 0,
      debt: debtRatio === null ? t.liability === 0 : debtRatio < DEBT_HEALTHY || (prev?.debtRatio != null && debtRatio < prev.debtRatio),
    };
    const starCount = Number(starsObj.coverage) + Number(starsObj.net) + Number(starsObj.debt);
    const isNewHigh = stats.length > 0 && net > 0 && net > peak;
    peak = Math.max(peak, net);
    const xp = XP_MONTH_BASE + XP_PER_ACCOUNT * Math.min(updatedSet.size, XP_ACCOUNT_CAP) + XP_PER_STAR * starCount;
    stats.push({ month, updated: updatedSet.size, active: activeSet.size, coverage, net, asset: t.asset, liability: t.liability, debtRatio, growthPct, isNewHigh, stars: starsObj, starCount, xp });
  }
  const statMap = new Map(stats.map((s) => [s.month, s]));

  // ---- 經驗值與等級 ----
  const journalXp = journals.length * XP_JOURNAL;
  const recordXp = stats.reduce((sum, s) => sum + s.xp, 0);
  const xp = recordXp + journalXp;
  const level = levelFromXp(xp);

  // ---- 連續記帳 ----
  const anchor = monthSet.has(currentMonth) ? currentMonth : addMonths(currentMonth, -1);
  const streak = runEndingAt(monthSet, anchor);
  const bestStreak = longestRun(monthSet);

  // ---- 所選月份 ----
  const selected = statMap.get(selectedMonth) ?? null;
  const selT = totalsAt(selectedMonth);
  const selectedNet = selT.asset - selT.liability;
  const previousMonth = months.filter((m) => m < selectedMonth).at(-1) ?? null;
  const delta = previousMonth ? selectedNet - (statMap.get(previousMonth)?.net ?? 0) : null;
  const journal = journalMap.get(selectedMonth) ?? null;

  // ---- 心情：看近 3 個紀錄月趨勢 ----
  const lastRecordMonth = months.at(-1) ?? null;
  let mood: CatMood = "normal";
  const before = months.filter((m) => m < selectedMonth).slice(-3)[0];
  const trendPct = before ? (selectedNet - statMap.get(before)!.net) / Math.max(1, Math.abs(statMap.get(before)!.net)) : null;
  const explained = !!journal?.tags.some((tag) => EXPLAINED_TAGS.has(tag));
  if (!lastRecordMonth || lastRecordMonth < addMonths(currentMonth, -1)) mood = "sleepy";
  else if (trendPct !== null && trendPct > 0.01) mood = "happy";
  else if (trendPct !== null && trendPct < -0.05 && !explained) mood = "sad";

  // ---- 徽章 ----
  const growthFlags = stats.slice(1).map((s) => (s.growthPct ?? 0) > 0);
  const debtDownFlags = stats.slice(1).map((s, i) => s.debtRatio !== null && stats[i].debtRatio !== null && s.debtRatio < stats[i].debtRatio!);
  const maxNet = stats.reduce((m, s) => Math.max(m, s.net), 0);
  const maxGrowth = stats.reduce((m, s) => Math.max(m, s.growthPct ?? -Infinity), -Infinity);
  const newHighs = stats.filter((s) => s.isNewHigh).length;
  const threeStars = stats.filter((s) => s.starCount === 3).length;
  const latestStat = stats.at(-1);
  const minDebtRatio = stats.reduce((m, s) => (s.liability > 0 && s.debtRatio !== null ? Math.min(m, s.debtRatio) : m), Infinity);
  const cost = holdings.reduce((sum, h) => sum + h.avgCost * h.quantity, 0);
  const value = holdings.reduce((sum, h) => sum + h.marketValue, 0);
  const gainPct = cost > 0 ? (value - cost) / cost : 0;
  const markets = new Set(holdings.map((h) => h.market));
  const currencies = new Set(accounts.map((a) => a.currency));
  const journalMonths = new Set(journals.map((j) => j.month));
  const tags = new Set(journals.flatMap((j) => j.tags));
  const coverageFull = stats.some((s) => s.active > 1 && s.updated >= s.active);

  const n = (v: number, target: number) => `${Math.min(Math.floor(v), target).toLocaleString()} / ${target.toLocaleString()}`;
  const w = (v: number) => (v >= 1e4 ? `${Math.floor(v / 1e4).toLocaleString()} 萬` : `${Math.max(0, Math.round(v)).toLocaleString()}`);
  const list: Array<Omit<Achievement, "unlocked"> & { ok: boolean }> = [
    // 記帳習慣
    { id: "first-record", icon: "🐾", title: "第一個肉球印", description: "完成第一筆紀錄", category: "habit", tier: "bronze", ok: valid.length > 0 },
    { id: "months-3", icon: "📅", title: "記帳新手", description: "累積 3 個月有記帳", category: "habit", tier: "bronze", ok: months.length >= 3, progress: n(months.length, 3) },
    { id: "months-6", icon: "📆", title: "半年記帳人", description: "累積 6 個月有記帳", category: "habit", tier: "bronze", ok: months.length >= 6, progress: n(months.length, 6) },
    { id: "months-12", icon: "🗓️", title: "一整年的陪伴", description: "累積 12 個月有記帳", category: "habit", tier: "silver", ok: months.length >= 12, progress: n(months.length, 12) },
    { id: "months-24", icon: "🎂", title: "兩週年快樂", description: "累積 24 個月有記帳", category: "habit", tier: "gold", ok: months.length >= 24, progress: n(months.length, 24) },
    { id: "streak-3", icon: "🔥", title: "連續三個月", description: "連續 3 個月都有記帳", category: "habit", tier: "bronze", ok: bestStreak >= 3, progress: n(bestStreak, 3) },
    { id: "streak-6", icon: "💫", title: "半年不間斷", description: "連續 6 個月都有記帳", category: "habit", tier: "silver", ok: bestStreak >= 6, progress: n(bestStreak, 6) },
    { id: "streak-12", icon: "🌟", title: "全年無休", description: "連續 12 個月都有記帳", category: "habit", tier: "gold", ok: bestStreak >= 12, progress: n(bestStreak, 12) },
    { id: "records-50", icon: "🐟", title: "五十條小魚乾", description: "累積 50 筆帳戶紀錄", category: "habit", tier: "bronze", ok: valid.length >= 50, progress: n(valid.length, 50) },
    { id: "records-100", icon: "🍣", title: "百筆壽司", description: "累積 100 筆帳戶紀錄", category: "habit", tier: "silver", ok: valid.length >= 100, progress: n(valid.length, 100) },
    { id: "records-300", icon: "🐋", title: "鯨魚大餐", description: "累積 300 筆帳戶紀錄", category: "habit", tier: "gold", ok: valid.length >= 300, progress: n(valid.length, 300) },
    { id: "coverage-full", icon: "🥫", title: "全部吃光光", description: "某月把所有活躍帳戶都更新", category: "habit", tier: "silver", ok: coverageFull },
    // 資產里程碑
    { id: "net-100k", icon: "🪙", title: "第一個十萬", description: "淨資產達到 10 萬", category: "wealth", tier: "bronze", ok: maxNet >= 1e5, progress: `${w(maxNet)} / 10 萬` },
    { id: "net-500k", icon: "💴", title: "五十萬存糧", description: "淨資產達到 50 萬", category: "wealth", tier: "bronze", ok: maxNet >= 5e5, progress: `${w(maxNet)} / 50 萬` },
    { id: "net-1m", icon: "💰", title: "百萬招財貓", description: "淨資產達到 100 萬", category: "wealth", tier: "silver", ok: maxNet >= 1e6, progress: `${w(maxNet)} / 100 萬` },
    { id: "net-3m", icon: "🏦", title: "三百萬金庫", description: "淨資產達到 300 萬", category: "wealth", tier: "silver", ok: maxNet >= 3e6, progress: `${w(maxNet)} / 300 萬` },
    { id: "net-5m", icon: "💎", title: "五百萬鑽石貓", description: "淨資產達到 500 萬", category: "wealth", tier: "gold", ok: maxNet >= 5e6, progress: `${w(maxNet)} / 500 萬` },
    { id: "net-10m", icon: "👑", title: "千萬貓大王", description: "淨資產達到 1,000 萬", category: "wealth", tier: "gold", ok: maxNet >= 1e7, progress: `${w(maxNet)} / 1,000 萬` },
    // 成長
    { id: "grow-5pct", icon: "🌱", title: "小跳步", description: "單月淨資產成長 5% 以上", category: "growth", tier: "bronze", ok: maxGrowth >= 0.05 },
    { id: "grow-10pct", icon: "🚀", title: "火箭貓", description: "單月淨資產成長 10% 以上", category: "growth", tier: "silver", ok: maxGrowth >= 0.1 },
    { id: "grow-streak-3", icon: "📈", title: "三連漲", description: "連續 3 個紀錄月淨資產成長", category: "growth", tier: "bronze", ok: longestTrue(growthFlags) >= 3, progress: n(longestTrue(growthFlags), 3) },
    { id: "grow-streak-6", icon: "🏔️", title: "一路向上", description: "連續 6 個紀錄月淨資產成長", category: "growth", tier: "gold", ok: longestTrue(growthFlags) >= 6, progress: n(longestTrue(growthFlags), 6) },
    { id: "new-high-1", icon: "🎉", title: "創下新紀錄", description: "淨資產第一次創歷史新高", category: "growth", tier: "bronze", ok: newHighs >= 1 },
    { id: "new-high-3", icon: "🎊", title: "紀錄收藏家", description: "累積 3 次創新高", category: "growth", tier: "silver", ok: newHighs >= 3, progress: n(newHighs, 3) },
    { id: "new-high-10", icon: "🏆", title: "破紀錄專家", description: "累積 10 次創新高", category: "growth", tier: "gold", ok: newHighs >= 10, progress: n(newHighs, 10) },
    { id: "three-stars-1", icon: "⭐", title: "三星通關", description: "任一月份結算拿到 3 顆星", category: "growth", tier: "bronze", ok: threeStars >= 1 },
    { id: "three-stars-6", icon: "🌠", title: "滿星玩家", description: "累積 6 個月拿到 3 顆星", category: "growth", tier: "gold", ok: threeStars >= 6, progress: n(threeStars, 6) },
    // 負債管理
    { id: "debt-ratio-30", icon: "🧶", title: "毛線球變小了", description: "有負債且負債比低於 30%", category: "debt", tier: "bronze", ok: minDebtRatio < 0.3 },
    { id: "debt-ratio-10", icon: "🪡", title: "輕盈的貓", description: "有負債且負債比低於 10%", category: "debt", tier: "gold", ok: minDebtRatio < 0.1 },
    { id: "debt-down-3", icon: "📉", title: "穩穩減重", description: "負債比連續 3 個紀錄月下降", category: "debt", tier: "silver", ok: longestTrue(debtDownFlags) >= 3, progress: n(longestTrue(debtDownFlags), 3) },
    // 投資
    { id: "seed-1", icon: "🌰", title: "種下第一顆種子", description: "新增第一筆投資持倉", category: "invest", tier: "bronze", ok: holdings.length >= 1 },
    { id: "seed-5", icon: "🌿", title: "小小貓薄荷田", description: "持有 5 檔以上投資", category: "invest", tier: "silver", ok: holdings.length >= 5, progress: n(holdings.length, 5) },
    { id: "seed-10", icon: "🌳", title: "貓薄荷森林", description: "持有 10 檔以上投資", category: "invest", tier: "gold", ok: holdings.length >= 10, progress: n(holdings.length, 10) },
    { id: "gain-10", icon: "🍀", title: "小有收穫", description: "投資總報酬率達 10%", category: "invest", tier: "bronze", ok: gainPct >= 0.1 },
    { id: "gain-50", icon: "🌻", title: "大豐收", description: "投資總報酬率達 50%", category: "invest", tier: "gold", ok: gainPct >= 0.5 },
    { id: "dual-market", icon: "🌏", title: "環球貓", description: "同時持有台股與美股", category: "invest", tier: "silver", ok: markets.has("TW") && markets.has("US") },
    // 月記
    { id: "journal-1", icon: "📔", title: "第一篇月記", description: "寫下第一篇月記", category: "journal", tier: "bronze", ok: journals.length >= 1 },
    { id: "journal-streak-3", icon: "✍️", title: "日記貓", description: "連續 3 個月寫月記", category: "journal", tier: "silver", ok: longestRun(journalMonths) >= 3, progress: n(longestRun(journalMonths), 3) },
    { id: "journal-12", icon: "📚", title: "一整本回憶", description: "累積 12 篇月記", category: "journal", tier: "gold", ok: journals.length >= 12, progress: n(journals.length, 12) },
    { id: "tag-travel", icon: "✈️", title: "旅行貓", description: "月記第一次標記旅遊", category: "journal", tier: "bronze", ok: tags.has("travel") },
    { id: "tag-bonus", icon: "🎁", title: "年終快樂", description: "月記第一次標記年終／獎金", category: "journal", tier: "bronze", ok: tags.has("bonus") },
    // 其他
    { id: "accounts-3", icon: "🏠", title: "三個小窩", description: "建立 3 個帳戶", category: "fun", tier: "bronze", ok: accounts.length >= 3, progress: n(accounts.length, 3) },
    { id: "accounts-10", icon: "🏘️", title: "貓咪社區", description: "建立 10 個帳戶", category: "fun", tier: "silver", ok: accounts.length >= 10, progress: n(accounts.length, 10) },
    { id: "multi-currency", icon: "💱", title: "國際貓", description: "帳戶使用 3 種幣別", category: "fun", tier: "silver", ok: currencies.size >= 3, progress: n(currencies.size, 3) },
    { id: "level-5", icon: "🐱", title: "見習招財貓", description: "達到 Lv.5", category: "fun", tier: "bronze", ok: level.level >= 5, progress: n(level.level, 5) },
    { id: "level-10", icon: "😺", title: "正式招財貓", description: "達到 Lv.10", category: "fun", tier: "silver", ok: level.level >= 10, progress: n(level.level, 10) },
    { id: "level-20", icon: "😻", title: "招財貓大王", description: "達到 Lv.20", category: "fun", tier: "gold", ok: level.level >= 20, progress: n(level.level, 20) },
  ];
  const achievements: Achievement[] = list.map(({ ok, ...rest }) => ({ ...rest, unlocked: ok }));

  return {
    xp, recordXp, journalXp, level, mood, streak, bestStreak, stats, selected, journal,
    recordedMonthCount: months.length, latestStat, previousMonth, delta, selectedNet,
    isNewHigh: !!selected?.isNewHigh, explained,
    pendingCount: selected ? Math.max(0, selected.active - selected.updated) : accounts.length,
    achievements,
  };
}

export type GameState = ReturnType<typeof computeGame>;

export const JOURNAL_MOODS = [
  { value: "excited", emoji: "🤩", label: "超興奮" },
  { value: "happy", emoji: "😊", label: "開心" },
  { value: "normal", emoji: "😐", label: "普通" },
  { value: "tired", emoji: "😮‍💨", label: "好累" },
  { value: "sad", emoji: "😢", label: "難過" },
] as const;

export const JOURNAL_TAGS = [
  { value: "salary", emoji: "💼", label: "發薪／加薪" },
  { value: "bonus", emoji: "🎁", label: "年終獎金" },
  { value: "travel", emoji: "✈️", label: "旅遊" },
  { value: "big-purchase", emoji: "🛒", label: "大額支出" },
  { value: "medical", emoji: "🏥", label: "醫療" },
  { value: "family", emoji: "👨‍👩‍👧", label: "家庭" },
  { value: "moving", emoji: "📦", label: "搬家" },
  { value: "market-up", emoji: "📈", label: "股市大漲" },
  { value: "market-drop", emoji: "📉", label: "股市大跌" },
  { value: "other", emoji: "✨", label: "其他" },
] as const;

/** 小招的台詞 */
export function catLines(state: GameState, catName: string): string[] {
  const lines: string[] = [];
  const delta = state.delta ?? 0;
  const tagLabel = state.journal?.tags.map((t) => JOURNAL_TAGS.find((x) => x.value === t)?.label).filter(Boolean)[0];
  if (state.isNewHigh) lines.push("喵嗚！！淨資產創新高了！今天要加菜 🎉");
  if (state.mood === "sleepy") lines.push("呼嚕…好久沒餵我了…💤 這個月來記一下帳吧？");
  if (state.selected && state.selected.starCount === 3) lines.push("本月結算三顆星！你是滿分飼主 ⭐⭐⭐");
  if (delta > 0) {
    const tea = Math.floor(delta / 60);
    lines.push(`這個月多存了 ${formatShort(delta)}！${tea > 0 ? `等於 ${tea.toLocaleString()} 杯珍奶 🧋` : "繼續加油喵～"}`);
  } else if (delta < 0) {
    if (state.explained && tagLabel) lines.push(`這個月有「${tagLabel}」，花錢是有原因的～下個月再一起存回來 🐾`);
    else if (state.selected?.stars.net) lines.push("小小波動而已，信用卡刷一刷很正常，不用緊張 😼");
    else lines.push(`比上個月少了 ${formatShort(Math.abs(delta))}…沒關係，${catName}陪你一起加油 🐾`);
  }
  if (!state.journal && state.selected) lines.push("要不要寫一下這個月的月記？我想聽你說 📔");
  if (state.streak >= 2) lines.push(`已經連續 ${state.streak} 個月來看我了 🔥`);
  const next = state.level.nextLevelXp - state.xp;
  lines.push(`再 ${next} XP 就能升到 Lv.${state.level.level + 1} 了！`);
  return lines;
}

export function formatShort(value: number) {
  const abs = Math.abs(value);
  if (abs >= 1e8) return `${(value / 1e8).toFixed(1)} 億`;
  if (abs >= 1e4) return `${(value / 1e4).toFixed(1)} 萬`;
  return `${Math.round(value).toLocaleString()} 元`;
}
