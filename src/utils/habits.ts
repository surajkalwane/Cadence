import type { Habit, HabitLogs, HabitStore } from '../types/habit';
import { addDays, getDayOfWeek, getLastNDays } from './dates';

export function isHabitScheduledOn(habit: Habit, dateKey: string): boolean {
  if (dateKey < habit.createdAt) {
    return false;
  }
  return habit.scheduledDays.includes(getDayOfWeek(dateKey));
}

export function getHabitValue(logs: HabitLogs, dateKey: string, habitId: string): number {
  return logs[dateKey]?.[habitId] ?? 0;
}

export function isHabitCompletedOn(habit: Habit, logs: HabitLogs, dateKey: string): boolean {
  const val = getHabitValue(logs, dateKey, habit.id);
  const target = habit.kind === 'boolean' ? 1 : Math.max(1, habit.target);
  return val >= target;
}

export function getHabitProgressOn(habit: Habit, logs: HabitLogs, dateKey: string): number {
  const val = getHabitValue(logs, dateKey, habit.id);
  const target = habit.kind === 'boolean' ? 1 : Math.max(1, habit.target);
  return Math.max(0, Math.min(1, val / target));
}

export function setHabitValue(
  logs: HabitLogs,
  dateKey: string,
  habitId: string,
  value: number,
): HabitLogs {
  const safeVal = Math.max(0, value);
  const existingDay = logs[dateKey] ?? {};
  const nextDay = { ...existingDay };

  if (safeVal === 0) {
    delete nextDay[habitId];
  } else {
    nextDay[habitId] = safeVal;
  }

  const nextLogs = { ...logs };
  if (Object.keys(nextDay).length === 0) {
    delete nextLogs[dateKey];
  } else {
    nextLogs[dateKey] = nextDay;
  }
  return nextLogs;
}

export function toggleHabit(habit: Habit, logs: HabitLogs, dateKey: string): HabitLogs {
  const target = habit.kind === 'boolean' ? 1 : Math.max(1, habit.target);
  const done = isHabitCompletedOn(habit, logs, dateKey);
  return setHabitValue(logs, dateKey, habit.id, done ? 0 : target);
}

export function stepHabitValue(habit: Habit, logs: HabitLogs, dateKey: string, delta: number): HabitLogs {
  const step = habit.kind === 'boolean' ? 1 : Math.max(1, habit.step ?? 1);
  const current = getHabitValue(logs, dateKey, habit.id);
  const next = Math.max(0, current + delta * step);
  return setHabitValue(logs, dateKey, habit.id, next);
}

export interface DaySummary {
  dateKey: string;
  scheduledCount: number;
  completedCount: number;
  /** Completion ratio 0..1 based on partial progress across scheduled habits. */
  progressRatio: number;
  /** Strict percentage 0..100 of fully completed habits. */
  completionPct: number;
}

export function getDaySummary(habits: Habit[], logs: HabitLogs, dateKey: string): DaySummary {
  const scheduled = habits.filter((h) => isHabitScheduledOn(h, dateKey));
  if (scheduled.length === 0) {
    return {
      dateKey,
      scheduledCount: 0,
      completedCount: 0,
      progressRatio: 0,
      completionPct: 0,
    };
  }

  let completedCount = 0;
  let progressSum = 0;
  for (const h of scheduled) {
    if (isHabitCompletedOn(h, logs, dateKey)) {
      completedCount += 1;
    }
    progressSum += getHabitProgressOn(h, logs, dateKey);
  }

  return {
    dateKey,
    scheduledCount: scheduled.length,
    completedCount,
    progressRatio: progressSum / scheduled.length,
    completionPct: Math.round((completedCount / scheduled.length) * 100),
  };
}

/**
 * Computes current streak for a habit ending at `todayKey`.
 * Unscheduled rest days do not break the streak; if today isn't done yet,
 * we still count consecutive scheduled days ending on the most recent prior day.
 */
export function getCurrentStreak(habit: Habit, logs: HabitLogs, todayKey: string): number {
  let streak = 0;
  let cursor = todayKey;

  // Give the user the rest of today before breaking an active streak
  if (isHabitScheduledOn(habit, cursor) && !isHabitCompletedOn(habit, logs, cursor)) {
    cursor = addDays(cursor, -1);
  }

  let guard = 0;
  while (cursor >= habit.createdAt && guard < 1825) {
    guard += 1;
    if (isHabitScheduledOn(habit, cursor)) {
      if (isHabitCompletedOn(habit, logs, cursor)) {
        streak += 1;
      } else {
        break;
      }
    }
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function getBestStreak(habit: Habit, logs: HabitLogs, todayKey: string): number {
  let best = 0;
  let run = 0;
  let cursor = habit.createdAt;
  let guard = 0;

  while (cursor <= todayKey && guard < 1825) {
    guard += 1;
    if (isHabitScheduledOn(habit, cursor)) {
      if (isHabitCompletedOn(habit, logs, cursor)) {
        run += 1;
        if (run > best) best = run;
      } else {
        run = 0;
      }
    }
    cursor = addDays(cursor, 1);
  }
  return best;
}

export function getCompletionRate(
  habit: Habit,
  logs: HabitLogs,
  endDateKey: string,
  days: number,
): number {
  const windowDays = getLastNDays(endDateKey, days);
  let scheduled = 0;
  let completed = 0;
  for (const key of windowDays) {
    if (isHabitScheduledOn(habit, key)) {
      scheduled += 1;
      if (isHabitCompletedOn(habit, logs, key)) {
        completed += 1;
      }
    }
  }
  if (scheduled === 0) return 0;
  return Math.round((completed / scheduled) * 100);
}

export function getTotalCheckIns(habits: Habit[], logs: HabitLogs): number {
  const activeIds = new Set(habits.map((h) => h.id));
  let total = 0;
  for (const dayEntry of Object.values(logs)) {
    for (const [habitId, val] of Object.entries(dayEntry)) {
      if (activeIds.has(habitId) && val > 0) {
        const habit = habits.find((h) => h.id === habitId);
        if (habit && val >= (habit.kind === 'boolean' ? 1 : Math.max(1, habit.target))) {
          total += 1;
        }
      }
    }
  }
  return total;
}

export function getOverallRate(
  habits: Habit[],
  logs: HabitLogs,
  endDateKey: string,
  days: number,
): number {
  const windowDays = getLastNDays(endDateKey, days);
  let totalScheduled = 0;
  let totalCompleted = 0;
  for (const key of windowDays) {
    const summary = getDaySummary(habits, logs, key);
    totalScheduled += summary.scheduledCount;
    totalCompleted += summary.completedCount;
  }
  if (totalScheduled === 0) return 0;
  return Math.round((totalCompleted / totalScheduled) * 100);
}

export function getMostConsistentWeekday(
  habits: Habit[],
  logs: HabitLogs,
  endDateKey: string,
  days: number = 30,
): { dayIndex: number; rate: number } | null {
  const buckets = Array.from({ length: 7 }, () => ({ scheduled: 0, completed: 0 }));
  for (const key of getLastNDays(endDateKey, days)) {
    const dow = getDayOfWeek(key);
    const summary = getDaySummary(habits, logs, key);
    buckets[dow].scheduled += summary.scheduledCount;
    buckets[dow].completed += summary.completedCount;
  }

  let best: { dayIndex: number; rate: number } | null = null;
  buckets.forEach((b, i) => {
    if (b.scheduled === 0) return;
    const rate = Math.round((b.completed / b.scheduled) * 100);
    if (!best || rate > best.rate) {
      best = { dayIndex: i, rate };
    }
  });
  return best;
}

export function getOverallCurrentStreak(habits: Habit[], logs: HabitLogs, todayKey: string): number {
  if (habits.length === 0) return 0;
  let streak = 0;
  let cursor = todayKey;

  const todaySummary = getDaySummary(habits, logs, cursor);
  if (todaySummary.scheduledCount > 0 && todaySummary.completedCount === 0) {
    cursor = addDays(cursor, -1);
  }

  let guard = 0;
  while (guard < 365) {
    guard += 1;
    const summary = getDaySummary(habits, logs, cursor);
    if (summary.scheduledCount === 0) {
      break;
    }
    if (summary.completedCount > 0) {
      streak += 1;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

/** Replace an existing habit in place or append a newly created habit. */
export function upsertHabit(habits: Habit[], habit: Habit): Habit[] {
  const exists = habits.some((current) => current.id === habit.id);
  return exists
    ? habits.map((current) => (current.id === habit.id ? habit : current))
    : [...habits, habit];
}

/** Remove a habit and its historical values without mutating the existing store. */
export function removeHabitAndLogs(store: HabitStore, habitId: string): HabitStore {
  const nextLogs: HabitStore['logs'] = {};

  for (const [dateKey, entry] of Object.entries(store.logs)) {
    if (!(habitId in entry)) {
      nextLogs[dateKey] = entry;
      continue;
    }

    const remaining = { ...entry };
    delete remaining[habitId];
    if (Object.keys(remaining).length > 0) {
      nextLogs[dateKey] = remaining;
    }
  }

  return {
    ...store,
    habits: store.habits.filter((habit) => habit.id !== habitId),
    logs: nextLogs,
  };
}
