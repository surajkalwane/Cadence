import { Pencil, X } from 'lucide-react';
import { useEffect } from 'react';
import {
  DAY_SHORT_LABELS,
  HABIT_COLORS,
  TIME_OF_DAY_LABELS,
  type Habit,
  type HabitLogs,
} from '../types/habit';
import { addDays, formatShortDate, parseDateKey } from '../utils/dates';
import {
  getBestStreak,
  getCompletionRate,
  getCurrentStreak,
  getHabitProgressOn,
  isHabitScheduledOn,
} from '../utils/habits';

interface HabitDetailSheetProps {
  habit: Habit | null;
  logs: HabitLogs;
  todayKey: string;
  onClose: () => void;
  onEdit: (habit: Habit) => void;
  onToggleDate: (habitId: string, dateKey: string) => void;
}

export function HabitDetailSheet({
  habit,
  logs,
  todayKey,
  onClose,
  onEdit,
  onToggleDate,
}: HabitDetailSheetProps) {
  useEffect(() => {
    if (!habit) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [habit, onClose]);

  if (!habit) return null;

  const token = HABIT_COLORS[habit.color];
  const currentStreak = getCurrentStreak(habit, logs, todayKey);
  const bestStreak = getBestStreak(habit, logs, todayKey);
  const rate30 = getCompletionRate(habit, logs, todayKey, 30);
  const recentDays = Array.from({ length: 28 }, (_, i) => addDays(todayKey, i - 27));

  const scheduleSummary =
    habit.scheduledDays.length === 7
      ? 'Every day'
      : habit.scheduledDays.map((d) => DAY_SHORT_LABELS[d]).join(', ');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-detail-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white shadow-2xl dark:bg-[#1C1C1E] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
          <span className="h-1.5 w-10 rounded-full bg-[#D1D1D6] dark:bg-[#3A3A3C]" />
        </div>

        <div className="flex items-start justify-between gap-3 border-b border-black/[0.06] px-5 py-4 dark:border-white/[0.08]">
          <div className="min-w-0">
            <h2
              id="habit-detail-title"
              className="text-[20px] font-bold text-[#1C1C1E] dark:text-[#F5F5F7]"
            >
              {habit.title}
            </h2>
            <p className="mt-0.5 text-[12px] font-medium text-[#636366] dark:text-[#98989D]">
              {TIME_OF_DAY_LABELS[habit.timeOfDay]} · {scheduleSummary}
            </p>
            {habit.note ? (
              <p className="mt-1 text-[13px] text-[#636366] dark:text-[#AEAEB2]">
                {habit.note}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#636366] hover:bg-[#F2F2F7] dark:text-[#AEAEB2] dark:hover:bg-[#2C2C2E]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 p-5 pb-safe-modal">
          {/* Stat strip */}
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-[#F2F2F7] p-3.5 dark:bg-[#2C2C2E]">
              <p className="text-[22px] font-bold tabular-nums text-[#1C1C1E] dark:text-[#F5F5F7]">
                {currentStreak}
              </p>
              <p className="mt-0.5 text-[12px] text-[#636366] dark:text-[#98989D]">
                Current streak
              </p>
            </div>
            <div className="rounded-2xl bg-[#F2F2F7] p-3.5 dark:bg-[#2C2C2E]">
              <p className="text-[22px] font-bold tabular-nums text-[#1C1C1E] dark:text-[#F5F5F7]">
                {bestStreak}
              </p>
              <p className="mt-0.5 text-[12px] text-[#636366] dark:text-[#98989D]">
                Best streak
              </p>
            </div>
            <div className="rounded-2xl bg-[#F2F2F7] p-3.5 dark:bg-[#2C2C2E]">
              <p className="text-[22px] font-bold tabular-nums text-[#1C1C1E] dark:text-[#F5F5F7]">
                {rate30}%
              </p>
              <p className="mt-0.5 text-[12px] text-[#636366] dark:text-[#98989D]">
                30-day rate
              </p>
            </div>
          </div>

          {/* 28-day interactive mini heatmap */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="text-[14px] font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]">
                Last 28 days
              </h3>
              <span className="text-[12px] text-[#636366] dark:text-[#98989D]">
                Tap a day to toggle
              </span>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {recentDays.map((dateKey) => {
                const scheduled = isHabitScheduledOn(habit, dateKey);
                const progress = getHabitProgressOn(habit, logs, dateKey);
                const isToday = dateKey === todayKey;
                const d = parseDateKey(dateKey).getDate();

                return (
                  <button
                    key={dateKey}
                    type="button"
                    onClick={() => onToggleDate(habit.id, dateKey)}
                    aria-label={`${formatShortDate(dateKey)}: ${Math.round(progress * 100)}%`}
                    className={`flex aspect-square items-center justify-center rounded-xl text-[12px] font-semibold tabular-nums transition-transform active:scale-90 ${
                      isToday ? 'ring-2 ring-[#1C1C1E] dark:ring-[#F5F5F7]' : ''
                    } ${
                      !scheduled
                        ? 'opacity-30 bg-[#F2F2F7] text-[#8E8E93] dark:bg-[#2C2C2E]'
                        : progress === 0
                          ? 'bg-[#F2F2F7] text-[#636366] dark:bg-[#2C2C2E] dark:text-[#AEAEB2]'
                          : 'text-white'
                    }`}
                    style={
                      scheduled && progress > 0
                        ? {
                            backgroundColor: token.hex,
                            opacity: Math.max(0.4, progress),
                          }
                        : undefined
                    }
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(habit);
            }}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#007AFF] px-4 text-[15px] font-semibold text-white transition-colors hover:bg-[#0066D6] dark:bg-[#0A84FF]"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Edit habit
          </button>
        </div>
      </div>
    </div>
  );
}
