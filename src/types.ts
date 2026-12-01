export type Priority = 'high' | 'medium' | 'low';

export type HabitColor = 'forest' | 'ocean' | 'terracotta' | 'amber' | 'teal' | 'rose';

export type ThemeMode = 'light' | 'dark';

export type ViewTab = 'dashboard' | 'tasks' | 'habits';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  notes: string;
  priority: Priority;
  dueDate: string | null; // YYYY-MM-DD
  category: string;
  completed: boolean;
  completedAt: string | null; // YYYY-MM-DD
  createdAt: string; // ISO string
  subtasks: Subtask[];
}

export interface Habit {
  id: string;
  name: string;
  description: string;
  color: HabitColor;
  targetPerWeek: number; // 1 to 7
  completedDates: string[]; // sorted unique YYYY-MM-DD
  createdAt: string; // ISO string
}

export interface AppData {
  version: 1;
  tasks: Task[];
  habits: Habit[];
  categories: string[];
  updatedAt: string;
}

export interface ToastMessage {
  id: string;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}
