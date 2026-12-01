export function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getTodayKey(): string {
  return formatDateKey(new Date());
}

export function addDays(dateKey: string, deltaDays: number): string {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + deltaDays);
  return formatDateKey(d);
}

export function getLastNDays(n: number, endDateKey: string = getTodayKey()): string[] {
  const result: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    result.push(addDays(endDateKey, -i));
  }
  return result;
}

export function getDayShortLabel(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString(undefined, { weekday: 'short' });
}

export function getDayNumber(dateKey: string): number {
  return parseDateKey(dateKey).getDate();
}

export function formatReadableDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatFullToday(): string {
  return new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function isOverdue(dueDate: string | null, completed: boolean, todayKey: string = getTodayKey()): boolean {
  if (!dueDate || completed) return false;
  return dueDate < todayKey;
}

export function isDueToday(dueDate: string | null, todayKey: string = getTodayKey()): boolean {
  return dueDate === todayKey;
}

export function formatRelativeDue(dueDate: string | null, todayKey: string = getTodayKey()): string {
  if (!dueDate) return '';
  if (dueDate === todayKey) return 'Today';
  if (dueDate === addDays(todayKey, 1)) return 'Tomorrow';
  if (dueDate === addDays(todayKey, -1)) return 'Yesterday';

  const d = parseDateKey(dueDate);
  const today = parseDateKey(todayKey);
  const diffDays = Math.round((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0 && diffDays >= -6) {
    return `${Math.abs(diffDays)}d overdue`;
  }
  if (diffDays > 0 && diffDays <= 6) {
    return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  }
  const sameYear = d.getFullYear() === today.getFullYear();
  return d.toLocaleDateString(
    undefined,
    sameYear ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' },
  );
}

/**
 * Current streak: consecutive days ending today OR yesterday (so a streak stays alive until end of today).
 */
export function calculateCurrentStreak(completedDates: string[], todayKey: string = getTodayKey()): number {
  if (completedDates.length === 0) return 0;
  const set = new Set(completedDates);
  const startKey = set.has(todayKey) ? todayKey : addDays(todayKey, -1);
  if (!set.has(startKey)) return 0;

  let streak = 0;
  let cursor = startKey;
  while (set.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/**
 * Longest ever consecutive-day streak in completedDates.
 */
export function calculateBestStreak(completedDates: string[]): number {
  if (completedDates.length === 0) return 0;
  const uniqueSorted = Array.from(new Set(completedDates)).sort();
  let best = 1;
  let current = 1;
  for (let i = 1; i < uniqueSorted.length; i++) {
    if (addDays(uniqueSorted[i - 1], 1) === uniqueSorted[i]) {
      current += 1;
      if (current > best) best = current;
    } else {
      current = 1;
    }
  }
  return best;
}

export function calculateWindowCompletionCount(
  completedDates: string[],
  days: number,
  todayKey: string = getTodayKey(),
): number {
  const startKey = addDays(todayKey, -(days - 1));
  let count = 0;
  for (const date of completedDates) {
    if (date >= startKey && date <= todayKey) {
      count += 1;
    }
  }
  return count;
}

export interface HeatmapCell {
  dateKey: string;
  isFuture: boolean;
  monthLabel?: string;
}

/**
 * Builds a Sunday-to-Saturday week grid spanning `numWeeks` weeks ending with the week containing `todayKey`.
 */
export function buildHeatmapWeeks(numWeeks: number = 16, todayKey: string = getTodayKey()): HeatmapCell[][] {
  const today = parseDateKey(todayKey);
  const todayDow = today.getDay(); // 0 = Sun, 6 = Sat
  const endOfGrid = addDays(todayKey, 6 - todayDow);
  const totalDays = numWeeks * 7;
  const startOfGrid = addDays(endOfGrid, -(totalDays - 1));

  const weeks: HeatmapCell[][] = [];
  let cursor = startOfGrid;
  let lastMonth = -1;

  for (let w = 0; w < numWeeks; w++) {
    const week: HeatmapCell[] = [];
    for (let d = 0; d < 7; d++) {
      const parsed = parseDateKey(cursor);
      const month = parsed.getMonth();
      let monthLabel: string | undefined;
      if (d === 0 && month !== lastMonth) {
        monthLabel = parsed.toLocaleDateString(undefined, { month: 'short' });
        lastMonth = month;
      }
      week.push({
        dateKey: cursor,
        isFuture: cursor > todayKey,
        monthLabel,
      });
      cursor = addDays(cursor, 1);
    }
    weeks.push(week);
  }
  return weeks;
}
