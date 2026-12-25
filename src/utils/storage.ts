import type { Habit, HabitColorId, HabitStore, ThemePreference, TimeOfDay } from '../types/habit';
import { createSeedStore } from '../data/seed';
import { getTodayKey } from './dates';

export const STORAGE_KEY = 'cadence_habits_v1';

const VALID_COLORS = new Set<HabitColorId>(['blue', 'green', 'indigo', 'orange', 'rose', 'teal']);
const VALID_TIMES = new Set<TimeOfDay>(['morning', 'afternoon', 'evening', 'anytime']);
const VALID_THEMES = new Set<ThemePreference>(['light', 'dark', 'system']);

export function loadStore(): HabitStore {
  if (typeof window === 'undefined') {
    return createSeedStore();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedStore();
      saveStore(seed);
      return seed;
    }
    const parsed = JSON.parse(raw);
    const validated = validateStore(parsed);
    if (!validated) {
      return createSeedStore();
    }
    return validated;
  } catch {
    return createSeedStore();
  }
}

export function saveStore(store: HabitStore): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export function getStorageBytes(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) ?? '';
    return new Blob([raw]).size;
  } catch {
    return 0;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function validateStore(input: unknown): HabitStore | null {
  if (!input || typeof input !== 'object') return null;
  const obj = input as Record<string, unknown>;
  if (!Array.isArray(obj.habits) || !obj.logs || typeof obj.logs !== 'object') {
    return null;
  }

  const fallbackDate = getTodayKey();
  const habits: Habit[] = [];
  for (const item of obj.habits) {
    if (!item || typeof item !== 'object') continue;
    const h = item as Record<string, unknown>;
    if (typeof h.id !== 'string' || typeof h.title !== 'string' || !h.title.trim()) continue;
    const kind = h.kind === 'measurable' ? 'measurable' : 'boolean';
    const target =
      kind === 'measurable' && typeof h.target === 'number' && Number.isFinite(h.target) && h.target >= 1
        ? Math.round(h.target)
        : 1;
    const step =
      kind === 'measurable' && typeof h.step === 'number' && Number.isFinite(h.step) && h.step >= 1
        ? Math.round(h.step)
        : 1;
    const color = VALID_COLORS.has(h.color as HabitColorId) ? (h.color as HabitColorId) : 'blue';
    const timeOfDay = VALID_TIMES.has(h.timeOfDay as TimeOfDay) ? (h.timeOfDay as TimeOfDay) : 'anytime';
    const scheduledDays = Array.isArray(h.scheduledDays)
      ? Array.from(
          new Set(
            h.scheduledDays.filter((d): d is number => typeof d === 'number' && d >= 0 && d <= 6),
          ),
        ).sort()
      : [0, 1, 2, 3, 4, 5, 6];
    if (scheduledDays.length === 0) scheduledDays.push(0, 1, 2, 3, 4, 5, 6);

    habits.push({
      id: h.id,
      title: h.title.trim(),
      note: typeof h.note === 'string' && h.note.trim() ? h.note.trim() : undefined,
      kind,
      target,
      unit: typeof h.unit === 'string' && h.unit.trim() ? h.unit.trim() : undefined,
      step,
      color,
      timeOfDay,
      scheduledDays,
      createdAt:
        typeof h.createdAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(h.createdAt)
          ? h.createdAt
          : fallbackDate,
    });
  }

  const logs: Record<string, Record<string, number>> = {};
  for (const [dateKey, entry] of Object.entries(obj.logs as Record<string, unknown>)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !entry || typeof entry !== 'object') continue;
    const cleanEntry: Record<string, number> = {};
    for (const [habitId, val] of Object.entries(entry as Record<string, unknown>)) {
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        cleanEntry[habitId] = val;
      }
    }
    if (Object.keys(cleanEntry).length > 0) {
      logs[dateKey] = cleanEntry;
    }
  }

  const rawSettings = (obj.settings ?? {}) as Record<string, unknown>;
  const theme = VALID_THEMES.has(rawSettings.theme as ThemePreference)
    ? (rawSettings.theme as ThemePreference)
    : 'system';
  const weekStartsOn: 0 | 1 = rawSettings.weekStartsOn === 0 ? 0 : 1;
  const userName = typeof rawSettings.userName === 'string' ? rawSettings.userName.slice(0, 40) : '';
  const soundEnabled = typeof rawSettings.soundEnabled === 'boolean' ? rawSettings.soundEnabled : true;

  return {
    version: 1,
    habits,
    logs,
    settings: {
      theme,
      weekStartsOn,
      userName,
      soundEnabled,
    },
  };
}

export function exportStoreAsJson(store: HabitStore): void {
  const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `cadence-backup-${getTodayKey()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
