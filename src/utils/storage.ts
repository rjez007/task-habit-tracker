import type { AppData, Habit, HabitColor, Priority, Task, ThemeMode } from '../types';
import { addDays, getTodayKey } from './dates';

export const STORAGE_KEY = 'cadence_app_state_v1';
export const THEME_KEY = 'cadence_theme_v1';

export const DEFAULT_CATEGORIES = ['Work', 'Personal', 'Health', 'Learning', 'Finance'];

const VALID_PRIORITIES: Priority[] = ['high', 'medium', 'low'];
const VALID_COLORS: HabitColor[] = ['forest', 'ocean', 'terracotta', 'amber', 'teal', 'rose'];
const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function generatePatternDates(todayKey: string, daysBack: number, skipIndices: Set<number>): string[] {
  const dates: string[] = [];
  for (let i = daysBack; i >= 0; i--) {
    if (!skipIndices.has(i)) {
      dates.push(addDays(todayKey, -i));
    }
  }
  return dates;
}

export function createSeedData(): AppData {
  const today = getTodayKey();
  const nowIso = new Date().toISOString();

  const habits: Habit[] = [
    {
      id: 'hab_deepwork',
      name: '90-min Deep Work',
      description: 'Phone in another room before checking messages',
      color: 'forest',
      targetPerWeek: 5,
      completedDates: generatePatternDates(
        today,
        55,
        new Set([0, 7, 8, 14, 15, 21, 22, 29, 35, 36, 42, 43, 50, 51]),
      ),
      createdAt: nowIso,
    },
    {
      id: 'hab_movement',
      name: 'Morning Run or Stretch',
      description: '30 minutes outdoors or mobility flow',
      color: 'ocean',
      targetPerWeek: 6,
      completedDates: generatePatternDates(
        today,
        62,
        new Set([10, 19, 25, 33, 41, 47, 54, 60]),
      ),
      createdAt: nowIso,
    },
    {
      id: 'hab_reading',
      name: 'Read 20 Pages',
      description: 'Non-fiction or literature before sleep',
      color: 'terracotta',
      targetPerWeek: 7,
      completedDates: generatePatternDates(
        today,
        48,
        new Set([12, 23, 24, 31, 38, 44]),
      ),
      createdAt: nowIso,
    },
    {
      id: 'hab_hydration',
      name: 'Hydrate 2.5L Water',
      description: 'Fill bottle at desk at start of morning',
      color: 'teal',
      targetPerWeek: 7,
      completedDates: generatePatternDates(
        today,
        40,
        new Set([0, 6, 13, 18, 27, 34]),
      ),
      createdAt: nowIso,
    },
    {
      id: 'hab_journal',
      name: 'Evening Reflection',
      description: '3 wins and top priority for tomorrow',
      color: 'amber',
      targetPerWeek: 5,
      completedDates: generatePatternDates(
        today,
        35,
        new Set([0, 2, 5, 9, 14, 17, 22, 26, 30]),
      ),
      createdAt: nowIso,
    },
  ];

  const tasks: Task[] = [
    {
      id: 'tsk_1',
      title: 'Finalize Q4 product roadmap brief',
      notes: 'Include milestone dates, team ownership, and key risks before leadership sync.',
      priority: 'high',
      dueDate: today,
      category: 'Work',
      completed: false,
      completedAt: null,
      createdAt: nowIso,
      subtasks: [
        { id: 'sub_1', title: 'Review engineering capacity estimates', completed: true },
        { id: 'sub_2', title: 'Align launch metrics with design lead', completed: true },
        { id: 'sub_3', title: 'Share draft doc for async comments', completed: false },
      ],
    },
    {
      id: 'tsk_2',
      title: 'Schedule annual dental checkup',
      notes: 'Call clinic on Main St before 4 PM.',
      priority: 'medium',
      dueDate: addDays(today, -1),
      category: 'Health',
      completed: false,
      completedAt: null,
      createdAt: nowIso,
      subtasks: [],
    },
    {
      id: 'tsk_3',
      title: 'Audit recurring monthly subscriptions',
      notes: 'Cancel unused SaaS tools and update budget spreadsheet.',
      priority: 'medium',
      dueDate: addDays(today, 2),
      category: 'Finance',
      completed: false,
      completedAt: null,
      createdAt: nowIso,
      subtasks: [
        { id: 'sub_4', title: 'Export last 60 days card statement', completed: true },
        { id: 'sub_5', title: 'Cancel redundant cloud storage plan', completed: false },
      ],
    },
    {
      id: 'tsk_4',
      title: 'Complete TypeScript generics workshop notes',
      notes: 'Summarize conditional types and template literal patterns.',
      priority: 'low',
      dueDate: addDays(today, 4),
      category: 'Learning',
      completed: false,
      completedAt: null,
      createdAt: nowIso,
      subtasks: [],
    },
    {
      id: 'tsk_5',
      title: 'Prepare weekly team demo slides',
      notes: 'Highlight shipped habit heatmap and export/import flow.',
      priority: 'high',
      dueDate: today,
      category: 'Work',
      completed: true,
      completedAt: today,
      createdAt: nowIso,
      subtasks: [],
    },
    {
      id: 'tsk_6',
      title: 'Plan weekend grocery list & meal prep',
      notes: 'Focus on high-protein lunches and fresh greens.',
      priority: 'low',
      dueDate: addDays(today, -1),
      category: 'Personal',
      completed: true,
      completedAt: addDays(today, -1),
      createdAt: nowIso,
      subtasks: [],
    },
    {
      id: 'tsk_7',
      title: 'Refactor API retry logic and write unit tests',
      notes: 'Ensure exponential backoff handles 429 status codes cleanly.',
      priority: 'high',
      dueDate: addDays(today, -2),
      category: 'Work',
      completed: true,
      completedAt: addDays(today, -2),
      createdAt: nowIso,
      subtasks: [],
    },
  ];

  return {
    version: 1,
    tasks,
    habits,
    categories: [...DEFAULT_CATEGORIES],
    updatedAt: nowIso,
  };
}

export function createEmptyData(): AppData {
  return {
    version: 1,
    tasks: [],
    habits: [],
    categories: [...DEFAULT_CATEGORIES],
    updatedAt: new Date().toISOString(),
  };
}

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedData();
      saveAppData(seed);
      return seed;
    }
    const parsed = validateAndNormalizeAppData(JSON.parse(raw));
    return parsed;
  } catch {
    return createSeedData();
  }
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', theme);
  }
}

export function validateAndNormalizeAppData(input: unknown): AppData {
  if (!input || typeof input !== 'object') {
    throw new Error('Backup file must be a JSON object.');
  }
  const obj = input as Record<string, unknown>;
  if (!Array.isArray(obj.tasks) || !Array.isArray(obj.habits)) {
    throw new Error('Backup JSON must include "tasks" and "habits" arrays.');
  }

  const nowIso = new Date().toISOString();

  const tasks: Task[] = obj.tasks
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((t) => {
      const title = typeof t.title === 'string' ? t.title.trim() : '';
      const priority: Priority = VALID_PRIORITIES.includes(t.priority as Priority)
        ? (t.priority as Priority)
        : 'medium';
      const dueDate =
        typeof t.dueDate === 'string' && DATE_KEY_REGEX.test(t.dueDate) ? t.dueDate : null;
      const completed = Boolean(t.completed);
      const completedAt =
        completed && typeof t.completedAt === 'string' && DATE_KEY_REGEX.test(t.completedAt)
          ? t.completedAt
          : completed
            ? getTodayKey()
            : null;
      const subtasks = Array.isArray(t.subtasks)
        ? t.subtasks
            .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
            .map((s) => ({
              id: typeof s.id === 'string' && s.id ? s.id : createId('sub'),
              title: typeof s.title === 'string' ? s.title.trim() : '',
              completed: Boolean(s.completed),
            }))
            .filter((s) => s.title.length > 0)
        : [];

      return {
        id: typeof t.id === 'string' && t.id ? t.id : createId('tsk'),
        title,
        notes: typeof t.notes === 'string' ? t.notes : '',
        priority,
        dueDate,
        category: typeof t.category === 'string' && t.category.trim() ? t.category.trim() : 'Personal',
        completed,
        completedAt,
        createdAt: typeof t.createdAt === 'string' ? t.createdAt : nowIso,
        subtasks,
      };
    })
    .filter((t) => t.title.length > 0);

  const habits: Habit[] = obj.habits
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((h) => {
      const name = typeof h.name === 'string' ? h.name.trim() : '';
      const color: HabitColor = VALID_COLORS.includes(h.color as HabitColor)
        ? (h.color as HabitColor)
        : 'forest';
      const rawTarget = typeof h.targetPerWeek === 'number' ? Math.round(h.targetPerWeek) : 7;
      const targetPerWeek = Math.min(7, Math.max(1, rawTarget));
      const completedDates = Array.isArray(h.completedDates)
        ? Array.from(
            new Set(
              h.completedDates.filter(
                (d): d is string => typeof d === 'string' && DATE_KEY_REGEX.test(d),
              ),
            ),
          ).sort()
        : [];

      return {
        id: typeof h.id === 'string' && h.id ? h.id : createId('hab'),
        name,
        description: typeof h.description === 'string' ? h.description : '',
        color,
        targetPerWeek,
        completedDates,
        createdAt: typeof h.createdAt === 'string' ? h.createdAt : nowIso,
      };
    })
    .filter((h) => h.name.length > 0);

  const categorySet = new Set<string>(DEFAULT_CATEGORIES);
  if (Array.isArray(obj.categories)) {
    for (const c of obj.categories) {
      if (typeof c === 'string' && c.trim()) {
        categorySet.add(c.trim());
      }
    }
  }
  for (const t of tasks) {
    categorySet.add(t.category);
  }

  return {
    version: 1,
    tasks,
    habits,
    categories: Array.from(categorySet),
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : nowIso,
  };
}

export function exportDataAsJson(data: AppData): void {
  const payload = JSON.stringify({ ...data, updatedAt: new Date().toISOString() }, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `cadence-backup-${getTodayKey()}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
