import { ChevronRight, Minus, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { HABIT_COLORS, type Habit } from '../types/habit';

interface HabitRowProps {
  habit: Habit;
  value: number;
  streak: number;
  isCompleted: boolean;
  isCollapsing?: boolean;
  onToggle: () => void;
  onStep: (delta: number) => void;
  onOpenDetail: () => void;
}

export function HabitRow({
  habit,
  value,
  streak,
  isCompleted,
  isCollapsing = false,
  onToggle,
  onStep,
  onOpenDetail,
}: HabitRowProps) {
  const token = HABIT_COLORS[habit.color];
  const target = habit.kind === 'boolean' ? 1 : Math.max(1, habit.target);
  const progress = Math.max(0, Math.min(1, value / target));
  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const prevCompleted = useRef(isCompleted);
  const [burstKey, setBurstKey] = useState(0);
  const [bumpKey, setBumpKey] = useState(0);

  useEffect(() => {
    if (!prevCompleted.current && isCompleted) {
      setBurstKey((k) => k + 1);
    }
    prevCompleted.current = isCompleted;
  }, [isCompleted]);

  const handleStepClick = (delta: number) => {
    setBumpKey((k) => k + 1);
    onStep(delta);
  };

  return (
    <div
      className={`flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-[#F7F7FA] dark:hover:bg-[#242426] ${
        isCollapsing ? 'cadence-row-collapse' : ''
      }`}
    >
      {/* Tactile completion circle with ripple burst and stroke-drawn check */}
      <button
        type="button"
        onClick={onToggle}
        aria-label={
          isCompleted ? `Mark ${habit.title} incomplete` : `Complete ${habit.title}`
        }
        aria-pressed={isCompleted}
        className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-transform active:scale-90"
      >
        {burstKey > 0 ? (
          <span
            key={burstKey}
            aria-hidden="true"
            className="pointer-events-none absolute inset-1 rounded-full border-2 animate-cadence-burst"
            style={{ borderColor: token.hex }}
          />
        ) : null}

        {habit.kind === 'measurable' && !isCompleted ? (
          <svg
            width="36"
            height="36"
            viewBox="0 0 36 36"
            className="absolute -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="18"
              cy="18"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              className="text-[#E5E5EA] dark:text-[#3A3A3C]"
            />
            <circle
              cx="18"
              cy="18"
              r={radius}
              fill="none"
              stroke={token.hex}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-200 ease-out"
            />
          </svg>
        ) : null}

        <span
          className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition-colors duration-150 ${
            isCompleted ? 'border-transparent text-white animate-cadence-pop' : ''
          }`}
          style={{
            backgroundColor: isCompleted ? token.hex : 'transparent',
            borderColor: isCompleted
              ? token.hex
              : habit.kind === 'measurable'
                ? 'transparent'
                : token.hex,
          }}
        >
          {isCompleted ? (
            <svg
              viewBox="0 0 24 24"
              className="h-4.5 w-4.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 13l4.5 4.5L19 7" className="animate-cadence-check-draw" />
            </svg>
          ) : habit.kind === 'measurable' ? (
            <span
              key={bumpKey}
              className={`text-[11px] font-semibold tabular-nums ${bumpKey > 0 ? 'animate-cadence-bump' : ''}`}
              style={{ color: token.hex }}
            >
              {Math.round(progress * 100)}
            </span>
          ) : null}
        </span>
      </button>

      {/* Main habit label opening detail sheet */}
      <button
        type="button"
        onClick={onOpenDetail}
        className="flex min-w-0 flex-1 flex-col items-start text-left py-1 rounded-lg group"
        aria-label={`View details for ${habit.title}`}
      >
        <span
          className={`w-full truncate text-[15px] font-semibold leading-snug transition-colors ${
            isCompleted
              ? 'text-[#6E6E73] dark:text-[#98989D] line-through decoration-[#C7C7CC] dark:decoration-[#48484A]'
              : 'text-[#1C1C1E] dark:text-[#F5F5F7]'
          }`}
        >
          {habit.title}
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[12px] text-[#636366] dark:text-[#98989D] tabular-nums">
          {habit.kind === 'measurable' ? (
            <span>
              {value} / {target} {habit.unit ?? ''}
            </span>
          ) : (
            <span>{isCompleted ? 'Done' : 'Not yet'}</span>
          )}
          {streak > 0 ? (
            <>
              <span aria-hidden="true">·</span>
              <span>
                {streak} day{streak === 1 ? '' : 's'} streak
              </span>
            </>
          ) : null}
        </span>
      </button>

      {/* Right control: inline stepper for measurable habits, subtle animated chevron for binary */}
      {habit.kind === 'measurable' ? (
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => handleStepClick(-1)}
            disabled={value <= 0}
            aria-label={value <= 0 ? `Decrease ${habit.title} (already at 0)` : `Decrease ${habit.title}`}
            title={value <= 0 ? 'Already at 0' : `Decrease ${habit.title}`}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F2F2F7] text-[#1C1C1E] transition-transform duration-150 hover:bg-[#E5E5EA] active:scale-85 disabled:cursor-not-allowed disabled:opacity-35 dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:hover:bg-[#3A3A3C]"
          >
            <Minus className="h-4 w-4 stroke-[2.2]" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => handleStepClick(1)}
            aria-label={`Increase ${habit.title}`}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F2F2F7] text-[#1C1C1E] transition-transform duration-150 hover:bg-[#E5E5EA] active:scale-85 dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:hover:bg-[#3A3A3C]"
          >
            <Plus className="h-4 w-4 stroke-[2.2]" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={onOpenDetail}
          aria-label={`Open ${habit.title} details`}
          className="flex h-10 w-9 shrink-0 items-center justify-center rounded-full text-[#AEAEB2] transition-all duration-150 hover:translate-x-0.5 hover:text-[#636366] active:scale-90 dark:text-[#636366] dark:hover:text-[#AEAEB2]"
        >
          <ChevronRight className="h-4.5 w-4.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
