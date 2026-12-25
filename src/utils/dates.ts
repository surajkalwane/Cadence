/**
 * Date helpers operating purely in local calendar dates (YYYY-MM-DD)
 * so streaks and daily resets never shift around due to UTC offsets.
 */

export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function addDays(dateKey: string, delta: number): string {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + delta);
  return toDateKey(d);
}

export function getDayOfWeek(dateKey: string): number {
  return parseDateKey(dateKey).getDay();
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

export function isFutureDate(dateKey: string, todayKey: string = getTodayKey()): boolean {
  return dateKey > todayKey;
}

export function getWeekDates(anchorDateKey: string, weekStartsOn: 0 | 1): string[] {
  const anchor = parseDateKey(anchorDateKey);
  const dow = anchor.getDay();
  const offset = (dow - weekStartsOn + 7) % 7;
  const start = addDays(anchorDateKey, -offset);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function getMonthMatrix(year: number, monthIndex: number, weekStartsOn: 0 | 1): (string | null)[][] {
  const firstDay = new Date(year, monthIndex, 1, 12, 0, 0, 0);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const leadingBlanks = (firstDay.getDay() - weekStartsOn + 7) % 7;

  const cells: (string | null)[] = [];
  for (let i = 0; i < leadingBlanks; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(toDateKey(new Date(year, monthIndex, day, 12, 0, 0, 0)));
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
}

export function formatGreeting(hour: number, name: string): string {
  const prefix =
    hour < 5
      ? 'Good evening'
      : hour < 12
        ? 'Good morning'
        : hour < 18
          ? 'Good afternoon'
          : 'Good evening';
  const trimmed = name.trim();
  return trimmed ? `${prefix}, ${trimmed}` : prefix;
}

export function formatReadableDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function formatShortDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatMonthYear(year: number, monthIndex: number): string {
  const d = new Date(year, monthIndex, 1, 12, 0, 0, 0);
  return d.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function getLastNDays(endDateKey: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addDays(endDateKey, i - (count - 1)));
}
