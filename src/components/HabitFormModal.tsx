import { Check, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { QUICK_TEMPLATES } from '../data/seed';
import {
  DAY_INITIAL_LABELS,
  DAY_SHORT_LABELS,
  HABIT_COLORS,
  TIME_OF_DAY_LABELS,
  type Habit,
  type HabitColorId,
  type HabitKind,
  type TimeOfDay,
} from '../types/habit';
import { getTodayKey } from '../utils/dates';

interface HabitFormModalProps {
  isOpen: boolean;
  editingHabit: Habit | null;
  onClose: () => void;
  onSave: (habit: Habit) => void;
  onDelete?: (habitId: string) => void;
}

const COLOR_LIST: HabitColorId[] = ['blue', 'green', 'indigo', 'orange', 'rose', 'teal'];
const TIME_LIST: TimeOfDay[] = ['morning', 'afternoon', 'evening', 'anytime'];

export function HabitFormModal({
  isOpen,
  editingHabit,
  onClose,
  onSave,
  onDelete,
}: HabitFormModalProps) {
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [kind, setKind] = useState<HabitKind>('boolean');
  const [target, setTarget] = useState('8');
  const [unit, setUnit] = useState('glasses');
  const [step, setStep] = useState('1');
  const [color, setColor] = useState<HabitColorId>('blue');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('morning');
  const [scheduledDays, setScheduledDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingHabit) {
      setTitle(editingHabit.title);
      setNote(editingHabit.note ?? '');
      setKind(editingHabit.kind);
      setTarget(String(editingHabit.target));
      setUnit(editingHabit.unit ?? '');
      setStep(String(editingHabit.step ?? 1));
      setColor(editingHabit.color);
      setTimeOfDay(editingHabit.timeOfDay);
      setScheduledDays([...editingHabit.scheduledDays]);
    } else {
      setTitle('');
      setNote('');
      setKind('boolean');
      setTarget('8');
      setUnit('glasses');
      setStep('1');
      setColor('blue');
      setTimeOfDay('morning');
      setScheduledDays([0, 1, 2, 3, 4, 5, 6]);
    }
    setError('');
    setConfirmDelete(false);
  }, [isOpen, editingHabit]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const titleIsValid = title.trim().length >= 2;
  const targetNum = Number(target);
  const targetIsValid = Number.isFinite(targetNum) && targetNum >= 1;

  const toggleDay = (day: number) => {
    setScheduledDays((prev) => {
      if (prev.includes(day)) {
        if (prev.length === 1) return prev;
        return prev.filter((d) => d !== day);
      }
      return [...prev, day].sort();
    });
  };

  const applyTemplate = (tpl: (typeof QUICK_TEMPLATES)[number]) => {
    setTitle(tpl.title);
    setNote(tpl.note);
    setKind(tpl.kind);
    setTarget(String(tpl.target));
    setUnit(tpl.unit ?? '');
    setStep(String(tpl.step ?? 1));
    setColor(tpl.color);
    setTimeOfDay(tpl.timeOfDay);
    setError('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Enter a habit name to save.');
      return;
    }

    if (kind === 'measurable' && !targetIsValid) {
      setError('Enter a daily target of 1 or higher.');
      return;
    }

    const parsedStep = Number(step);
    const safeStep =
      kind === 'measurable' && Number.isFinite(parsedStep) && parsedStep >= 1
        ? Math.round(parsedStep)
        : 1;

    const id =
      editingHabit?.id ??
      `h-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

    onSave({
      id,
      title: cleanTitle,
      note: note.trim() || undefined,
      kind,
      target: kind === 'measurable' ? Math.round(targetNum) : 1,
      unit: kind === 'measurable' ? unit.trim() || undefined : undefined,
      step: kind === 'measurable' ? safeStep : 1,
      color,
      timeOfDay,
      scheduledDays,
      createdAt: editingHabit?.createdAt ?? getTodayKey(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white shadow-2xl dark:bg-[#1C1C1E] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab affordance */}
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
          <span className="h-1.5 w-10 rounded-full bg-[#D1D1D6] dark:bg-[#3A3A3C]" />
        </div>

        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-black/[0.06] bg-white px-5 py-3.5 dark:border-white/[0.08] dark:bg-[#1C1C1E]">
          <h2
            id="habit-modal-title"
            className="text-[17px] font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]"
          >
            {editingHabit ? 'Edit habit' : 'New habit'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close habit form"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#636366] hover:bg-[#F2F2F7] active:scale-95 dark:text-[#AEAEB2] dark:hover:bg-[#2C2C2E]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5 pb-safe-modal">
          {!editingHabit ? (
            <div>
              <p className="mb-2 text-[12px] font-medium text-[#636366] dark:text-[#98989D]">
                Quick ideas
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.title}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    className="rounded-lg bg-[#F2F2F7] px-3 py-2 text-[13px] font-medium text-[#1C1C1E] transition-all hover:bg-[#E5E5EA] active:scale-95 dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:hover:bg-[#3A3A3C] whitespace-nowrap"
                  >
                    {tpl.title}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div>
            <label
              htmlFor="habit-title-input"
              className="mb-1.5 block text-[13px] font-medium text-[#3A3A3C] dark:text-[#AEAEB2]"
            >
              Habit name
            </label>
            <div className="relative">
              <input
                id="habit-title-input"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g., Read before bed"
                maxLength={60}
                className="w-full rounded-xl border border-black/[0.1] bg-[#F2F2F7] py-3 pl-3.5 pr-10 text-[15px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:border-[#007AFF] focus:bg-white focus:outline-none dark:border-white/[0.12] dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:focus:bg-[#2C2C2E]"
              />
              {titleIsValid ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full bg-[#28A745] text-white animate-cadence-pop dark:bg-[#30D158]"
                >
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                </span>
              ) : null}
            </div>
            {error ? (
              <p className="mt-1.5 text-[13px] font-medium text-[#D70015] dark:text-[#FF6961]" role="alert">
                {error}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="habit-note-input"
              className="mb-1.5 block text-[13px] font-medium text-[#3A3A3C] dark:text-[#AEAEB2]"
            >
              Short reminder note (optional)
            </label>
            <input
              id="habit-note-input"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Right after morning coffee"
              maxLength={100}
              className="w-full rounded-xl border border-black/[0.1] bg-[#F2F2F7] px-3.5 py-2.5 text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:border-[#007AFF] focus:bg-white focus:outline-none dark:border-white/[0.12] dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:focus:bg-[#2C2C2E]"
            />
          </div>

          {/* Type sliding segmented control */}
          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-[#3A3A3C] dark:text-[#AEAEB2]">
              Tracking type
            </span>
            <div className="relative grid grid-cols-2 rounded-xl bg-[#F2F2F7] p-1 dark:bg-[#2C2C2E]">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 top-1 left-1 w-[calc(50%-4px)] rounded-lg bg-white border border-black/[0.08] shadow-sm transition-transform duration-200 ease-out dark:border-white/[0.12] dark:bg-[#3A3A3C]"
                style={{ transform: kind === 'measurable' ? 'translateX(100%)' : 'translateX(0)' }}
              />
              {(['boolean', 'measurable'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setKind(option)}
                  aria-pressed={kind === option}
                  className={`relative z-10 min-h-[40px] rounded-lg text-[13px] font-semibold transition-colors ${
                    kind === option
                      ? 'text-[#1C1C1E] dark:text-white'
                      : 'text-[#636366] hover:text-[#1C1C1E] dark:text-[#AEAEB2] dark:hover:text-white'
                  }`}
                >
                  {option === 'boolean' ? 'Check off' : 'Measurable goal'}
                </button>
              ))}
            </div>
          </div>

          {kind === 'measurable' ? (
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label
                  htmlFor="habit-target-input"
                  className="mb-1 block text-[12px] font-medium text-[#636366] dark:text-[#98989D]"
                >
                  Target
                </label>
                <div className="relative">
                  <input
                    id="habit-target-input"
                    type="number"
                    min={1}
                    max={999}
                    value={target}
                    onChange={(e) => {
                      setTarget(e.target.value);
                      if (error) setError('');
                    }}
                    className="w-full rounded-xl border border-black/[0.1] bg-[#F2F2F7] py-2.5 pl-3 pr-8 text-[14px] tabular-nums text-[#1C1C1E] focus:border-[#007AFF] focus:outline-none dark:border-white/[0.12] dark:bg-[#2C2C2E] dark:text-[#F5F5F7]"
                  />
                  {targetIsValid ? (
                    <Check
                      aria-hidden="true"
                      className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#28A745] stroke-[2.5] dark:text-[#30D158]"
                    />
                  ) : null}
                </div>
              </div>
              <div>
                <label
                  htmlFor="habit-unit-input"
                  className="mb-1 block text-[12px] font-medium text-[#636366] dark:text-[#98989D]"
                >
                  Unit
                </label>
                <input
                  id="habit-unit-input"
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="pages"
                  maxLength={16}
                  className="w-full rounded-xl border border-black/[0.1] bg-[#F2F2F7] px-3 py-2.5 text-[14px] text-[#1C1C1E] focus:border-[#007AFF] focus:outline-none dark:border-white/[0.12] dark:bg-[#2C2C2E] dark:text-[#F5F5F7]"
                />
              </div>
              <div>
                <label
                  htmlFor="habit-step-input"
                  className="mb-1 block text-[12px] font-medium text-[#636366] dark:text-[#98989D]"
                >
                  Step
                </label>
                <input
                  id="habit-step-input"
                  type="number"
                  min={1}
                  max={100}
                  value={step}
                  onChange={(e) => setStep(e.target.value)}
                  className="w-full rounded-xl border border-black/[0.1] bg-[#F2F2F7] px-3 py-2.5 text-[14px] tabular-nums text-[#1C1C1E] focus:border-[#007AFF] focus:outline-none dark:border-white/[0.12] dark:bg-[#2C2C2E] dark:text-[#F5F5F7]"
                />
              </div>
            </div>
          ) : null}

          {/* Time of day sliding segmented control */}
          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-[#3A3A3C] dark:text-[#AEAEB2]">
              Time of day
            </span>
            <div className="relative grid grid-cols-4 rounded-xl bg-[#F2F2F7] p-1 dark:bg-[#2C2C2E]">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 top-1 left-1 w-[calc(25%-2px)] rounded-lg bg-white border border-black/[0.08] shadow-sm transition-transform duration-200 ease-out dark:border-white/[0.12] dark:bg-[#3A3A3C]"
                style={{ transform: `translateX(${TIME_LIST.indexOf(timeOfDay) * 100}%)` }}
              />
              {TIME_LIST.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTimeOfDay(t)}
                  aria-pressed={timeOfDay === t}
                  className={`relative z-10 min-h-[38px] rounded-lg text-[12px] font-semibold transition-colors whitespace-nowrap ${
                    timeOfDay === t
                      ? 'text-[#1C1C1E] dark:text-white'
                      : 'text-[#636366] hover:text-[#1C1C1E] dark:text-[#AEAEB2] dark:hover:text-white'
                  }`}
                >
                  {TIME_OF_DAY_LABELS[t]}
                </button>
              ))}
            </div>
          </div>

          {/* Repeat schedule (obvious checkmark + border for selected state) */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[13px] font-medium text-[#3A3A3C] dark:text-[#AEAEB2]">
                Repeat days
              </span>
              <span className="text-[12px] text-[#636366] dark:text-[#98989D]">
                {scheduledDays.length === 7
                  ? 'Every day'
                  : scheduledDays.length === 5 &&
                      !scheduledDays.includes(0) &&
                      !scheduledDays.includes(6)
                    ? 'Weekdays'
                    : `${scheduledDays.length} days / week`}
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {[1, 2, 3, 4, 5, 6, 0].map((dayIndex) => {
                const active = scheduledDays.includes(dayIndex);
                const isLastSelected = active && scheduledDays.length === 1;
                return (
                  <button
                    key={dayIndex}
                    type="button"
                    onClick={() => toggleDay(dayIndex)}
                    aria-pressed={active}
                    aria-label={`${DAY_SHORT_LABELS[dayIndex]}${isLastSelected ? ' (at least one day required)' : ''}`}
                    title={isLastSelected ? 'At least one day must stay selected' : DAY_SHORT_LABELS[dayIndex]}
                    className={`flex h-12 flex-col items-center justify-center gap-0.5 rounded-xl border-2 text-[12px] font-semibold transition-all active:scale-95 ${
                      active
                        ? 'border-[#007AFF] bg-[#007AFF]/10 text-[#0055D4] dark:border-[#0A84FF] dark:bg-[#0A84FF]/20 dark:text-[#82BFFF]'
                        : 'border-transparent bg-[#F2F2F7] text-[#636366] dark:bg-[#2C2C2E] dark:text-[#98989D]'
                    }`}
                  >
                    <span>{DAY_INITIAL_LABELS[dayIndex]}</span>
                    {active ? (
                      <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                    ) : (
                      <span className="h-3 w-3" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accent Color (obvious checkmark + outer border) */}
          <div>
            <span className="mb-2 block text-[13px] font-medium text-[#3A3A3C] dark:text-[#AEAEB2]">
              Ring color
            </span>
            <div className="flex flex-wrap items-center gap-3">
              {COLOR_LIST.map((cid) => {
                const token = HABIT_COLORS[cid];
                const selected = color === cid;
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => setColor(cid)}
                    aria-label={`${token.label}${selected ? ' (selected)' : ''}`}
                    aria-pressed={selected}
                    className={`flex h-11 w-11 items-center justify-center rounded-full border-2 transition-transform active:scale-90 ${
                      selected
                        ? 'border-[#1C1C1E] dark:border-white'
                        : 'border-transparent'
                    }`}
                  >
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-full text-white"
                      style={{ backgroundColor: token.hex }}
                    >
                      {selected ? (
                        <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Save Action */}
          <div className="pt-2">
            <button
              type="submit"
              className="min-h-[48px] w-full rounded-xl bg-[#007AFF] px-4 text-[15px] font-semibold text-white transition-all hover:bg-[#0066D6] active:scale-[0.98] dark:bg-[#0A84FF] dark:hover:bg-[#0077ED]"
            >
              {editingHabit ? 'Save changes' : 'Add habit'}
            </button>
          </div>

          {/* Clearly separated Destructive Action Zone (Rule A7) */}
          {editingHabit && onDelete ? (
            <div className="mt-6 border-t border-black/[0.08] pt-5 dark:border-white/[0.1]">
              {confirmDelete ? (
                <div className="space-y-2.5">
                  <p className="text-[13px] font-medium text-[#636366] dark:text-[#AEAEB2]">
                    This removes &ldquo;{editingHabit.title}&rdquo; and its past logs from this device.
                  </p>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="min-h-[44px] flex-1 rounded-xl bg-[#F2F2F7] text-[14px] font-medium text-[#1C1C1E] active:scale-95 dark:bg-[#2C2C2E] dark:text-[#F5F5F7]"
                    >
                      Keep habit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(editingHabit.id);
                        onClose();
                      }}
                      className="min-h-[44px] flex-1 rounded-xl bg-[#D70015] text-[14px] font-semibold text-white active:scale-95 dark:bg-[#FF453A]"
                    >
                      Confirm delete
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="min-h-[44px] w-full rounded-xl border border-[#D70015]/25 text-[14px] font-medium text-[#D70015] transition-colors hover:bg-[#D70015]/10 active:scale-[0.98] dark:border-[#FF6961]/30 dark:text-[#FF6961]"
                >
                  Delete habit
                </button>
              )}
            </div>
          ) : null}
        </form>
      </div>
    </div>
  );
}
