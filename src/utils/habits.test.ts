import test from 'node:test';
import assert from 'node:assert/strict';
import type { Habit, HabitLogs, HabitStore } from '../types/habit';
import { addDays, getMonthMatrix, getWeekDates } from './dates';
import {
  getBestStreak,
  getCompletionRate,
  getCurrentStreak,
  getDaySummary,
  getOverallRate,
  isHabitCompletedOn,
  stepHabitValue,
  toggleHabit,
  removeHabitAndLogs,
  upsertHabit,
} from './habits';
import { validateStore } from './storage';

const sampleBoolean: Habit = {
  id: 'walk',
  title: 'Morning walk',
  kind: 'boolean',
  target: 1,
  color: 'green',
  timeOfDay: 'morning',
  scheduledDays: [0, 1, 2, 3, 4, 5, 6],
  createdAt: '2026-12-01',
};

const sampleMeasurable: Habit = {
  id: 'water',
  title: 'Drink water',
  kind: 'measurable',
  target: 8,
  step: 2,
  unit: 'glasses',
  color: 'blue',
  timeOfDay: 'morning',
  scheduledDays: [1, 2, 3, 4, 5], // Mon-Fri only
  createdAt: '2026-12-01',
};

test('toggleHabit flips binary completion cleanly and removes zero entries', () => {
  const logs1 = toggleHabit(sampleBoolean, {}, '2026-12-10');
  assert.equal(isHabitCompletedOn(sampleBoolean, logs1, '2026-12-10'), true);
  assert.equal(logs1['2026-12-10']?.walk, 1);

  const logs2 = toggleHabit(sampleBoolean, logs1, '2026-12-10');
  assert.equal(isHabitCompletedOn(sampleBoolean, logs2, '2026-12-10'), false);
  assert.equal(logs2['2026-12-10'], undefined);
});

test('stepHabitValue increments and clamps at zero for measurable habits', () => {
  let logs: HabitLogs = {};
  logs = stepHabitValue(sampleMeasurable, logs, '2026-12-10', 1);
  assert.equal(logs['2026-12-10']?.water, 2);
  logs = stepHabitValue(sampleMeasurable, logs, '2026-12-10', 3);
  assert.equal(logs['2026-12-10']?.water, 8);
  assert.equal(isHabitCompletedOn(sampleMeasurable, logs, '2026-12-10'), true);

  logs = stepHabitValue(sampleMeasurable, logs, '2026-12-10', -10);
  assert.equal(logs['2026-12-10'], undefined);
});

test('getCurrentStreak preserves streak when today is not yet completed and skips rest days', () => {
  // 2026-12-14 is Monday, 2026-12-13 Sun, 2026-12-12 Sat, 2026-12-11 Fri, 2026-12-10 Thu
  const logs: HabitLogs = {
    '2026-12-10': { water: 8 },
    '2026-12-11': { water: 8 },
    // Weekend (Sat 12, Sun 13) unscheduled
  };
  assert.equal(getCurrentStreak(sampleMeasurable, logs, '2026-12-14'), 2);

  const doneToday = toggleHabit(sampleMeasurable, logs, '2026-12-14');
  assert.equal(getCurrentStreak(sampleMeasurable, doneToday, '2026-12-14'), 3);
});

test('getBestStreak finds the longest historical run across missed days', () => {
  const logs: HabitLogs = {
    '2026-12-01': { walk: 1 },
    '2026-12-02': { walk: 1 },
    '2026-12-03': { walk: 1 },
    // Dec 4 missed
    '2026-12-05': { walk: 1 },
    '2026-12-06': { walk: 1 },
  };
  assert.equal(getBestStreak(sampleBoolean, logs, '2026-12-06'), 3);
  assert.equal(getCurrentStreak(sampleBoolean, logs, '2026-12-06'), 2);
});

test('getDaySummary calculates partial progressRatio and strict completionPct', () => {
  const logs: HabitLogs = {
    '2026-12-10': { walk: 1, water: 4 }, // walk 100%, water 50%
  };
  const summary = getDaySummary([sampleBoolean, sampleMeasurable], logs, '2026-12-10');
  assert.equal(summary.scheduledCount, 2);
  assert.equal(summary.completedCount, 1);
  assert.equal(summary.completionPct, 50);
  assert.equal(summary.progressRatio, 0.75);
});

test('getCompletionRate and getOverallRate handle unscheduled days properly', () => {
  const logs: HabitLogs = {
    '2026-12-07': { walk: 1 },
    '2026-12-08': { walk: 1 },
  };
  assert.equal(getCompletionRate(sampleBoolean, logs, '2026-12-10', 4), 50);
  assert.equal(getOverallRate([sampleBoolean], logs, '2026-12-10', 4), 50);
});

test('date helpers return exact 7-day weeks and month matrices', () => {
  const weekMon = getWeekDates('2026-12-19', 1); // Saturday Dec 19 -> Mon Dec 14..Sun Dec 20
  assert.equal(weekMon.length, 7);
  assert.equal(weekMon[0], '2026-12-14');
  assert.equal(weekMon[6], '2026-12-20');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');

  const matrix = getMonthMatrix(2026, 11, 1);
  assert.equal(matrix.every((row) => row.length === 7), true);
});

test('validateStore rejects malformed JSON and sanitizes valid backups', () => {
  assert.equal(validateStore(null), null);
  assert.equal(validateStore({ foo: 'bar' }), null);

  const sanitized = validateStore({
    habits: [
      { id: '1', title: ' Read ', kind: 'measurable', target: 10, color: 'blue', timeOfDay: 'evening', scheduledDays: [1, 3, 5] },
      { id: '', title: '' }, // invalid, skipped
    ],
    logs: {
      '2026-12-10': { '1': 10, bad: -5 },
      'not-a-date': { '1': 1 },
    },
    settings: { theme: 'dark', weekStartsOn: 0, userName: 'Uday' },
  });

  assert.ok(sanitized);
  assert.equal(sanitized.habits.length, 1);
  assert.equal(sanitized.habits[0].title, 'Read');
  assert.deepEqual(sanitized.logs, { '2026-12-10': { '1': 10 } });
  assert.equal(sanitized.settings.theme, 'dark');
  assert.equal(sanitized.settings.weekStartsOn, 0);
  assert.equal(sanitized.settings.userName, 'Uday');
  assert.equal(sanitized.settings.soundEnabled, true);

  const muted = validateStore({
    habits: [],
    logs: {},
    settings: { soundEnabled: false },
  });
  assert.ok(muted);
  assert.equal(muted.settings.soundEnabled, false);
});

test('upsertHabit replaces an existing habit or appends a new one', () => {
  const updated = { ...sampleBoolean, title: 'Evening walk' };
  const replaced = upsertHabit([sampleBoolean, sampleMeasurable], updated);
  assert.deepEqual(replaced.map((habit) => habit.id), ['walk', 'water']);
  assert.equal(replaced[0].title, 'Evening walk');
  assert.equal(sampleBoolean.title, 'Morning walk');

  const added = upsertHabit([sampleBoolean], sampleMeasurable);
  assert.deepEqual(added.map((habit) => habit.id), ['walk', 'water']);
});

test('removeHabitAndLogs removes only the selected habit and its log values', () => {
  const store: HabitStore = {
    version: 1,
    habits: [sampleBoolean, sampleMeasurable],
    logs: {
      '2026-12-10': { walk: 1, water: 4 },
      '2026-12-11': { walk: 1 },
      '2026-12-12': { water: 6 },
    },
    settings: { theme: 'dark', weekStartsOn: 1, userName: 'Test', soundEnabled: true },
  };

  const result = removeHabitAndLogs(store, 'walk');

  assert.deepEqual(result.habits.map((habit) => habit.id), ['water']);
  assert.deepEqual(result.logs, {
    '2026-12-10': { water: 4 },
    '2026-12-12': { water: 6 },
  });
  assert.equal(result.logs['2026-12-12'], store.logs['2026-12-12']);
  assert.deepEqual(result.settings, store.settings);
  assert.equal(store.habits.length, 2);
  assert.equal(store.logs['2026-12-11']?.walk, 1);
});
