import type { Habit, HabitColorId, HabitLogs, HabitStore, TimeOfDay } from '../types/habit';
import { addDays, getDayOfWeek, getTodayKey } from '../utils/dates';

/**
 * Deterministic starter habits and 28 days of realistic history so the app
 * immediately feels calm, lived-in, and inspectable right after opening offline.
 */
export function createSeedStore(todayKey: string = getTodayKey()): HabitStore {
  const createdAt = addDays(todayKey, -35);

  const habits: Habit[] = [
    {
      id: 'h-morning-water',
      title: 'Drink water',
      note: 'One glass before coffee, steady through the day',
      kind: 'measurable',
      target: 8,
      unit: 'glasses',
      step: 1,
      color: 'blue',
      timeOfDay: 'morning',
      scheduledDays: [0, 1, 2, 3, 4, 5, 6],
      createdAt,
    },
    {
      id: 'h-walk',
      title: 'Morning walk',
      note: '20 minutes outside with no phone',
      kind: 'boolean',
      target: 1,
      color: 'green',
      timeOfDay: 'morning',
      scheduledDays: [0, 1, 2, 3, 4, 5, 6],
      createdAt,
    },
    {
      id: 'h-deep-focus',
      title: 'Focused work block',
      note: 'Uninterrupted deep session on top priority',
      kind: 'measurable',
      target: 60,
      unit: 'min',
      step: 15,
      color: 'indigo',
      timeOfDay: 'afternoon',
      scheduledDays: [1, 2, 3, 4, 5],
      createdAt,
    },
    {
      id: 'h-read',
      title: 'Read a book',
      note: 'Fiction or non-fiction before bed',
      kind: 'measurable',
      target: 20,
      unit: 'pages',
      step: 5,
      color: 'orange',
      timeOfDay: 'evening',
      scheduledDays: [0, 1, 2, 3, 4, 5, 6],
      createdAt,
    },
    {
      id: 'h-stretch',
      title: 'Evening stretch',
      note: 'Shoulders, hips, and slow breathing',
      kind: 'boolean',
      target: 1,
      color: 'teal',
      timeOfDay: 'evening',
      scheduledDays: [0, 1, 2, 3, 4, 5, 6],
      createdAt,
    },
    {
      id: 'h-journal',
      title: 'Write one reflection',
      note: 'Note one win and one thing for tomorrow',
      kind: 'boolean',
      target: 1,
      color: 'rose',
      timeOfDay: 'evening',
      scheduledDays: [0, 1, 2, 3, 4, 5, 6],
      createdAt,
    },
  ];

  const logs: HabitLogs = {};
  const patterns: Record<string, (daysAgo: number) => number> = {
    'h-morning-water': (d) => (d === 0 ? 5 : d % 9 === 4 ? 6 : 8),
    'h-walk': (d) => (d === 0 ? 1 : d % 7 === 3 ? 0 : 1),
    'h-deep-focus': (d) => (d === 0 ? 30 : d % 8 === 2 ? 45 : 60),
    'h-read': (d) => (d === 0 ? 10 : d % 6 === 5 ? 0 : 20),
    'h-stretch': (d) => (d === 0 ? 0 : d % 5 === 2 ? 0 : 1),
    'h-journal': (d) => (d === 0 ? 0 : d % 4 === 1 ? 0 : 1),
  };

  for (let daysAgo = 27; daysAgo >= 0; daysAgo--) {
    const key = addDays(todayKey, -daysAgo);
    const dow = getDayOfWeek(key);
    const entry: Record<string, number> = {};
    for (const h of habits) {
      if (!h.scheduledDays.includes(dow)) continue;
      const val = patterns[h.id](daysAgo);
      if (val > 0) entry[h.id] = val;
    }
    if (Object.keys(entry).length > 0) {
      logs[key] = entry;
    }
  }

  return {
    version: 1,
    habits,
    logs,
    settings: {
      theme: 'system',
      weekStartsOn: 1,
      userName: '',
      soundEnabled: true,
    },
  };
}

export const QUICK_TEMPLATES: Array<{
  title: string;
  note: string;
  kind: 'boolean' | 'measurable';
  target: number;
  unit?: string;
  step?: number;
  color: HabitColorId;
  timeOfDay: TimeOfDay;
}> = [
  { title: 'Meditate', note: 'Slow breathing and calm focus', kind: 'measurable', target: 10, unit: 'min', step: 5, color: 'teal', timeOfDay: 'morning' },
  { title: 'Workout', note: 'Strength, run, or bodyweight session', kind: 'boolean', target: 1, color: 'rose', timeOfDay: 'afternoon' },
  { title: 'No late caffeine', note: 'Water or herbal tea after 2 PM', kind: 'boolean', target: 1, color: 'green', timeOfDay: 'afternoon' },
  { title: 'Review budget', note: 'Log daily expenses in 2 minutes', kind: 'boolean', target: 1, color: 'indigo', timeOfDay: 'evening' },
];
