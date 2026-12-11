import { TERM_01 } from './term01.ts';
import { TERM_02 } from './term02.ts';
import { TERM_03 } from './term03.ts';
import { TERM_04 } from './term04.ts';
import type { TerminalLevelDef } from './types.ts';

export const LEVELS: ReadonlyArray<TerminalLevelDef> = [
  TERM_01,
  TERM_02,
  TERM_03,
  TERM_04,
];

export function getLevelById(id: string): TerminalLevelDef {
  return LEVELS.find((lvl) => lvl.id === id) ?? TERM_01;
}

export function getNextLevelId(currentId: string): string | null {
  const idx = LEVELS.findIndex((lvl) => lvl.id === currentId);
  if (idx < 0 || idx + 1 >= LEVELS.length) return null;
  return LEVELS[idx + 1].id;
}

export interface LevelProgressRecord {
  completed: boolean;
  bestMarronPct: number;
  bestGromenaguers: number;
}

const STORAGE_PROGRESS_KEY = 'aenajob.progress.v1';

export function loadProgress(): Record<string, LevelProgressRecord> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_PROGRESS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, LevelProgressRecord>;
  } catch {
    return {};
  }
}

export function saveLevelCompletion(
  levelId: string,
  marronPct: number,
  gromenaguerWins: number
): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  const current = loadProgress();
  const prev = current[levelId];
  current[levelId] = {
    completed: true,
    bestMarronPct: prev ? Math.min(prev.bestMarronPct, marronPct) : marronPct,
    bestGromenaguers: prev ? Math.max(prev.bestGromenaguers, gromenaguerWins) : gromenaguerWins,
  };
  window.localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(current));
}
