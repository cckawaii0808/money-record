/**
 * 遊戲化 API：徽章解鎖紀錄與月記。
 * mock 模式下改存 localStorage，不連線 Worker。
 */
import { apiDelete, apiGet, apiPost, apiPut } from "./apiClient";
import { isMockMode } from "../firebase";

export type JournalMood = "happy" | "normal" | "sad" | "tired" | "excited";
export type JournalTag = "salary" | "bonus" | "travel" | "big-purchase" | "medical"
  | "market-drop" | "market-up" | "family" | "moving" | "other";

export interface UnlockedAchievement { achievementId: string; unlockedAt: string; seenAt: string | null; }
export interface Journal { month: string; mood: JournalMood; note: string; tags: JournalTag[]; createdAt: string; updatedAt: string; }
export interface JournalInput { mood: JournalMood; note: string; tags: JournalTag[]; }

// ---- mock：localStorage ----
const MOCK_ACH = "mr-mock-achievements";
const MOCK_JOURNAL = "mr-mock-journals";
const nowText = () => new Date().toLocaleString("sv-SE", { timeZone: "Asia/Taipei", hour12: false });
const readMock = <T>(key: string): T[] => { try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; } };
const writeMock = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value));

export async function getAchievements(): Promise<UnlockedAchievement[]> {
  if (isMockMode) return readMock<UnlockedAchievement>(MOCK_ACH);
  return (await apiGet<{ data: { items: UnlockedAchievement[] } }>("/api/achievements")).data.items;
}

export async function unlockAchievements(ids: string[]): Promise<UnlockedAchievement[]> {
  if (isMockMode) {
    const list = readMock<UnlockedAchievement>(MOCK_ACH);
    const have = new Set(list.map((item) => item.achievementId));
    const added = [...new Set(ids)].filter((id) => !have.has(id)).map((id) => ({ achievementId: id, unlockedAt: nowText(), seenAt: null }));
    writeMock(MOCK_ACH, [...list, ...added]);
    return added;
  }
  const result: UnlockedAchievement[] = [];
  // 後端單次上限 50
  for (let i = 0; i < ids.length; i += 50) {
    const res = await apiPost<{ data: { newlyUnlocked: UnlockedAchievement[] } }>("/api/achievements/unlock", { ids: ids.slice(i, i + 50) });
    result.push(...res.data.newlyUnlocked);
  }
  return result;
}

export async function markAchievementsSeen(ids: string[]): Promise<void> {
  if (isMockMode) {
    const set = new Set(ids);
    writeMock(MOCK_ACH, readMock<UnlockedAchievement>(MOCK_ACH).map((item) => set.has(item.achievementId) && !item.seenAt ? { ...item, seenAt: nowText() } : item));
    return;
  }
  for (let i = 0; i < ids.length; i += 50) await apiPost("/api/achievements/seen", { ids: ids.slice(i, i + 50) });
}

export async function getJournals(): Promise<Journal[]> {
  if (isMockMode) return readMock<Journal>(MOCK_JOURNAL).sort((a, b) => a.month.localeCompare(b.month));
  return (await apiGet<{ data: { items: Journal[] } }>("/api/journals")).data.items;
}

export async function saveJournal(month: string, input: JournalInput): Promise<Journal> {
  if (isMockMode) {
    const list = readMock<Journal>(MOCK_JOURNAL);
    const old = list.find((item) => item.month === month);
    const journal: Journal = { month, ...input, note: input.note.trim(), tags: [...new Set(input.tags)], createdAt: old?.createdAt ?? nowText(), updatedAt: nowText() };
    writeMock(MOCK_JOURNAL, [...list.filter((item) => item.month !== month), journal]);
    return journal;
  }
  return (await apiPut<{ data: Journal }>(`/api/journals/${month}`, input)).data;
}

export async function deleteJournal(month: string): Promise<void> {
  if (isMockMode) {
    writeMock(MOCK_JOURNAL, readMock<Journal>(MOCK_JOURNAL).filter((item) => item.month !== month));
    return;
  }
  await apiDelete(`/api/journals/${month}`);
}

// ---- AI 月度分析（金鑰只在 Worker；前端只傳月份）----
export interface AiReport {
  month: string; model: string; createdAt: string; remaining: number;
  content: { headline: string; score: number; summary: string; highlights: string[]; suggestions: string[]; catComment: string };
}

export async function getAiReport(month: string): Promise<AiReport | null> {
  if (isMockMode) return null;
  try {
    return (await apiGet<{ data: AiReport }>(`/api/ai/reports/${month}`)).data;
  } catch (error) {
    if (error instanceof Error && error.message.includes("尚未產生")) return null;
    throw error;
  }
}

export async function generateAiReport(month: string): Promise<AiReport> {
  if (isMockMode) throw new Error("示範模式不提供 AI 分析（需登入並由後端呼叫）。");
  return (await apiPost<{ data: AiReport }>(`/api/ai/reports/${month}`)).data;
}
