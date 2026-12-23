/**
 * 招財喵遊戲引擎（純函式）
 * 所有遊戲數值都由既有的帳戶 / 月紀錄 / 持倉資料推算，不寫入後端。
 */
import type { Account, Holding, MonthlyRecord } from "../types";

export type CatMood = "happy" | "normal" | "sad" | "sleepy";
export type CatStage = 1 | 2 | 3 | 4;

export interface GameInput {
  accounts: Account[];
  records: MonthlyRecord[];
  holdings: Holding[];
  /** 今天所在月份 YYYY-MM */
  currentMonth: string;
  /** 正在檢視的月份 */
  selectedMonth: string;
  /** 計算某月淨資產（TWD） */
  netAt: (month: string) => number;
  /** 計算某月負債總額（TWD） */
  liabilityAt: (month: string) => number;
}

export interface LevelInfo {
  xp: number;
  level: number;
  /** 本級起點 XP */
  levelStartXp: number;
  /** 下一級門檻 XP */
  nextLevelXp: number;
  /** 本級進度 0–1 */
  progress: number;
  stage: CatStage;
  stageName: string;
}

export interface XpBreakdown {
  records: number;
  fullMonths: number;
  streak: number;
}

export interface Quest {
  id: string;
  icon: string;
  title: string;
  description: string;
  current: number;
  target: number;
  done: boolean;
  xp: number;
}

export interface Achievement {
  id: string;
  icon: string;
  title: string;
  description: string;
  unlocked: boolean;
  /** 未解鎖時的進度提示 */
  hint?: string;
  tier: "bronze" | "silver" | "gold";
}

export const XP_PER_RECORD = 10;
export const XP_PER_FULL_MONTH = 50;
export const XP_PER_STREAK_MONTH = 20;

/** 等級門檻：Lv.n 需要 50 × (n-1)² XP */
export function xpForLevel(level: number) {
  return 50 * (level - 1) ** 2;
}

export function levelFromXp(xp: number): LevelInfo {
  const level = Math.floor(Math.sqrt(Math.max(0, xp) / 50)) + 1;
  const levelStartXp = xpForLevel(level);
  const nextLevelXp = xpForLevel(level + 1);
  const stage: CatStage = level >= 20 ? 4 : level >= 10 ? 3 : level >= 5 ? 2 : 1;
  return {
    xp, level, levelStartXp, nextLevelXp,
    progress: (xp - levelStartXp) / (nextLevelXp - levelStartXp),
    stage,
    stageName: STAGE_NAMES[stage],
  };
}

export const STAGE_NAMES: Record<CatStage, string> = {
  1: "小奶貓",
  2: "見習招財貓",
  3: "招財貓",
  4: "招財貓大王",
};

export function addMonths(month: string, diff: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + diff, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** 依月份分組：每月有紀錄的帳戶集合 */
function recordedByMonth(records: MonthlyRecord[], accountIds: Set<string>) {
  const map = new Map<string, Set<string>>();
  for (const r of records) {
    if (!accountIds.has(r.accountId)) continue;
    if (!map.has(r.month)) map.set(r.month, new Set());
    map.get(r.month)!.add(r.accountId);
  }
  return map;
}

/**
 * 某月是否「全部記滿」：該月之前（含）已出現過紀錄的帳戶，在該月都有紀錄。
 * 這樣中途新增的帳戶不會讓過去月份失格。
 */
function fullMonths(records: MonthlyRecord[], accounts: Account[]) {
  const ids = new Set(accounts.map((a) => a.id));
  const byMonth = recordedByMonth(records, ids);
  const months = [...byMonth.keys()].sort();
  const seen = new Set<string>();
  const result = new Set<string>();
  for (const month of months) {
    const recorded = byMonth.get(month)!;
    recorded.forEach((id) => seen.add(id));
    if ([...seen].every((id) => recorded.has(id))) result.add(month);
  }
  return { months, full: result };
}

/** 從最近一個「記滿月」往回數連續月數 */
function currentStreak(full: Set<string>, currentMonth: string) {
  let cursor = full.has(currentMonth) ? currentMonth : addMonths(currentMonth, -1);
  let streak = 0;
  while (full.has(cursor)) {
    streak++;
    cursor = addMonths(cursor, -1);
  }
  return streak;
}

function longestStreak(full: Set<string>) {
  let best = 0;
  for (const month of full) {
    if (full.has(addMonths(month, -1))) continue;
    let len = 0;
    let cursor = month;
    while (full.has(cursor)) { len++; cursor = addMonths(cursor, 1); }
    best = Math.max(best, len);
  }
  return best;
}

export function computeGame(input: GameInput) {
  const { accounts, records, holdings, currentMonth, selectedMonth, netAt, liabilityAt } = input;
  const ids = new Set(accounts.map((a) => a.id));
  const validRecords = records.filter((r) => ids.has(r.accountId));
  const { months, full } = fullMonths(validRecords, accounts);
  const streak = currentStreak(full, currentMonth);
  const bestStreak = longestStreak(full);

  // ---- 經驗值 ----
  const breakdown: XpBreakdown = {
    records: validRecords.length * XP_PER_RECORD,
    fullMonths: full.size * XP_PER_FULL_MONTH,
    streak: bestStreak > 1 ? (bestStreak - 1) * XP_PER_STREAK_MONTH : 0,
  };
  const xp = breakdown.records + breakdown.fullMonths + breakdown.streak;
  const level = levelFromXp(xp);

  // ---- 淨資產走勢 ----
  const netSeries = months.map((month) => ({ month, net: netAt(month) }));
  const selectedNet = netAt(selectedMonth);
  const previousMonth = months.filter((m) => m < selectedMonth).at(-1) ?? null;
  const previousNet = previousMonth ? netAt(previousMonth) : null;
  const delta = previousNet === null ? null : selectedNet - previousNet;
  const peakBefore = netSeries.filter((p) => p.month < selectedMonth).reduce((max, p) => Math.max(max, p.net), -Infinity);
  const isNewHigh = Number.isFinite(peakBefore) && selectedNet > 0 && selectedNet > peakBefore;
  const allTimeHigh = netSeries.reduce((max, p) => Math.max(max, p.net), 0);

  // ---- 心情 ----
  const lastRecordMonth = months.at(-1) ?? null;
  let mood: CatMood = "normal";
  if (!lastRecordMonth || lastRecordMonth < addMonths(currentMonth, -1)) mood = "sleepy";
  else if (delta !== null && delta > 0) mood = "happy";
  else if (delta !== null && delta < 0) mood = "sad";

  // ---- 本月任務（以檢視中的月份計算）----
  const recordedThisMonth = new Set(validRecords.filter((r) => r.month === selectedMonth).map((r) => r.accountId));
  const liabilityNow = liabilityAt(selectedMonth);
  const liabilityPrev = previousMonth ? liabilityAt(previousMonth) : null;
  const quests: Quest[] = [
    {
      id: "feed-all", icon: "🥫", title: "餵飽所有帳戶",
      description: "把本月每個帳戶的餘額都記錄下來",
      current: recordedThisMonth.size, target: Math.max(1, accounts.length),
      done: accounts.length > 0 && recordedThisMonth.size >= accounts.length, xp: XP_PER_FULL_MONTH,
    },
    {
      id: "grow", icon: "📈", title: "讓存糧變多",
      description: previousMonth ? `淨資產比 ${previousMonth} 成長` : "累積兩個月紀錄後開放",
      current: delta !== null && delta > 0 ? 1 : 0, target: 1,
      done: delta !== null && delta > 0, xp: 30,
    },
    {
      id: "debt", icon: "🧶", title: "解開負債毛線球",
      description: liabilityPrev === null ? "負債不比上月多" : "本月負債不比上月多",
      current: liabilityPrev === null ? (liabilityNow === 0 ? 1 : 0) : (liabilityNow <= liabilityPrev ? 1 : 0), target: 1,
      done: liabilityPrev === null ? liabilityNow === 0 : liabilityNow <= liabilityPrev, xp: 20,
    },
  ];
  if (holdings.length) {
    const updated = holdings.filter((h) => (h.updatedAt ?? "").slice(0, 7) === selectedMonth).length;
    quests.push({
      id: "seeds", icon: "🌱", title: "巡視貓薄荷田",
      description: "本月更新一次投資報價",
      current: Math.min(updated, 1), target: 1, done: updated > 0, xp: 20,
    });
  }

  // ---- 成就 ----
  const liabilityAccounts = accounts.filter((a) => a.type === "liability");
  const latest = lastRecordMonth ?? currentMonth;
  const achievements: Achievement[] = [
    ach("first", "🐾", "第一個肉球印", "完成第一筆紀錄", validRecords.length > 0, "bronze"),
    ach("accounts-3", "🏠", "三個小窩", "建立 3 個帳戶", accounts.length >= 3, "bronze", `${accounts.length} / 3`),
    ach("accounts-8", "🏘️", "貓咪社區", "建立 8 個帳戶", accounts.length >= 8, "silver", `${accounts.length} / 8`),
    ach("months-3", "📅", "記帳新手", "累積 3 個月紀錄", months.length >= 3, "bronze", `${months.length} / 3`),
    ach("months-12", "🗓️", "一整年的陪伴", "累積 12 個月紀錄", months.length >= 12, "gold", `${months.length} / 12`),
    ach("full-1", "🥫", "全部吃光光", "任一個月所有帳戶都記滿", full.size >= 1, "bronze"),
    ach("streak-3", "🔥", "連續三個月", "連續 3 個月全部記滿", bestStreak >= 3, "silver", `最長 ${bestStreak} / 3`),
    ach("streak-6", "💫", "半年不間斷", "連續 6 個月全部記滿", bestStreak >= 6, "gold", `最長 ${bestStreak} / 6`),
    ach("net-100k", "🪙", "第一個十萬", "淨資產達到 10 萬", allTimeHigh >= 100_000, "bronze"),
    ach("net-1m", "💰", "百萬招財貓", "淨資產達到 100 萬", allTimeHigh >= 1_000_000, "silver"),
    ach("net-10m", "👑", "千萬貓大王", "淨資產達到 1,000 萬", allTimeHigh >= 10_000_000, "gold"),
    ach("new-high", "🎉", "創下新紀錄", "淨資產創歷史新高", netSeries.some((p, i) => i > 0 && p.net > 0 && p.net > Math.max(...netSeries.slice(0, i).map((x) => x.net))), "silver"),
    ach("debt-free", "🧶", "毛線球解開了", "有負債帳戶且最新月份負債為 0", liabilityAccounts.length > 0 && liabilityAt(latest) === 0, "gold"),
    ach("seed-1", "🌱", "種下第一顆種子", "新增第一筆投資持倉", holdings.length >= 1, "bronze"),
    ach("seed-5", "🌿", "貓薄荷田", "持有 5 檔以上投資", holdings.length >= 5, "silver", `${holdings.length} / 5`),
    ach("level-10", "⭐", "正式招財貓", "達到 Lv.10", level.level >= 10, "gold", `Lv.${level.level} / 10`),
  ];

  return {
    xp, breakdown, level, mood, streak, bestStreak,
    fullMonthCount: full.size, recordedMonthCount: months.length,
    delta, previousMonth, isNewHigh, selectedNet,
    pendingCount: Math.max(0, accounts.length - recordedThisMonth.size),
    quests, achievements,
  };
}

function ach(id: string, icon: string, title: string, description: string, unlocked: boolean, tier: Achievement["tier"], hint?: string): Achievement {
  return { id, icon, title, description, unlocked, tier, hint: unlocked ? undefined : hint };
}

export type GameState = ReturnType<typeof computeGame>;

/** 小招的台詞（依心情與情境） */
export function catLines(state: GameState, catName: string): string[] {
  const lines: string[] = [];
  const delta = state.delta ?? 0;
  if (state.isNewHigh) lines.push("喵嗚！！淨資產創新高了！今天要加菜 🎉");
  if (state.mood === "sleepy") lines.push("呼嚕…好久沒餵我了…💤 來記一下帳吧？");
  if (state.mood === "happy") {
    const tea = Math.floor(delta / 60);
    lines.push(`這個月多存了 ${formatShort(delta)}！${tea > 0 ? `等於 ${tea.toLocaleString()} 杯珍奶 🧋` : "繼續加油喵～"}`);
    lines.push("存糧變多了，肚子好飽 😽");
  }
  if (state.mood === "sad") {
    lines.push(`比上個月少了 ${formatShort(Math.abs(delta))}…沒關係，${catName}陪你一起加油 🐾`);
    lines.push("偶爾吃少一點也沒關係，下個月再補回來！");
  }
  if (state.pendingCount > 0) lines.push(`還有 ${state.pendingCount} 個帳戶沒餵喔～🥫`);
  else if (state.mood !== "sleepy") lines.push("本月全部帳戶都餵飽了，好棒！✨");
  if (state.streak >= 2) lines.push(`已經連續 ${state.streak} 個月記滿帳了 🔥`);
  const next = state.level.nextLevelXp - state.xp;
  lines.push(`再 ${next} XP 就能升到 Lv.${state.level.level + 1} 了！`);
  if (state.mood === "normal" && !lines.length) lines.push("喵～今天也要好好記帳喔！");
  return lines;
}

export function formatShort(value: number) {
  const abs = Math.abs(value);
  if (abs >= 1e8) return `${(value / 1e8).toFixed(1)} 億`;
  if (abs >= 1e4) return `${(value / 1e4).toFixed(1)} 萬`;
  return `${Math.round(value).toLocaleString()} 元`;
}
