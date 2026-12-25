import { DAY_SHORT_LABELS, type Habit, type HabitLogs } from '../types/habit';
import { getDayOfWeek, getWeekDates, parseDateKey } from '../utils/dates';
import { getDaySummary } from '../utils/habits';

interface WeekStripProps {
  selectedDate: string;
  todayKey: string;
  weekStartsOn: 0 | 1;
  habits: Habit[];
  logs: HabitLogs;
  onSelectDate: (dateKey: string) => void;
}

export function WeekStrip({
  selectedDate,
  todayKey,
  weekStartsOn,
  habits,
  logs,
  onSelectDate,
}: WeekStripProps) {
  const days = getWeekDates(selectedDate, weekStartsOn);

  return (
    <div
      className="grid grid-cols-7 gap-1.5"
      role="tablist"
      aria-label="Days of the week"
    >
      {days.map((dateKey) => {
        const d = parseDateKey(dateKey);
        const dayNum = d.getDate();
        const dow = getDayOfWeek(dateKey);
        const label = DAY_SHORT_LABELS[dow].slice(0, 1);
        const isSelected = dateKey === selectedDate;
        const isToday = dateKey === todayKey;
        const isFuture = dateKey > todayKey;
        const summary = getDaySummary(habits, logs, dateKey);

        const r = 13;
        const circ = 2 * Math.PI * r;
        const offset = circ * (1 - Math.max(0, Math.min(1, summary.progressRatio)));

        return (
          <button
            key={dateKey}
            type="button"
            role="tab"
            aria-selected={isSelected}
            disabled={isFuture}
            title={isFuture ? 'Future date — available when that day arrives' : undefined}
            aria-label={`${DAY_SHORT_LABELS[dow]} ${dayNum}${isToday ? ', today' : ''}${isFuture ? ', future date' : `, ${summary.completedCount} of ${summary.scheduledCount} completed`}`}
            onClick={() => onSelectDate(dateKey)}
            className={`flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-xl border-2 py-2 transition-all active:scale-95 ${
              isSelected
                ? 'border-[#0055D4] bg-[#007AFF] text-white dark:border-[#82BFFF] dark:bg-[#0A84FF]'
                : isFuture
                  ? 'border-transparent opacity-35 text-[#8E8E93] dark:text-[#636366] cursor-not-allowed'
                  : 'border-transparent bg-white text-[#1C1C1E] hover:bg-[#E5E5EA] dark:bg-[#1C1C1E] dark:text-[#F5F5F7] dark:hover:bg-[#2C2C2E]'
            }`}
          >
            <span
              className={`text-[11px] font-medium ${
                isSelected ? 'text-white/85' : 'text-[#636366] dark:text-[#98989D]'
              }`}
            >
              {label}
            </span>
            <span className="relative flex h-8 w-8 items-center justify-center">
              {!isFuture && summary.scheduledCount > 0 ? (
                <svg
                  width="32"
                  height="32"
                  viewBox="0 0 32 32"
                  className="absolute -rotate-90"
                  aria-hidden="true"
                >
                  <circle
                    cx="16"
                    cy="16"
                    r={r}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    className={
                      isSelected
                        ? 'text-white/25'
                        : 'text-[#E5E5EA] dark:text-[#2C2C2E]'
                    }
                  />
                  {summary.progressRatio > 0 ? (
                    <circle
                      cx="16"
                      cy="16"
                      r={r}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeDasharray={circ}
                      strokeDashoffset={offset}
                      className={
                        isSelected
                          ? 'text-white'
                          : summary.completionPct === 100
                            ? 'text-[#28A745] dark:text-[#30D158]'
                            : 'text-[#007AFF] dark:text-[#0A84FF]'
                      }
                    />
                  ) : null}
                </svg>
              ) : null}
              <span
                className={`text-[13px] tabular-nums ${
                  isSelected || isToday ? 'font-bold' : 'font-semibold'
                }`}
              >
                {dayNum}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
