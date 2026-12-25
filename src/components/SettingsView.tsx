import { Check, Download, RotateCcw, Smartphone, Trash2, Upload, Volume2, VolumeX } from 'lucide-react';
import { useRef, useState, type ChangeEvent, type MouseEvent } from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { AppSettings, HabitStore, ThemePreference } from '../types/habit';
import { playSaveSound } from '../utils/sounds';
import { exportStoreAsJson, formatBytes, getStorageBytes, validateStore } from '../utils/storage';

interface SettingsViewProps {
  store: HabitStore;
  isInstallable: boolean;
  isInstalled: boolean;
  onInstall: () => Promise<boolean>;
  onOpenInstallGuide: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>, origin?: { x: number; y: number }) => void;
  onReplaceStore: (next: HabitStore) => void;
  onResetSampleData: () => void;
  onClearAllData: () => void;
}

const THEME_OPTIONS: Array<{ value: ThemePreference; label: string }> = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'Auto' },
];

export function SettingsView({
  store,
  isInstallable,
  isInstalled,
  onInstall,
  onOpenInstallGuide,
  onUpdateSettings,
  onReplaceStore,
  onResetSampleData,
  onClearAllData,
}: SettingsViewProps) {
  const isOnline = useOnlineStatus();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const storageSize = formatBytes(getStorageBytes());
  const themeIndex = Math.max(
    0,
    THEME_OPTIONS.findIndex((o) => o.value === store.settings.theme),
  );
  const weekIndex = store.settings.weekStartsOn === 1 ? 0 : 1;

  const handleThemeSelect = (value: ThemePreference, e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    onUpdateSettings(
      { theme: value },
      { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
    );
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const valid = validateStore(parsed);
      if (!valid) {
        setFeedback({ kind: 'err', text: 'Select a valid Cadence JSON backup file.' });
        return;
      }
      onReplaceStore(valid);
      setFeedback({
        kind: 'ok',
        text: `Imported ${valid.habits.length} habit${valid.habits.length === 1 ? '' : 's'} successfully.`,
      });
    } catch {
      setFeedback({ kind: 'err', text: 'Could not read that file. Choose a Cadence .json export.' });
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-[28px] font-bold text-[#1C1C1E] dark:text-[#F5F5F7] sm:text-[32px]">
        Settings
      </h1>

      {/* Offline App Install section */}
      <section className="rounded-2xl bg-white p-5 sm:p-6 dark:bg-[#1C1C1E]">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-[16px] font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]">
              Offline app
            </h2>
            <p className="text-[13px] text-[#636366] dark:text-[#98989D]">
              {isInstalled
                ? 'Installed on this device. Works anytime without internet.'
                : 'Add Cadence to your home screen for offline access.'}
            </p>
          </div>
          <span className="shrink-0 text-[12px] font-medium text-[#636366] dark:text-[#98989D]">
            {isOnline ? 'Online' : 'Offline'}
          </span>
        </div>

        {!isInstalled ? (
          <div className="mt-4 flex flex-wrap gap-2.5">
            {isInstallable ? (
              <button
                type="button"
                onClick={() => void onInstall()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#007AFF] px-4 text-[14px] font-semibold text-white hover:bg-[#0066D6] active:scale-95 dark:bg-[#0A84FF]"
              >
                <Smartphone className="h-4 w-4" aria-hidden="true" />
                Install app
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenInstallGuide}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#007AFF] px-4 text-[14px] font-semibold text-white hover:bg-[#0066D6] active:scale-95 dark:bg-[#0A84FF]"
              >
                <Smartphone className="h-4 w-4" aria-hidden="true" />
                How to install on Android
              </button>
            )}
          </div>
        ) : null}
      </section>

      {/* Appearance & Personalization */}
      <section className="rounded-2xl bg-white p-5 sm:p-6 space-y-5 dark:bg-[#1C1C1E]">
        <h2 className="text-[16px] font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]">
          Appearance & schedule
        </h2>

        <div>
          <label
            htmlFor="settings-name-input"
            className="mb-1.5 block text-[13px] font-medium text-[#3A3A3C] dark:text-[#AEAEB2]"
          >
            Your name (optional)
          </label>
          <div className="relative">
            <input
              id="settings-name-input"
              type="text"
              value={store.settings.userName}
              onChange={(e) => onUpdateSettings({ userName: e.target.value })}
              placeholder="Shown in your daily greeting"
              maxLength={40}
              className="w-full rounded-xl border border-black/[0.1] bg-[#F2F2F7] py-2.5 pl-3.5 pr-10 text-[15px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:border-[#007AFF] focus:bg-white focus:outline-none dark:border-white/[0.12] dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:focus:bg-[#2C2C2E]"
            />
            {store.settings.userName.trim().length > 0 ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full bg-[#28A745] text-white dark:bg-[#30D158]"
              >
                <Check className="h-3.5 w-3.5 stroke-[3]" />
              </span>
            ) : null}
          </div>
        </div>

        {/* Sliding Theme Switcher with circular wipe (Rule B6 + C1 + A6) */}
        <div>
          <span className="mb-1.5 block text-[13px] font-medium text-[#3A3A3C] dark:text-[#AEAEB2]">
            Theme
          </span>
          <div className="relative grid grid-cols-3 rounded-xl bg-[#F2F2F7] p-1 dark:bg-[#2C2C2E]">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1 top-1 left-1 w-[calc(33.333%-2.67px)] rounded-lg border border-black/[0.08] bg-white shadow-sm transition-transform duration-200 ease-out dark:border-white/[0.12] dark:bg-[#3A3A3C]"
              style={{ transform: `translateX(${themeIndex * 100}%)` }}
            />
            {THEME_OPTIONS.map((opt) => {
              const active = store.settings.theme === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={(e) => handleThemeSelect(opt.value, e)}
                  aria-pressed={active}
                  className={`relative z-10 min-h-[40px] rounded-lg text-[13px] font-semibold transition-colors ${
                    active
                      ? 'text-[#1C1C1E] dark:text-white'
                      : 'text-[#636366] hover:text-[#1C1C1E] dark:text-[#AEAEB2] dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sliding Week Starts On Switcher (Rule B6 + A6) */}
        <div>
          <span className="mb-1.5 block text-[13px] font-medium text-[#3A3A3C] dark:text-[#AEAEB2]">
            Week starts on
          </span>
          <div className="relative grid grid-cols-2 rounded-xl bg-[#F2F2F7] p-1 dark:bg-[#2C2C2E]">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1 top-1 left-1 w-[calc(50%-4px)] rounded-lg border border-black/[0.08] bg-white shadow-sm transition-transform duration-200 ease-out dark:border-white/[0.12] dark:bg-[#3A3A3C]"
              style={{ transform: `translateX(${weekIndex * 100}%)` }}
            />
            {([1, 0] as const).map((day) => {
              const active = store.settings.weekStartsOn === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => onUpdateSettings({ weekStartsOn: day })}
                  aria-pressed={active}
                  className={`relative z-10 min-h-[40px] rounded-lg text-[13px] font-semibold transition-colors ${
                    active
                      ? 'text-[#1C1C1E] dark:text-white'
                      : 'text-[#636366] hover:text-[#1C1C1E] dark:text-[#AEAEB2] dark:hover:text-white'
                  }`}
                >
                  {day === 1 ? 'Monday' : 'Sunday'}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sound effects switch */}
        <div className="flex items-center justify-between gap-4 pt-2">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F2F2F7] text-[#007AFF] dark:bg-[#2C2C2E] dark:text-[#0A84FF]">
              {store.settings.soundEnabled ? (
                <Volume2 className="h-4.5 w-4.5" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4.5 w-4.5 text-[#8E8E93]" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-[14px] font-medium text-[#1C1C1E] dark:text-[#F5F5F7]">
                Sound effects
              </p>
              <p className="text-[12px] text-[#636366] dark:text-[#98989D]">
                Subtle chimes when checking off habits
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={store.settings.soundEnabled}
            aria-label="Toggle sound effects"
            onClick={() => {
              const next = !store.settings.soundEnabled;
              onUpdateSettings({ soundEnabled: next });
              if (next) playSaveSound(true);
            }}
            className={`relative inline-flex h-[31px] w-[51px] shrink-0 items-center rounded-full transition-colors duration-200 ${
              store.settings.soundEnabled
                ? 'bg-[#28A745] dark:bg-[#30D158]'
                : 'bg-[#E5E5EA] dark:bg-[#3A3A3C]'
            }`}
          >
            <span
              className={`inline-block h-[27px] w-[27px] transform rounded-full bg-white shadow transition-transform duration-200 ${
                store.settings.soundEnabled ? 'translate-x-[22px]' : 'translate-x-[2px]'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Private Local Data Backup */}
      <section className="rounded-2xl bg-white p-5 sm:p-6 space-y-4 dark:bg-[#1C1C1E]">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[16px] font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]">
            Your data
          </h2>
          <span className="text-[12px] tabular-nums text-[#636366] dark:text-[#98989D]">
            {store.habits.length} habits · {storageSize} local
          </span>
        </div>
        <p className="text-[13px] text-[#636366] dark:text-[#98989D]">
          Everything is stored locally on this phone with no account or cloud sync. Save a backup file anytime to move it to another device.
        </p>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => {
              exportStoreAsJson(store);
              setFeedback({ kind: 'ok', text: 'Backup downloaded as a JSON file.' });
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F2F2F7] px-4 text-[14px] font-semibold text-[#1C1C1E] hover:bg-[#E5E5EA] active:scale-95 dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:hover:bg-[#3A3A3C]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export backup
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F2F2F7] px-4 text-[14px] font-semibold text-[#1C1C1E] hover:bg-[#E5E5EA] active:scale-95 dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:hover:bg-[#3A3A3C]"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Import backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        {feedback ? (
          <p
            role="status"
            className={`text-[13px] font-medium ${
              feedback.kind === 'ok'
                ? 'text-[#1E7E34] dark:text-[#4ADE80]'
                : 'text-[#D70015] dark:text-[#FF6961]'
            }`}
          >
            {feedback.text}
          </p>
        ) : null}

        <div className="pt-4 mt-2 border-t border-black/[0.06] flex flex-wrap items-center justify-between gap-2.5 dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => {
              onResetSampleData();
              setConfirmClear(false);
              setFeedback({ kind: 'ok', text: 'Sample starter habits restored.' });
            }}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3 text-[13px] font-medium text-[#636366] hover:bg-[#F2F2F7] active:scale-95 dark:text-[#AEAEB2] dark:hover:bg-[#2C2C2E]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Load starter habits
          </button>

          {confirmClear ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[42px] rounded-xl bg-[#F2F2F7] px-3 text-[13px] font-medium text-[#1C1C1E] active:scale-95 dark:bg-[#2C2C2E] dark:text-[#F5F5F7]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setConfirmClear(false);
                  setFeedback({ kind: 'ok', text: 'All habits and logs cleared.' });
                }}
                className="min-h-[42px] rounded-xl bg-[#D70015] px-3 text-[13px] font-semibold text-white active:scale-95 dark:bg-[#FF453A]"
              >
                Confirm clear all
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3 text-[13px] font-medium text-[#D70015] hover:bg-[#D70015]/10 active:scale-95 dark:text-[#FF6961]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Clear all data
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
