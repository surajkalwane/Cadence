import { Check, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  DAY_SHORT_LABELS,
  HABIT_COLORS,
  type Habit,
  type HabitLogs,
} from '../types/habit';
import {
  formatMonthYear,
  formatReadableDate,
  getMonthMatrix,
  parseDateKey,
} from '../utils/dates';
import {
  getDaySummary,
  getHabitProgressOn,
  getHabitValue,
  isHabitCompletedOn,
  isHabitScheduledOn,
} from '../utils/habits';

interface CalendarViewProps {
  habits: Habit[];
  logs: HabitLogs;
  todayKey: string;
  weekStartsOn: 0 | 1;
  onToggleHabit: (habitId: string, dateKey: string) => void;
}

export function CalendarView({
  habits,
  logs,
  todayKey,
  weekStartsOn,
  onToggleHabit,
}: CalendarViewProps) {
  const initialDate = parseDateKey(todayKey);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [selectedDay, setSelectedDay] = useState(todayKey);
  const [habitFilter, setHabitFilter] = useState<string>('all');

  const weeks = useMemo(
    () => getMonthMatrix(viewYear, viewMonth, weekStartsOn),
    [viewYear, viewMonth, weekStartsOn],
  );

  const dayHeaders = useMemo(() => {
    return weekStartsOn === 1
      ? [1, 2, 3, 4, 5, 6, 0].map((d) => DAY_SHORT_LABELS[d].slice(0, 2))
      : [0, 1, 2, 3, 4, 5, 6].map((d) => DAY_SHORT_LABELS[d].slice(0, 2));
  }, [weekStartsOn]);

  const filteredHabit = useMemo(
    () => (habitFilter === 'all' ? null : habits.find((h) => h.id === habitFilter) ?? null),
    [habitFilter, habits],
  );

  const monthStats = useMemo(() => {
    let scheduledDays = 0;
    let perfectDays = 0;
    let completedCount = 0;
    let scheduledCount = 0;
    for (const row of weeks) {
      for (const dateKey of row) {
        if (!dateKey || dateKey > todayKey) continue;
        if (filteredHabit) {
          if (isHabitScheduledOn(filteredHabit, dateKey)) {
            scheduledCount += 1;
            if (isHabitCompletedOn(filteredHabit, logs, dateKey)) {
              completedCount += 1;
              perfectDays += 1;
            }
          }
        } else {
          const s = getDaySummary(habits, logs, dateKey);
          if (s.scheduledCount > 0) {
            scheduledDays += 1;
            scheduledCount += s.scheduledCount;
            completedCount += s.completedCount;
            if (s.completedCount === s.scheduledCount) perfectDays += 1;
          }
        }
      }
    }
    const rate = scheduledCount > 0 ? Math.round((completedCount / scheduledCount) * 100) : 0;
    return { perfectDays, rate, completedCount, scheduledCount, scheduledDays };
  }, [weeks, todayKey, filteredHabit, habits, logs]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const accentHex = filteredHabit ? HABIT_COLORS[filteredHabit.color].hex : '#007AFF';
  const dayHabits = habits.filter((h) => isHabitScheduledOn(h, selectedDay));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[28px] font-bold text-[#1C1C1E] dark:text-[#F5F5F7] sm:text-[32px]">
          Calendar
        </h1>

        <label className="relative flex items-center text-[13px] text-[#636366] dark:text-[#98989D]">
          <span className="sr-only">Filter calendar by habit</span>
          <select
            value={habitFilter}
            onChange={(e) => setHabitFilter(e.target.value)}
            className="min-h-[42px] appearance-none rounded-xl border border-black/[0.08] bg-white pl-3.5 pr-9 text-[14px] font-medium text-[#1C1C1E] focus:outline-none dark:border-white/[0.1] dark:bg-[#1C1C1E] dark:text-[#F5F5F7]"
          >
            <option value="all">All habits</option>
            {habits.map((h) => (
              <option key={h.id} value={h.id}>
                {h.title}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 h-4 w-4 text-[#8E8E93]"
            aria-hidden="true"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Monthly heatmap card */}
        <section className="rounded-2xl bg-white p-5 sm:p-6 dark:bg-[#1C1C1E] lg:col-span-7">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-[18px] font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]">
              {formatMonthYear(viewYear, viewMonth)}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="Previous month"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F2F2F7] text-[#1C1C1E] hover:bg-[#E5E5EA] active:scale-95 dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:hover:bg-[#3A3A3C]"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goNextMonth}
                aria-label="Next month"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F2F2F7] text-[#1C1C1E] hover:bg-[#E5E5EA] active:scale-95 dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:hover:bg-[#3A3A3C]"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="mb-2 grid grid-cols-7 gap-1.5 text-center">
            {dayHeaders.map((label) => (
              <span
                key={label}
                className="text-[11px] font-semibold text-[#8E8E93] dark:text-[#636366]"
              >
                {label}
              </span>
            ))}
          </div>

          <div className="space-y-1.5">
            {weeks.map((week, wi) => (
              <div key={wi} className="grid grid-cols-7 gap-1.5">
                {week.map((dateKey, di) => {
                  if (!dateKey) {
                    return <div key={`empty-${wi}-${di}`} className="aspect-square" />;
                  }
                  const isFuture = dateKey > todayKey;
                  const isSelected = dateKey === selectedDay;
                  const isToday = dateKey === todayKey;
                  const dayNum = parseDateKey(dateKey).getDate();

                  const ratio = filteredHabit
                    ? getHabitProgressOn(filteredHabit, logs, dateKey)
                    : getDaySummary(habits, logs, dateKey).progressRatio;
                  const hasSchedule = filteredHabit
                    ? isHabitScheduledOn(filteredHabit, dateKey)
                    : getDaySummary(habits, logs, dateKey).scheduledCount > 0;

                  const filled = !isFuture && hasSchedule && ratio > 0;

                  return (
                    <button
                      key={dateKey}
                      type="button"
                      disabled={isFuture}
                      title={isFuture ? 'Future date — available when that day arrives' : undefined}
                      onClick={() => setSelectedDay(dateKey)}
                      aria-label={`${formatReadableDate(dateKey)}${isFuture ? ' (future date)' : `: ${Math.round(ratio * 100)}%`}`}
                      aria-pressed={isSelected}
                      className={`flex aspect-square items-center justify-center rounded-xl text-[13px] font-semibold tabular-nums transition-transform active:scale-95 ${
                        isSelected
                          ? 'ring-2 ring-[#1C1C1E] ring-offset-1 dark:ring-white dark:ring-offset-[#1C1C1E]'
                          : ''
                      } ${
                        isFuture
                          ? 'text-[#C7C7CC] dark:text-[#3A3A3C] cursor-not-allowed'
                          : filled
                            ? 'text-white'
                            : isToday
                              ? 'bg-[#E5E5EA] text-[#1C1C1E] dark:bg-[#3A3A3C] dark:text-white'
                              : 'bg-[#F2F2F7] text-[#3A3A3C] hover:bg-[#E5E5EA] dark:bg-[#2C2C2E] dark:text-[#AEAEB2]'
                      }`}
                      style={
                        filled
                          ? {
                              backgroundColor: accentHex,
                              opacity: ratio >= 1 ? 1 : Math.max(0.35, ratio * 0.85),
                            }
                          : undefined
                      }
                    >
                      {dayNum}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 pt-3 text-[13px] text-[#636366] dark:text-[#98989D] tabular-nums">
            <span>
              {monthStats.rate}% completion · {monthStats.perfectDays}{' '}
              {filteredHabit ? 'completed' : 'perfect'} days
            </span>
            <span>
              {monthStats.completedCount} / {monthStats.scheduledCount} check-ins
            </span>
          </div>
          <p className="mt-1.5 text-[12px] text-[#8E8E93] dark:text-[#636366]">
            Faded future dates stay locked until that day arrives.
          </p>
        </section>

        {/* Selected day check-in panel (clean spacing, no divider scatter) */}
        <section className="rounded-2xl bg-white p-5 sm:p-6 dark:bg-[#1C1C1E] lg:col-span-5">
          <h2 className="text-[18px] font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]">
            {formatReadableDate(selectedDay)}
          </h2>

          {dayHabits.length === 0 ? (
            <p className="mt-4 text-[14px] text-[#636366] dark:text-[#98989D]">
              No habits scheduled on this date.
            </p>
          ) : (
            <div className="mt-4 space-y-1.5">
              {dayHabits.map((habit) => {
                const done = isHabitCompletedOn(habit, logs, selectedDay);
                const val = getHabitValue(logs, selectedDay, habit.id);
                const token = HABIT_COLORS[habit.color];
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => onToggleHabit(habit.id, selectedDay)}
                    aria-pressed={done}
                    className="flex min-h-[54px] w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-[#F7F7FA] active:scale-[0.99] dark:hover:bg-[#242426]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-medium text-[#1C1C1E] dark:text-[#F5F5F7]">
                        {habit.title}
                      </p>
                      <p className="text-[12px] tabular-nums text-[#636366] dark:text-[#98989D]">
                        {habit.kind === 'measurable'
                          ? `${val} / ${habit.target} ${habit.unit ?? ''}`
                          : done
                            ? 'Completed'
                            : 'Tap to mark done'}
                      </p>
                    </div>
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors"
                      style={{
                        borderColor: token.hex,
                        backgroundColor: done ? token.hex : 'transparent',
                      }}
                    >
                      {done ? <Check className="h-4 w-4 text-white stroke-[2.75]" aria-hidden="true" /> : null}
                    </span>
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
