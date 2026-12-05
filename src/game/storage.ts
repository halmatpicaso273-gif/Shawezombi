import type { BestRecord, BestRecords, Difficulty } from './types';

export function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed === null ? fallback : parsed;
  } catch {
    return fallback;
  }
}

export function saveStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

const DEFAULT_RECORDS: BestRecords = {
  easy: { w: 0, k: 0 },
  normal: { w: 0, k: 0 },
  hard: { w: 0, k: 0 },
};

export function loadBestRecords(): BestRecords {
  const stored = loadStorage<Partial<BestRecords> | null>('zombieNightRecords', null);
  if (stored) {
    return {
      easy: stored.easy ?? { w: 0, k: 0 },
      normal: stored.normal ?? { w: 0, k: 0 },
      hard: stored.hard ?? { w: 0, k: 0 },
    };
  }
  const legacy = loadStorage<BestRecord | null>('zombieNight', null);
  return {
    ...DEFAULT_RECORDS,
    normal: legacy ? { w: legacy.w || 0, k: legacy.k || 0 } : { w: 0, k: 0 },
  };
}

export function saveBestRecords(records: BestRecords): void {
  saveStorage('zombieNightRecords', records);
}

export function loadDifficulty(): Difficulty {
  const value = loadStorage<Difficulty>('zombieDifficulty', 'normal');
  if (value === 'easy' || value === 'normal' || value === 'hard') {
    return value;
  }
  return 'normal';
}

export function saveDifficulty(difficulty: Difficulty): void {
  saveStorage('zombieDifficulty', difficulty);
}

export function loadMuted(): boolean {
  return loadStorage<boolean>('zombieMute', false);
}

export function saveMuted(muted: boolean): void {
  saveStorage('zombieMute', muted);
}

export function loadOpacity(): number {
  return loadStorage<number>('zombieOpacity', 100);
}

export function saveOpacity(opacity: number): void {
  saveStorage('zombieOpacity', opacity);
}
