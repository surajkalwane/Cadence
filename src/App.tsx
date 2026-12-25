import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Plus,
  Settings,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { CalendarView } from './components/CalendarView';
import { HabitDetailSheet } from './components/HabitDetailSheet';
import { HabitFormModal } from './components/HabitFormModal';
import { InsightsView } from './components/InsightsView';
import { InstallModal } from './components/InstallModal';
import { SettingsView } from './components/SettingsView';
import { TodayView } from './components/TodayView';
import { createSeedStore } from './data/seed';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import type { AppSettings, AppView, Habit, HabitStore } from './types/habit';
import { getTodayKey } from './utils/dates';
import { getDaySummary, getHabitProgressOn, isHabitCompletedOn, stepHabitValue, toggleHabit } from './utils/habits';
import {
  playAllDoneSound,
  playCheckSound,
  playSaveSound,
  playStepDownSound,
  playStepUpSound,
  playTapSound,
  playUncheckSound,
} from './utils/sounds';
import { loadStore, saveStore } from './utils/storage';

const NAV_ITEMS: Array<{ id: AppView; label: string; icon: typeof CheckCircle2; animClass: string }> = [
  { id: 'today', label: 'Today', icon: CheckCircle2, animClass: 'animate-icon-today' },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays, animClass: 'animate-icon-calendar' },
  { id: 'insights', label: 'Insights', icon: BarChart3, animClass: 'animate-icon-insights' },
  { id: 'settings', label: 'Settings', icon: Settings, animClass: 'animate-icon-settings' },
];

export default function App() {
  const [store, setStore] = useState<HabitStore>(() => loadStore());
  const [view, setView] = useState<AppView>('today');
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayKey());
  const [formOpen, setFormOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [detailHabitId, setDetailHabitId] = useState<string | null>(null);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [deletingHabitId, setDeletingHabitId] = useState<string | null>(null);

  const deleteTimerRef = useRef<number | null>(null);
  const scrollPositionsRef = useRef<Record<AppView, number>>({
    today: 0,
    calendar: 0,
    insights: 0,
    settings: 0,
  });

  const todayKey = getTodayKey();
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();

  const resolveIsDark = useCallback((theme: AppSettings['theme']) => {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    return theme === 'dark' || (theme === 'system' && prefersDark);
  }, []);

  const applyThemeDom = useCallback(
    (theme: AppSettings['theme']) => {
      const dark = resolveIsDark(theme);
      document.documentElement.classList.toggle('dark', dark);
      const nextColor = dark ? '#000000' : '#F2F2F7';
      document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
        meta.setAttribute('content', nextColor);
      });
    },
    [resolveIsDark],
  );

  // Clean up any pending delete-collapse timer on unmount
  useEffect(() => {
    return () => {
      if (deleteTimerRef.current !== null) {
        window.clearTimeout(deleteTimerRef.current);
      }
    };
  }, []);

  // Persist every update locally for full offline durability
  useEffect(() => {
    saveStore(store);
  }, [store]);

  // Keep <html class="dark"> and theme-color synced with user theme preference
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => applyThemeDom(store.settings.theme);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [store.settings.theme, applyThemeDom]);

  const soundEnabled = store.settings.soundEnabled;

  const handleToggleHabit = useCallback((habitId: string, dateKey: string) => {
    const habit = store.habits.find((h) => h.id === habitId);
    if (!habit) return;
    const wasDone = isHabitCompletedOn(habit, store.logs, dateKey);
    const nextLogs = toggleHabit(habit, store.logs, dateKey);
    setStore((prev) => ({ ...prev, logs: nextLogs }));

    if (!wasDone) {
      const nextSummary = getDaySummary(store.habits, nextLogs, dateKey);
      if (nextSummary.scheduledCount > 0 && nextSummary.completedCount === nextSummary.scheduledCount) {
        playAllDoneSound(soundEnabled);
      } else {
        playCheckSound(soundEnabled);
      }
    } else {
      playUncheckSound(soundEnabled);
    }
  }, [store.habits, store.logs, soundEnabled]);

  const handleStepHabit = useCallback((habitId: string, dateKey: string, delta: number) => {
    const habit = store.habits.find((h) => h.id === habitId);
    if (!habit) return;
    const wasDone = isHabitCompletedOn(habit, store.logs, dateKey);
    const nextLogs = stepHabitValue(habit, store.logs, dateKey, delta);
    const nowDone = isHabitCompletedOn(habit, nextLogs, dateKey);
    setStore((prev) => ({ ...prev, logs: nextLogs }));

    if (delta > 0) {
      if (!wasDone && nowDone) {
        const nextSummary = getDaySummary(store.habits, nextLogs, dateKey);
        if (nextSummary.scheduledCount > 0 && nextSummary.completedCount === nextSummary.scheduledCount) {
          playAllDoneSound(soundEnabled);
        } else {
          playCheckSound(soundEnabled);
        }
      } else {
        playStepUpSound(soundEnabled, getHabitProgressOn(habit, nextLogs, dateKey));
      }
    } else {
      playStepDownSound(soundEnabled);
    }
  }, [store.habits, store.logs, soundEnabled]);

  const handleSaveHabit = useCallback((habit: Habit) => {
    setStore((prev) => {
      const exists = prev.habits.some((h) => h.id === habit.id);
      const nextHabits = exists
        ? prev.habits.map((h) => (h.id === habit.id ? habit : h))
        : [...prev.habits, habit];
      return { ...prev, habits: nextHabits };
    });
    playSaveSound(soundEnabled);
  }, [soundEnabled]);

  const handleSwitchView = useCallback((nextView: AppView) => {
    if (nextView === view) return;
    scrollPositionsRef.current[view] = window.scrollY;
    playTapSound(soundEnabled);
    setView(nextView);
    const targetScroll = scrollPositionsRef.current[nextView] ?? 0;
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: targetScroll, behavior: 'auto' });
    });
  }, [view, soundEnabled]);

  const removeHabitFromStore = useCallback((habitId: string) => {
    setStore((prev) => {
      const nextHabits = prev.habits.filter((h) => h.id !== habitId);
      const nextLogs: HabitStore['logs'] = {};
      for (const [dateKey, entry] of Object.entries(prev.logs)) {
        if (habitId in entry) {
          const rest = { ...entry };
          delete rest[habitId];
          if (Object.keys(rest).length > 0) nextLogs[dateKey] = rest;
        } else {
          nextLogs[dateKey] = entry;
        }
      }
      return { ...prev, habits: nextHabits, logs: nextLogs };
    });
  }, []);

  const handleDeleteHabit = useCallback((habitId: string) => {
    setDetailHabitId((current) => (current === habitId ? null : current));
    if (deleteTimerRef.current !== null) {
      window.clearTimeout(deleteTimerRef.current);
    }
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || view !== 'today') {
      removeHabitFromStore(habitId);
      setDeletingHabitId(null);
      return;
    }
    setDeletingHabitId(habitId);
    deleteTimerRef.current = window.setTimeout(() => {
      removeHabitFromStore(habitId);
      setDeletingHabitId((current) => (current === habitId ? null : current));
      deleteTimerRef.current = null;
    }, 230);
  }, [view, removeHabitFromStore]);

  const handleUpdateSettings = useCallback(
    (patch: Partial<AppSettings>, origin?: { x: number; y: number }) => {
      const nextTheme = patch.theme;
      const themeChanging =
        nextTheme !== undefined &&
        resolveIsDark(nextTheme) !== resolveIsDark(store.settings.theme);

      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const doc = document as Document & {
        startViewTransition?: (updateCallback: () => void) => { ready: Promise<void> };
      };

      if (themeChanging && origin && !prefersReduced && typeof doc.startViewTransition === 'function') {
        const transition = doc.startViewTransition(() => {
          flushSync(() => {
            setStore((prev) => ({
              ...prev,
              settings: { ...prev.settings, ...patch },
            }));
          });
          applyThemeDom(nextTheme);
        });

        const maxRadius = Math.hypot(
          Math.max(origin.x, window.innerWidth - origin.x),
          Math.max(origin.y, window.innerHeight - origin.y),
        );

        transition.ready
          .then(() => {
            document.documentElement.animate(
              {
                clipPath: [
                  `circle(0px at ${origin.x}px ${origin.y}px)`,
                  `circle(${maxRadius}px at ${origin.x}px ${origin.y}px)`,
                ],
              },
              {
                duration: 380,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                pseudoElement: '::view-transition-new(root)',
              },
            );
          })
          .catch(() => {
            // Gracefully ignore interrupted transitions
          });
        return;
      }

      setStore((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
    },
    [store.settings.theme, resolveIsDark, applyThemeDom],
  );

  const handleOpenNewHabit = () => {
    setEditingHabit(null);
    setFormOpen(true);
  };

  const handleOpenEditHabit = (habit: Habit) => {
    setEditingHabit(habit);
    setFormOpen(true);
  };

  const detailHabit = detailHabitId
    ? store.habits.find((h) => h.id === detailHabitId) ?? null
    : null;

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] dark:bg-black dark:text-[#F5F5F7]">
      {/* Compact Top Bar (<= 56px mobile sticky height) */}
      <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-[#F2F2F7]/95 pt-safe dark:border-white/[0.08] dark:bg-black/95">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => handleSwitchView('today')}
            className="text-[19px] font-bold text-[#1C1C1E] dark:text-[#F5F5F7] whitespace-nowrap shrink-0 transition-transform active:scale-95"
          >
            Cadence
          </button>

          {/* Zone 2: Desktop single-line nav links */}
          <nav
            className="hidden md:flex items-center gap-6"
            aria-label="Primary navigation"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSwitchView(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 py-1.5 text-[14px] font-semibold transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'border-[#007AFF] text-[#1C1C1E] dark:border-[#0A84FF] dark:text-white'
                      : 'border-transparent text-[#636366] hover:text-[#1C1C1E] dark:text-[#98989D] dark:hover:text-white'
                  }`}
                >
                  <Icon
                    key={active ? `${item.id}-active` : item.id}
                    className={`h-4 w-4 ${active ? `${item.animClass} text-[#007AFF] dark:text-[#0A84FF]` : ''}`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <button
            type="button"
            onClick={handleOpenNewHabit}
            className="group inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#007AFF] px-3.5 text-[13px] font-semibold text-white transition-transform hover:bg-[#0066D6] active:scale-95 dark:bg-[#0A84FF] dark:hover:bg-[#0077ED] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4 stroke-[2.5] transition-transform duration-200 group-hover:rotate-90" aria-hidden="true" />
            <span>New habit</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-5 sm:px-6 sm:pt-7 md:pb-12 lg:px-8">
        {!isOnline ? (
          <div
            role="status"
            className="mb-4 rounded-2xl bg-white px-4 py-2.5 text-[13px] font-medium text-[#636366] dark:bg-[#1C1C1E] dark:text-[#AEAEB2]"
          >
            Offline mode — changes are saved directly on your device.
          </div>
        ) : null}

        <div
          role="note"
          className="mb-4 rounded-2xl border border-[#D8D8DE] bg-[#F7F7F9] px-4 py-3 text-[13px] leading-5 text-[#636366] dark:border-white/[0.08] dark:bg-[#1C1C1E] dark:text-[#AEAEB2]"
        >
          <span className="font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]">Sample data:</span>{' '}
          On a fresh browser, Cadence starts with six example habits and generated activity history.
          These records are for preview only. Your changes are saved in this browser.
        </div>

        <div key={view} className="animate-cadence-view-in">
          {view === 'today' ? (
            <TodayView
              habits={store.habits}
              logs={store.logs}
              selectedDate={selectedDate}
              todayKey={todayKey}
              weekStartsOn={store.settings.weekStartsOn}
              userName={store.settings.userName}
              deletingHabitId={deletingHabitId}
              onSelectDate={(key) => {
                setSelectedDate(key);
                playTapSound(soundEnabled);
              }}
              onToggleHabit={handleToggleHabit}
              onStepHabit={handleStepHabit}
              onOpenDetail={(h) => {
                setDetailHabitId(h.id);
                playTapSound(soundEnabled);
              }}
              onNewHabit={handleOpenNewHabit}
            />
          ) : null}

          {view === 'calendar' ? (
            <CalendarView
              habits={store.habits}
              logs={store.logs}
              todayKey={todayKey}
              weekStartsOn={store.settings.weekStartsOn}
              onToggleHabit={handleToggleHabit}
            />
          ) : null}

          {view === 'insights' ? (
            <InsightsView
              habits={store.habits}
              logs={store.logs}
              todayKey={todayKey}
              onOpenDetail={(h) => {
                setDetailHabitId(h.id);
                playTapSound(soundEnabled);
              }}
            />
          ) : null}

          {view === 'settings' ? (
            <SettingsView
              store={store}
              isInstallable={isInstallable}
              isInstalled={isInstalled}
              onInstall={install}
              onOpenInstallGuide={() => setInstallGuideOpen(true)}
              onUpdateSettings={handleUpdateSettings}
              onReplaceStore={(next) => setStore(next)}
              onResetSampleData={() => setStore(createSeedStore(todayKey))}
              onClearAllData={() =>
                setStore((prev) => ({ ...prev, habits: [], logs: {} }))
              }
            />
          ) : null}
        </div>
      </main>

      {/* Mobile Bottom Tab Bar (60px high, thumb zone optimized, stays within 15% cap with 56px top bar) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-black/[0.08] bg-white pb-safe md:hidden dark:border-white/[0.1] dark:bg-[#1C1C1E]"
      >
        <div className="grid h-[60px] grid-cols-4 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSwitchView(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex h-full flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 ${
                  active
                    ? 'text-[#007AFF] dark:text-[#0A84FF]'
                    : 'text-[#8E8E93] dark:text-[#8E8E93]'
                }`}
              >
                <Icon
                  key={active ? `${item.id}-m-active` : `${item.id}-m`}
                  className={`h-[22px] w-[22px] ${active ? item.animClass : ''}`}
                  aria-hidden="true"
                />
                <span className="text-[11px] font-medium">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & Bottom Sheets */}
      <HabitFormModal
        isOpen={formOpen}
        editingHabit={editingHabit}
        onClose={() => setFormOpen(false)}
        onSave={handleSaveHabit}
        onDelete={handleDeleteHabit}
      />

      <HabitDetailSheet
        habit={detailHabit}
        logs={store.logs}
        todayKey={todayKey}
        onClose={() => setDetailHabitId(null)}
        onEdit={handleOpenEditHabit}
        onToggleDate={handleToggleHabit}
      />

      <InstallModal
        isOpen={installGuideOpen}
        platform={platform}
        onClose={() => setInstallGuideOpen(false)}
      />
    </div>
  );
}
