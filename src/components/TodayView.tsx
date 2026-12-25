import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { HabitRow } from './HabitRow';
import { ProgressRing } from './ProgressRing';
import { WeekStrip } from './WeekStrip';
import {
  HABIT_COLORS,
  TIME_OF_DAY_LABELS,
  type Habit,
  type HabitLogs,
  type TimeOfDay,
} from '../types/habit';
import {
  formatGreeting,
  formatReadableDate,
  formatShortDate,
  getLastNDays,
  parseDateKey,
} from '../utils/dates';
import {
  getCurrentStreak,
  getDaySummary,
  getHabitValue,
  getOverallCurrentStreak,
  isHabitCompletedOn,
  isHabitScheduledOn,
} from '../utils/habits';

interface TodayViewProps {
  habits: Habit[];
  logs: HabitLogs;
  selectedDate: string;
  todayKey: string;
  weekStartsOn: 0 | 1;
  userName: string;
  deletingHabitId: string | null;
  onSelectDate: (dateKey: string) => void;
  onToggleHabit: (habitId: string, dateKey: string) => void;
  onStepHabit: (habitId: string, dateKey: string, delta: number) => void;
  onOpenDetail: (habit: Habit) => void;
  onNewHabit: () => void;
}

const FILTER_OPTIONS: Array<{ value: 'all' | TimeOfDay; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' },
  { value: 'anytime', label: 'Anytime' },
];

const GROUP_ORDER: TimeOfDay[] = ['morning', 'afternoon', 'evening', 'anytime'];

export function TodayView({
  habits,
  logs,
  selectedDate,
  todayKey,
  weekStartsOn,
  userName,
  deletingHabitId,
  onSelectDate,
  onToggleHabit,
  onStepHabit,
  onOpenDetail,
  onNewHabit,
}: TodayViewProps) {
  const [filter, setFilter] = useState<'all' | TimeOfDay>('all');

  const isToday = selectedDate === todayKey;
  const greeting = formatGreeting(new Date().getHours(), userName);
  const activeFilterIndex = FILTER_OPTIONS.findIndex((o) => o.value === filter);
  const summary = useMemo(
    () => getDaySummary(habits, logs, selectedDate),
    [habits, logs, selectedDate],
  );
  const overallStreak = useMemo(
    () => getOverallCurrentStreak(habits, logs, todayKey),
    [habits, logs, todayKey],
  );

  const scheduledHabits = useMemo(
    () => habits.filter((h) => isHabitScheduledOn(h, selectedDate)),
    [habits, selectedDate],
  );

  const visibleHabits = useMemo(() => {
    if (filter === 'all') return scheduledHabits;
    return scheduledHabits.filter((h) => h.timeOfDay === filter);
  }, [scheduledHabits, filter]);

  const grouped = useMemo(() => {
    return GROUP_ORDER.map((time) => ({
      time,
      items: visibleHabits.filter((h) => h.timeOfDay === time),
    })).filter((g) => g.items.length > 0);
  }, [visibleHabits]);

  const last7 = useMemo(() => getLastNDays(todayKey, 7), [todayKey]);
  const topStreaks = useMemo(() => {
    return habits
      .map((h) => ({
        habit: h,
        streak: getCurrentStreak(h, logs, todayKey),
      }))
      .filter((x) => x.streak > 0)
      .sort((a, b) => b.streak - a.streak)
      .slice(0, 4);
  }, [habits, logs, todayKey]);

  const ringColor =
    summary.scheduledCount > 0 && summary.completedCount === summary.scheduledCount
      ? '#28A745'
      : '#007AFF';

  return (
    <div className="space-y-6">
      {/* Clean heading with subtitle below (no eyebrow label) */}
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[28px] font-bold text-[#1C1C1E] dark:text-[#F5F5F7] sm:text-[32px] leading-tight">
            {isToday ? greeting : 'Daily check-in'}
          </h1>
          <p className="mt-1 text-[14px] text-[#636366] dark:text-[#98989D]">
            {formatReadableDate(selectedDate)}
            {!isToday ? ' · Past day' : ''}
          </p>
        </div>
        {!isToday ? (
          <button
            type="button"
            onClick={() => onSelectDate(todayKey)}
            className="min-h-[40px] shrink-0 rounded-xl bg-white px-3.5 text-[13px] font-semibold text-[#007AFF] hover:bg-[#E5E5EA] active:scale-95 dark:bg-[#1C1C1E] dark:text-[#0A84FF] dark:hover:bg-[#2C2C2E] whitespace-nowrap"
          >
            Back to today
          </button>
        ) : null}
      </div>

      {/* Main 2-column desktop / stacked mobile layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left primary column */}
        <div className="space-y-5 lg:col-span-8">
          {/* Hero daily progress summary card */}
          <section
            aria-label="Daily progress summary"
            className="flex items-center justify-between gap-5 rounded-2xl bg-white p-5 sm:p-6 dark:bg-[#1C1C1E]"
          >
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-[13px] font-medium text-[#636366] dark:text-[#98989D]">
                {isToday ? "Today's progress" : formatShortDate(selectedDate)}
              </p>
              <div className="flex items-baseline gap-2">
                <span
                  key={`${selectedDate}-${summary.completedCount}`}
                  className="inline-block text-[32px] font-bold tabular-nums text-[#1C1C1E] dark:text-[#F5F5F7] sm:text-[36px] animate-cadence-bump"
                >
                  {summary.completedCount}
                  <span className="text-[#8E8E93] dark:text-[#636366]">
                    {' '}
                    / {summary.scheduledCount}
                  </span>
                </span>
                <span className="text-[14px] font-medium text-[#636366] dark:text-[#98989D]">
                  habits done
                </span>
              </div>
              <p className="text-[13px] text-[#636366] dark:text-[#AEAEB2] tabular-nums">
                {summary.scheduledCount === 0
                  ? 'No habits scheduled for this day.'
                  : summary.completedCount === summary.scheduledCount
                    ? 'Every habit complete for this day. Nice work.'
                    : `${summary.scheduledCount - summary.completedCount} remaining · ${overallStreak} day active streak`}
              </p>
            </div>

            <div
              className={
                summary.scheduledCount > 0 && summary.completedCount === summary.scheduledCount
                  ? 'animate-cadence-celebrate'
                  : ''
              }
            >
              <ProgressRing
                progress={summary.progressRatio}
                size={96}
                strokeWidth={9}
                color={ringColor}
                ariaLabel={`Daily completion ${Math.round(summary.progressRatio * 100)} percent`}
              >
                <span
                  key={Math.round(summary.progressRatio * 100)}
                  className="text-[20px] font-bold tabular-nums text-[#1C1C1E] dark:text-[#F5F5F7] animate-cadence-bump"
                >
                  {Math.round(summary.progressRatio * 100)}%
                </span>
              </ProgressRing>
            </div>
          </section>

          {/* 7-day horizontal date scroller */}
          <WeekStrip
            selectedDate={selectedDate}
            todayKey={todayKey}
            weekStartsOn={weekStartsOn}
            habits={habits}
            logs={logs}
            onSelectDate={onSelectDate}
          />

          {/* Time-of-day sliding segmented filter (Rule B6 + A6 border) */}
          <div
            className="relative grid grid-cols-5 items-center rounded-xl bg-[#E5E5EA] p-1 dark:bg-[#1C1C1E]"
            role="group"
            aria-label="Filter habits by time of day"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1 top-1 left-1 w-[calc(20%-1.6px)] rounded-lg border border-black/[0.08] bg-white shadow-sm transition-transform duration-200 ease-out dark:border-white/[0.12] dark:bg-[#3A3A3C]"
              style={{ transform: `translateX(${activeFilterIndex * 100}%)` }}
            />
            {FILTER_OPTIONS.map((opt) => {
              const active = filter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFilter(opt.value)}
                  aria-pressed={active}
                  className={`relative z-10 min-h-[38px] rounded-lg px-1.5 text-[12px] font-semibold transition-colors whitespace-nowrap sm:px-3 sm:text-[13px] ${
                    active
                      ? 'text-[#1C1C1E] dark:text-white'
                      : 'text-[#636366] hover:text-[#1C1C1E] dark:text-[#98989D] dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Grouped Habit List (clean spacing instead of dividers everywhere) */}
          {habits.length === 0 ? (
            <div className="rounded-2xl bg-white p-10 text-center dark:bg-[#1C1C1E]">
              <h2 className="text-[18px] font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]">
                Start your first habit
              </h2>
              <p className="mx-auto mt-1.5 max-w-xs text-[14px] text-[#636366] dark:text-[#98989D]">
                Add one small routine you want to keep up with. Everything stays private and offline on your device.
              </p>
              <button
                type="button"
                onClick={onNewHabit}
                className="mt-5 inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#007AFF] px-5 text-[14px] font-semibold text-white hover:bg-[#0066D6] active:scale-95 dark:bg-[#0A84FF]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add habit
              </button>
            </div>
          ) : grouped.length === 0 ? (
            <div className="rounded-2xl bg-white p-8 text-center dark:bg-[#1C1C1E]">
              <p className="text-[15px] font-medium text-[#1C1C1E] dark:text-[#F5F5F7]">
                No {filter === 'all' ? '' : `${TIME_OF_DAY_LABELS[filter].toLowerCase()} `}habits scheduled
              </p>
              <p className="mt-1 text-[13px] text-[#636366] dark:text-[#98989D]">
                Switch the filter or add a new habit for this time of day.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {grouped.map((group) => {
                const doneInGroup = group.items.filter((h) =>
                  isHabitCompletedOn(h, logs, selectedDate),
                ).length;
                return (
                  <section key={group.time} aria-label={`${TIME_OF_DAY_LABELS[group.time]} habits`}>
                    <div className="mb-2 flex items-baseline justify-between px-1">
                      <h2 className="text-[13px] font-semibold text-[#636366] dark:text-[#98989D]">
                        {TIME_OF_DAY_LABELS[group.time]}
                      </h2>
                      <span className="text-[12px] tabular-nums text-[#8E8E93] dark:text-[#636366]">
                        {doneInGroup} of {group.items.length}
                      </span>
                    </div>
                    <div className="overflow-hidden rounded-2xl bg-white py-1 dark:bg-[#1C1C1E]">
                      {group.items.map((habit) => (
                        <HabitRow
                          key={habit.id}
                          habit={habit}
                          value={getHabitValue(logs, selectedDate, habit.id)}
                          streak={getCurrentStreak(habit, logs, todayKey)}
                          isCompleted={isHabitCompletedOn(habit, logs, selectedDate)}
                          isCollapsing={deletingHabitId === habit.id}
                          onToggle={() => onToggleHabit(habit.id, selectedDate)}
                          onStep={(delta) => onStepHabit(habit.id, selectedDate, delta)}
                          onOpenDetail={() => onOpenDetail(habit)}
                        />
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>

        {/* Right secondary column */}
        <aside className="space-y-5 lg:col-span-4">
          {/* Last 7 days momentum card */}
          <section
            aria-label="Past 7 days"
            className="rounded-2xl bg-white p-5 dark:bg-[#1C1C1E]"
          >
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="text-[15px] font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]">
                Past 7 days
              </h2>
              <span className="text-[12px] tabular-nums text-[#636366] dark:text-[#98989D]">
                {overallStreak} day streak
              </span>
            </div>
            <div className="grid grid-cols-7 items-end gap-2 h-28">
              {last7.map((key) => {
                const s = getDaySummary(habits, logs, key);
                const progressPct = Math.round(s.progressRatio * 100);
                const hPct = Math.max(8, progressPct);
                const dayLetter = parseDateKey(key).toLocaleDateString('en-US', {
                  weekday: 'narrow',
                });
                const active = key === selectedDate;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onSelectDate(key)}
                    aria-label={`${formatShortDate(key)}: ${progressPct}% progress, ${s.completedCount} of ${s.scheduledCount} completed`}
                    className="flex h-full flex-col items-center justify-end gap-2 active:scale-95"
                  >
                    <div className="flex w-full flex-1 items-end justify-center">
                      <div
                        className={`w-full max-w-[20px] rounded-md transition-all duration-200 ${
                          s.completionPct === 100
                            ? 'bg-[#28A745] dark:bg-[#30D158]'
                            : s.progressRatio > 0
                              ? 'bg-[#007AFF] dark:bg-[#0A84FF]'
                              : 'bg-[#E5E5EA] dark:bg-[#2C2C2E]'
                        } ${active ? 'opacity-100' : 'opacity-60 hover:opacity-90'}`}
                        style={{ height: `${hPct}%` }}
                      />
                    </div>
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-md text-[11px] font-semibold transition-colors ${
                        active
                          ? 'border border-[#1C1C1E] bg-[#1C1C1E] text-white dark:border-white dark:bg-[#F5F5F7] dark:text-[#1C1C1E]'
                          : 'text-[#636366] dark:text-[#98989D]'
                      }`}
                    >
                      {dayLetter}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Top active streaks (spacing over dividers) */}
          {topStreaks.length > 0 ? (
            <section
              aria-label="Active streaks"
              className="rounded-2xl bg-white p-5 dark:bg-[#1C1C1E]"
            >
              <h2 className="mb-3 text-[15px] font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]">
                Active streaks
              </h2>
              <div className="space-y-1">
                {topStreaks.map(({ habit, streak }) => {
                  const token = HABIT_COLORS[habit.color];
                  return (
                    <button
                      key={habit.id}
                      type="button"
                      onClick={() => onOpenDetail(habit)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-[#F7F7FA] active:scale-[0.99] dark:hover:bg-[#242426]"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: token.hex }}
                          aria-hidden="true"
                        />
                        <span className="truncate text-[14px] font-medium text-[#1C1C1E] dark:text-[#F5F5F7]">
                          {habit.title}
                        </span>
                      </span>
                      <span className="shrink-0 text-[13px] font-semibold tabular-nums text-[#636366] dark:text-[#AEAEB2]">
                        {streak}d
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
