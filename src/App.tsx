import { useCallback, useEffect, useState } from 'react';
import type {
  AppData,
  Habit,
  HabitColor,
  Priority,
  Subtask,
  Task,
  ThemeMode,
  ToastMessage,
  ViewTab,
} from './types';
import { getTodayKey } from './utils/dates';
import {
  createEmptyData,
  createId,
  createSeedData,
  loadAppData,
  loadTheme,
  saveAppData,
  saveTheme,
} from './utils/storage';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { TasksView } from './components/TasksView';
import { HabitsView } from './components/HabitsView';
import { TaskModal } from './components/TaskModal';
import { HabitModal } from './components/HabitModal';
import { DataModal } from './components/DataModal';

export default function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [activeTab, setActiveTab] = useState<ViewTab>('dashboard');

  // Modal states
  const [taskModalState, setTaskModalState] = useState<{ open: boolean; editing: Task | null }>({
    open: false,
    editing: null,
  });
  const [habitModalState, setHabitModalState] = useState<{ open: boolean; editing: Habit | null }>({
    open: false,
    editing: null,
  });
  const [dataModalOpen, setDataModalOpen] = useState(false);

  // Toast notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((text: string, actionLabel?: string, onAction?: () => void) => {
    const id = createId('toast');
    setToasts((prev) => [...prev.slice(-2), { id, text, actionLabel, onAction }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Sync data & theme to localStorage
  useEffect(() => {
    saveAppData(data);
  }, [data]);

  useEffect(() => {
    saveTheme(theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTaskModalState({ open: false, editing: null });
        setHabitModalState({ open: false, editing: null });
        setDataModalOpen(false);
        return;
      }

      const target = e.target as HTMLElement | null;
      const isEditingField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isEditingField || e.metaKey || e.ctrlKey || e.altKey) return;
      if (taskModalState.open || habitModalState.open || dataModalOpen) return;

      if (e.key === '1') setActiveTab('dashboard');
      else if (e.key === '2') setActiveTab('tasks');
      else if (e.key === '3') setActiveTab('habits');
      else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setTaskModalState({ open: true, editing: null });
      } else if (e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setHabitModalState({ open: true, editing: null });
      } else if (e.key.toLowerCase() === 'd') {
        e.preventDefault();
        toggleTheme();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [taskModalState.open, habitModalState.open, dataModalOpen, toggleTheme]);

  // Task operations
  const handleQuickAddTask = (payload: {
    title: string;
    priority: Priority;
    dueDate: string | null;
    category: string;
  }) => {
    const newTask: Task = {
      id: createId('tsk'),
      title: payload.title,
      notes: '',
      priority: payload.priority,
      dueDate: payload.dueDate,
      category: payload.category,
      completed: false,
      completedAt: null,
      createdAt: new Date().toISOString(),
      subtasks: [],
    };
    setData((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
      categories: prev.categories.includes(payload.category)
        ? prev.categories
        : [...prev.categories, payload.category],
      updatedAt: new Date().toISOString(),
    }));
    pushToast(`Added "${payload.title}"`);
  };

  const handleSaveTask = (taskInput: {
    id?: string;
    title: string;
    notes: string;
    priority: Priority;
    dueDate: string | null;
    category: string;
    subtasks: Subtask[];
  }) => {
    const nowIso = new Date().toISOString();
    setData((prev) => {
      const nextCategories = prev.categories.includes(taskInput.category)
        ? prev.categories
        : [...prev.categories, taskInput.category];

      if (taskInput.id) {
        return {
          ...prev,
          categories: nextCategories,
          tasks: prev.tasks.map((t) =>
            t.id === taskInput.id
              ? {
                  ...t,
                  title: taskInput.title,
                  notes: taskInput.notes,
                  priority: taskInput.priority,
                  dueDate: taskInput.dueDate,
                  category: taskInput.category,
                  subtasks: taskInput.subtasks,
                }
              : t,
          ),
          updatedAt: nowIso,
        };
      }

      const created: Task = {
        id: createId('tsk'),
        title: taskInput.title,
        notes: taskInput.notes,
        priority: taskInput.priority,
        dueDate: taskInput.dueDate,
        category: taskInput.category,
        completed: false,
        completedAt: null,
        createdAt: nowIso,
        subtasks: taskInput.subtasks,
      };
      return {
        ...prev,
        categories: nextCategories,
        tasks: [created, ...prev.tasks],
        updatedAt: nowIso,
      };
    });

    setTaskModalState({ open: false, editing: null });
    pushToast(taskInput.id ? 'Task updated' : `Created "${taskInput.title}"`);
  };

  const handleToggleTask = (taskId: string) => {
    const today = getTodayKey();
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              completed: !t.completed,
              completedAt: !t.completed ? today : null,
            }
          : t,
      ),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleToggleSubtask = (taskId: string, subtaskId: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.map((s) =>
                s.id === subtaskId ? { ...s, completed: !s.completed } : s,
              ),
            }
          : t,
      ),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleRescheduleTask = (taskId: string, nextDueDate: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, dueDate: nextDueDate } : t,
      ),
      updatedAt: new Date().toISOString(),
    }));
    pushToast('Rescheduled task to today');
  };

  const handleDeleteTask = (taskId: string) => {
    const removed = data.tasks.find((t) => t.id === taskId);
    if (!removed) return;

    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
      updatedAt: new Date().toISOString(),
    }));

    pushToast(`Deleted "${removed.title}"`, 'Undo', () => {
      setData((prev) => ({
        ...prev,
        tasks: [removed, ...prev.tasks],
        updatedAt: new Date().toISOString(),
      }));
    });
  };

  const handleClearCompleted = () => {
    const completedList = data.tasks.filter((t) => t.completed);
    if (completedList.length === 0) return;

    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => !t.completed),
      updatedAt: new Date().toISOString(),
    }));

    pushToast(`Cleared ${completedList.length} completed tasks`, 'Undo', () => {
      setData((prev) => ({
        ...prev,
        tasks: [...prev.tasks, ...completedList],
        updatedAt: new Date().toISOString(),
      }));
    });
  };

  // Habit operations
  const handleToggleHabitDate = (habitId: string, dateKey: string) => {
    setData((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const exists = h.completedDates.includes(dateKey);
        const nextDates = exists
          ? h.completedDates.filter((d) => d !== dateKey)
          : [...h.completedDates, dateKey].sort();
        return { ...h, completedDates: nextDates };
      }),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleSaveHabit = (habitInput: {
    id?: string;
    name: string;
    description: string;
    color: HabitColor;
    targetPerWeek: number;
  }) => {
    const nowIso = new Date().toISOString();
    setData((prev) => {
      if (habitInput.id) {
        return {
          ...prev,
          habits: prev.habits.map((h) =>
            h.id === habitInput.id
              ? {
                  ...h,
                  name: habitInput.name,
                  description: habitInput.description,
                  color: habitInput.color,
                  targetPerWeek: habitInput.targetPerWeek,
                }
              : h,
          ),
          updatedAt: nowIso,
        };
      }

      const created: Habit = {
        id: createId('hab'),
        name: habitInput.name,
        description: habitInput.description,
        color: habitInput.color,
        targetPerWeek: habitInput.targetPerWeek,
        completedDates: [],
        createdAt: nowIso,
      };
      return {
        ...prev,
        habits: [...prev.habits, created],
        updatedAt: nowIso,
      };
    });

    setHabitModalState({ open: false, editing: null });
    pushToast(habitInput.id ? 'Habit updated' : `Created "${habitInput.name}"`);
  };

  const handleDeleteHabit = (habitId: string) => {
    const removed = data.habits.find((h) => h.id === habitId);
    if (!removed) return;

    setData((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== habitId),
      updatedAt: new Date().toISOString(),
    }));

    pushToast(`Deleted "${removed.name}"`, 'Undo', () => {
      setData((prev) => ({
        ...prev,
        habits: [...prev.habits, removed],
        updatedAt: new Date().toISOString(),
      }));
    });
  };

  // Backup / import handlers
  const handleImportReplace = (nextData: AppData) => {
    setData({ ...nextData, updatedAt: new Date().toISOString() });
    pushToast(`Imported ${nextData.tasks.length} tasks & ${nextData.habits.length} habits`);
  };

  const handleImportMerge = (incoming: AppData) => {
    setData((prev) => {
      const existingTaskIds = new Set(prev.tasks.map((t) => t.id));
      const mergedTasks = [
        ...prev.tasks,
        ...incoming.tasks.filter((t) => !existingTaskIds.has(t.id)),
      ];

      const habitMap = new Map(prev.habits.map((h) => [h.id, h]));
      for (const h of incoming.habits) {
        const existing = habitMap.get(h.id);
        if (existing) {
          habitMap.set(h.id, {
            ...existing,
            completedDates: Array.from(
              new Set([...existing.completedDates, ...h.completedDates]),
            ).sort(),
          });
        } else {
          habitMap.set(h.id, h);
        }
      }

      const mergedCategories = Array.from(new Set([...prev.categories, ...incoming.categories]));

      return {
        version: 1,
        tasks: mergedTasks,
        habits: Array.from(habitMap.values()),
        categories: mergedCategories,
        updatedAt: new Date().toISOString(),
      };
    });
    pushToast('Merged backup into workspace');
  };

  const handleResetDemo = () => {
    setData(createSeedData());
    pushToast('Loaded fresh demo data');
  };

  const handleClearAll = () => {
    setData(createEmptyData());
    pushToast('Cleared all tasks and habits');
  };

  const todayKey = getTodayKey();
  const activeTaskCount = data.tasks.filter((t) => !t.completed).length;
  const todayHabitsDone = data.habits.filter((h) => h.completedDates.includes(todayKey)).length;

  return (
    <div className="app-shell">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        activeTaskCount={activeTaskCount}
        todayHabitsDone={todayHabitsDone}
        totalHabits={data.habits.length}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenDataModal={() => setDataModalOpen(true)}
        onOpenNewTask={() => setTaskModalState({ open: true, editing: null })}
        onOpenNewHabit={() => setHabitModalState({ open: true, editing: null })}
      />

      <main className="main-content">
        <div className="main-inner">
          {activeTab === 'dashboard' && (
            <DashboardView
              tasks={data.tasks}
              habits={data.habits}
              categories={data.categories}
              theme={theme}
              onQuickAddTask={handleQuickAddTask}
              onToggleTask={handleToggleTask}
              onToggleSubtask={handleToggleSubtask}
              onEditTask={(task) => setTaskModalState({ open: true, editing: task })}
              onDeleteTask={handleDeleteTask}
              onRescheduleTask={handleRescheduleTask}
              onToggleHabitDate={handleToggleHabitDate}
              onNavigate={setActiveTab}
              onOpenNewTask={() => setTaskModalState({ open: true, editing: null })}
              onOpenNewHabit={() => setHabitModalState({ open: true, editing: null })}
            />
          )}

          {activeTab === 'tasks' && (
            <TasksView
              tasks={data.tasks}
              categories={data.categories}
              onQuickAddTask={handleQuickAddTask}
              onToggleTask={handleToggleTask}
              onToggleSubtask={handleToggleSubtask}
              onEditTask={(task) => setTaskModalState({ open: true, editing: task })}
              onDeleteTask={handleDeleteTask}
              onClearCompleted={handleClearCompleted}
              onOpenNewTaskModal={() => setTaskModalState({ open: true, editing: null })}
            />
          )}

          {activeTab === 'habits' && (
            <HabitsView
              habits={data.habits}
              theme={theme}
              onToggleHabitDate={handleToggleHabitDate}
              onOpenNewHabit={() => setHabitModalState({ open: true, editing: null })}
              onEditHabit={(habit) => setHabitModalState({ open: true, editing: habit })}
              onDeleteHabit={handleDeleteHabit}
            />
          )}
        </div>
      </main>

      {taskModalState.open && (
        <TaskModal
          initialTask={taskModalState.editing}
          categories={data.categories}
          onSave={handleSaveTask}
          onClose={() => setTaskModalState({ open: false, editing: null })}
        />
      )}

      {habitModalState.open && (
        <HabitModal
          initialHabit={habitModalState.editing}
          theme={theme}
          onSave={handleSaveHabit}
          onClose={() => setHabitModalState({ open: false, editing: null })}
        />
      )}

      {dataModalOpen && (
        <DataModal
          data={data}
          onImportReplace={handleImportReplace}
          onImportMerge={handleImportMerge}
          onResetDemo={handleResetDemo}
          onClearAll={handleClearAll}
          onClose={() => setDataModalOpen(false)}
        />
      )}

      {toasts.length > 0 && (
        <div className="toast-stack" role="status" aria-live="polite">
          {toasts.map((toast) => (
            <div key={toast.id} className="toast">
              <span>{toast.text}</span>
              {toast.actionLabel && toast.onAction && (
                <button
                  type="button"
                  className="toast-action"
                  onClick={() => {
                    toast.onAction?.();
                    dismissToast(toast.id);
                  }}
                >
                  {toast.actionLabel}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
