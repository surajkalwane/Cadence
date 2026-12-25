export type HabitColorId = 'blue' | 'green' | 'indigo' | 'orange' | 'rose' | 'teal';

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'anytime';

export type HabitKind = 'boolean' | 'measurable';

export type ThemePreference = 'light' | 'dark' | 'system';

export type AppView = 'today' | 'calendar' | 'insights' | 'settings';

export interface Habit {
  id: string;
  title: string;
  note?: string;
  kind: HabitKind;
  /** Target value per day for measurable habits (1 for boolean). */
  target: number;
  /** Unit label for measurable habits (e.g., "glasses", "min", "pages"). */
  unit?: string;
  /** Increment step when tapping + on measurable habits. */
  step?: number;
  color: HabitColorId;
  timeOfDay: TimeOfDay;
  /** Days of week scheduled (0 = Sunday, 1 = Monday, ..., 6 = Saturday). */
  scheduledDays: number[];
  /** ISO date string YYYY-MM-DD when the habit was created. */
  createdAt: string;
}

/** Map of dateKey ("YYYY-MM-DD") -> habitId -> logged numeric value. */
export type HabitLogs = Record<string, Record<string, number>>;

export interface AppSettings {
  theme: ThemePreference;
  weekStartsOn: 0 | 1; // 0 = Sunday, 1 = Monday
  userName: string;
  soundEnabled: boolean;
}

export interface HabitStore {
  version: 1;
  habits: Habit[];
  logs: HabitLogs;
  settings: AppSettings;
}

export interface HabitColorToken {
  id: HabitColorId;
  label: string;
  hex: string;
  softBg: string;
  darkSoftBg: string;
  text: string;
  darkText: string;
}

export const HABIT_COLORS: Record<HabitColorId, HabitColorToken> = {
  blue: {
    id: 'blue',
    label: 'Ocean Blue',
    hex: '#007AFF',
    softBg: 'rgba(0, 122, 255, 0.11)',
    darkSoftBg: 'rgba(10, 132, 255, 0.20)',
    text: '#0062CC',
    darkText: '#58A6FF',
  },
  green: {
    id: 'green',
    label: 'Leaf Green',
    hex: '#28A745',
    softBg: 'rgba(40, 167, 69, 0.12)',
    darkSoftBg: 'rgba(48, 209, 88, 0.20)',
    text: '#1E7E34',
    darkText: '#4ADE80',
  },
  indigo: {
    id: 'indigo',
    label: 'Deep Indigo',
    hex: '#5856D6',
    softBg: 'rgba(88, 86, 214, 0.12)',
    darkSoftBg: 'rgba(94, 92, 230, 0.22)',
    text: '#4341B8',
    darkText: '#9593FF',
  },
  orange: {
    id: 'orange',
    label: 'Warm Amber',
    hex: '#D97706',
    softBg: 'rgba(217, 119, 6, 0.12)',
    darkSoftBg: 'rgba(255, 159, 10, 0.20)',
    text: '#B45309',
    darkText: '#FBBF24',
  },
  rose: {
    id: 'rose',
    label: 'Soft Coral',
    hex: '#E11D48',
    softBg: 'rgba(225, 29, 72, 0.11)',
    darkSoftBg: 'rgba(255, 55, 95, 0.20)',
    text: '#BE123C',
    darkText: '#FB7185',
  },
  teal: {
    id: 'teal',
    label: 'Calm Teal',
    hex: '#0891B2',
    softBg: 'rgba(8, 145, 178, 0.12)',
    darkSoftBg: 'rgba(45, 212, 191, 0.18)',
    text: '#0E7490',
    darkText: '#5EEAD4',
  },
};

export const TIME_OF_DAY_LABELS: Record<TimeOfDay, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  evening: 'Evening',
  anytime: 'Anytime',
};

export const DAY_SHORT_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const DAY_INITIAL_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;
