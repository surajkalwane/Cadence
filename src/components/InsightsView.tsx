import { useMemo } from 'react';
import { CountUpNumber } from './CountUpNumber';
import { DAY_SHORT_LABELS, HABIT_COLORS, type Habit, type HabitLogs } from '../types/habit';
import { getLastNDays, parseDateKey } from '../utils/dates';
import {
  getBestStreak,
  getCompletionRate,
  getCurrentStreak,
  getDaySummary,
  getMostConsistentWeekday,
  getOverallRate,
  getTotalCheckIns,
} from '../utils/habits';

interface InsightsViewProps {
  habits: Habit[];
  logs: HabitLogs;
  todayKey: string;
  onOpenDetail: (habit: Habit) => void;
}

export function InsightsView({ habits, logs, todayKey, onOpenDetail }: InsightsViewProps) {
  const rate7 = useMemo(() => getOverallRate(habits, logs, todayKey, 7), [habits, logs, todayKey]);
  const rate30 = useMemo(() => getOverallRate(habits, logs, todayKey, 30), [habits, logs, todayKey]);
  const totalCheckIns = useMemo(() => getTotalCheckIns(habits, logs), [habits, logs]);
  const bestOverallStreak = useMemo(
    () => habits.reduce((max, h) => Math.max(max, getBestStreak(h, logs, todayKey)), 0),
    [habits, logs, todayKey],
  );
  const strongestDay = useMemo(
    () => getMostConsistentWeekday(habits, logs, todayKey, 30),
    [habits, logs, todayKey],
  );

  const last14 = useMemo(() => getLastNDays(todayKey, 14), [todayKey]);

  const weekdayAverages = useMemo(() => {
    const buckets = Array.from({ length: 7 }, () => ({ scheduled: 0, completed: 0 }));
    for (const key of getLastNDays(todayKey, 30)) {
      const dow = parseDateKey(key).getDay();
      const s = getDaySummary(habits, logs, key);
      buckets[dow].scheduled += s.scheduledCount;
      buckets[dow].completed += s.completedCount;
    }
    return [1, 2, 3, 4, 5, 6, 0].map((dow) => {
      const b = buckets[dow];
      const rate = b.scheduled > 0 ? Math.round((b.completed / b.scheduled) * 100) : 0;
      return { dow, label: DAY_SHORT_LABELS[dow], rate };
    });
  }, [habits, logs, todayKey]);

  const breakdown = useMemo(() => {
    return habits
      .map((habit) => ({
        habit,
        rate: getCompletionRate(habit, logs, todayKey, 30),
        currentStreak: getCurrentStreak(habit, logs, todayKey),
        bestStreak: getBestStreak(habit, logs, todayKey),
      }))
      .sort((a, b) => b.rate - a.rate);
  }, [habits, logs, todayKey]);

  return (
    <div className="space-y-6">
      <h1 className="text-[28px] font-bold text-[#1C1C1E] dark:text-[#F5F5F7] sm:text-[32px]">
        Insights
      </h1>

      {/* 4 clean summary stats with gentle count-up numbers (Rule B7) */}
      <section
        aria-label="Key habit statistics"
        className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
      >
        <div className="rounded-2xl bg-white p-5 dark:bg-[#1C1C1E]">
          <p className="text-[13px] font-medium text-[#636366] dark:text-[#98989D]">
            Last 7 days
          </p>
          <p className="mt-2 text-[30px] font-bold tabular-nums text-[#1C1C1E] dark:text-[#F5F5F7]">
            <CountUpNumber value={rate7} suffix="%" />
          </p>
        </div>
        <div className="rounded-2xl bg-white p-5 dark:bg-[#1C1C1E]">
          <p className="text-[13px] font-medium text-[#636366] dark:text-[#98989D]">
            Last 30 days
          </p>
          <p className="mt-2 text-[30px] font-bold tabular-nums text-[#1C1C1E] dark:text-[#F5F5F7]">
            <CountUpNumber value={rate30} suffix="%" />
          </p>
        </div>
        <div className="rounded-2xl bg-white p-5 dark:bg-[#1C1C1E]">
          <p className="text-[13px] font-medium text-[#636366] dark:text-[#98989D]">
            Best streak
          </p>
          <p className="mt-2 text-[30px] font-bold tabular-nums text-[#1C1C1E] dark:text-[#F5F5F7]">
            <CountUpNumber value={bestOverallStreak} />
            <span className="ml-1 text-[15px] font-medium text-[#8E8E93]">days</span>
          </p>
        </div>
        <div className="rounded-2xl bg-white p-5 dark:bg-[#1C1C1E]">
          <p className="text-[13px] font-medium text-[#636366] dark:text-[#98989D]">
            Total check-ins
          </p>
          <p className="mt-2 text-[30px] font-bold tabular-nums text-[#1C1C1E] dark:text-[#F5F5F7]">
            <CountUpNumber value={totalCheckIns} />
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="space-y-6 lg:col-span-7">
          {/* 14-day rhythm bar chart */}
          <section className="rounded-2xl bg-white p-5 sm:p-6 dark:bg-[#1C1C1E]">
            <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-[17px] font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]">
                Two-week rhythm
              </h2>
              {strongestDay ? (
                <p className="text-[13px] text-[#636366] dark:text-[#98989D]">
                  Strongest day: {DAY_SHORT_LABELS[strongestDay.dayIndex]} ({strongestDay.rate}%)
                </p>
              ) : null}
            </div>

            <div
              className="grid h-44 items-end gap-1.5 sm:gap-2.5"
              style={{ gridTemplateColumns: `repeat(${last14.length}, minmax(0, 1fr))` }}
              role="img"
              aria-label="Bar chart showing daily habit completion percentages over the past 14 days"
            >
              {last14.map((key) => {
                const s = getDaySummary(habits, logs, key);
                const pct = s.completionPct;
                const d = parseDateKey(key);
                const isToday = key === todayKey;
                return (
                  <div key={key} className="flex h-full flex-col items-center justify-end gap-2">
                    <div className="flex w-full flex-1 items-end justify-center">
                      <div
                        title={`${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}: ${pct}%`}
                        className={`w-full max-w-[26px] rounded-t-md transition-all duration-300 ${
                          pct === 100
                            ? 'bg-[#28A745] dark:bg-[#30D158]'
                            : pct > 0
                              ? 'bg-[#007AFF] dark:bg-[#0A84FF]'
                              : 'bg-[#E5E5EA] dark:bg-[#2C2C2E]'
                        }`}
                        style={{ height: `${Math.max(6, pct)}%` }}
                      />
                    </div>
                    <span
                      className={`text-[10px] sm:text-[11px] tabular-nums ${
                        isToday
                          ? 'font-bold text-[#1C1C1E] dark:text-white'
                          : 'text-[#8E8E93] dark:text-[#636366]'
                      }`}
                    >
                      {d.getDate()}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Day-of-week average consistency */}
          <section className="rounded-2xl bg-white p-5 sm:p-6 dark:bg-[#1C1C1E]">
            <h2 className="mb-4 text-[17px] font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]">
              Weekday average
            </h2>
            <div className="space-y-3">
              {weekdayAverages.map((item) => {
                const isStrongest = strongestDay?.dayIndex === item.dow;
                return (
                  <div key={item.dow} className="flex items-center gap-3">
                    <span className="w-9 shrink-0 text-[13px] font-medium text-[#636366] dark:text-[#98989D]">
                      {item.label}
                    </span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E]">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isStrongest
                            ? 'bg-[#28A745] dark:bg-[#30D158]'
                            : 'bg-[#007AFF] dark:bg-[#0A84FF]'
                        }`}
                        style={{ width: `${item.rate}%` }}
                      />
                    </div>
                    <span className="w-10 shrink-0 text-right text-[13px] font-semibold tabular-nums text-[#1C1C1E] dark:text-[#F5F5F7]">
                      {item.rate}%
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Per-habit breakdown */}
        <section className="rounded-2xl bg-white p-5 sm:p-6 dark:bg-[#1C1C1E] lg:col-span-5">
          <h2 className="mb-4 text-[17px] font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]">
            By habit
          </h2>
          {breakdown.length === 0 ? (
            <p className="text-[14px] text-[#636366] dark:text-[#98989D]">
              Add a habit to see your personal consistency breakdown.
            </p>
          ) : (
            <div className="space-y-4">
              {breakdown.map(({ habit, rate, currentStreak, bestStreak }) => {
                const token = HABIT_COLORS[habit.color];
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => onOpenDetail(habit)}
                    className="block w-full text-left transition-opacity hover:opacity-80 active:scale-[0.99]"
                  >
                    <div className="mb-1.5 flex items-baseline justify-between gap-2">
                      <span className="truncate text-[14px] font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]">
                        {habit.title}
                      </span>
                      <span className="shrink-0 text-[13px] font-semibold tabular-nums text-[#1C1C1E] dark:text-[#F5F5F7]">
                        {rate}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${rate}%`, backgroundColor: token.hex }}
                      />
                    </div>
                    <p className="mt-1 text-[12px] tabular-nums text-[#636366] dark:text-[#98989D]">
                      Current {currentStreak}d · Best {bestStreak}d
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
