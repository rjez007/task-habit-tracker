import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  Edit3,
  Flag,
  Flame,
  Plus,
  Trash2,
} from 'lucide-react';
import type { Habit, Priority, Task, ThemeMode, ViewTab } from '../types';
import { getHabitColorMeta } from '../utils/colors';
import {
  calculateCurrentStreak,
  calculateWindowCompletionCount,
  formatFullToday,
  formatRelativeDue,
  getGreeting,
  getLastNDays,
  getTodayKey,
  isDueToday,
  isOverdue,
} from '../utils/dates';
import { ActivityChart } from './ActivityChart';
import { Heatmap } from './Heatmap';

interface DashboardViewProps {
  tasks: Task[];
  habits: Habit[];
  categories: string[];
  theme: ThemeMode;
  onQuickAddTask: (payload: {
    title: string;
    priority: Priority;
    dueDate: string | null;
    category: string;
  }) => void;
  onToggleTask: (taskId: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onRescheduleTask: (taskId: string, nextDueDate: string) => void;
  onToggleHabitDate: (habitId: string, dateKey: string) => void;
  onNavigate: (tab: ViewTab) => void;
  onOpenNewTask: () => void;
  onOpenNewHabit: () => void;
}

type DashTaskTab = 'focus' | 'today' | 'upcoming' | 'done';

const PRIORITY_CYCLE: Priority[] = ['medium', 'high', 'low'];
const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export function DashboardView({
  tasks,
  habits,
  categories,
  theme,
  onQuickAddTask,
  onToggleTask,
  onToggleSubtask,
  onEditTask,
  onDeleteTask,
  onRescheduleTask,
  onToggleHabitDate,
  onNavigate,
  onOpenNewTask,
  onOpenNewHabit,
}: DashboardViewProps) {
  const todayKey = getTodayKey();

  const [taskTab, setTaskTab] = useState<DashTaskTab>('focus');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState<Priority>('medium');
  const [quickCategory, setQuickCategory] = useState<string>(categories[0] ?? 'Work');
  const [expandedTaskIds, setExpandedTaskIds] = useState<Set<string>>(() => new Set());
  const [showAllUpcoming, setShowAllUpcoming] = useState(false);

  // Habit metrics
  const totalHabits = habits.length;
  const habitsDoneToday = habits.filter((h) => h.completedDates.includes(todayKey)).length;
  const todayHabitPct = totalHabits > 0 ? Math.round((habitsDoneToday / totalHabits) * 100) : 0;

  const habitStreaks = habits.map((h) => calculateCurrentStreak(h.completedDates, todayKey));
  const longestActiveStreak = habitStreaks.length > 0 ? Math.max(...habitStreaks) : 0;

  const sevenDayCheckIns = habits.reduce(
    (sum, h) => sum + calculateWindowCompletionCount(h.completedDates, 7, todayKey),
    0,
  );
  const sevenDayTarget = habits.reduce((sum, h) => sum + h.targetPerWeek, 0);
  const weeklyConsistencyPct =
    sevenDayTarget > 0 ? Math.min(100, Math.round((sevenDayCheckIns / sevenDayTarget) * 100)) : 0;

  // Mini 7-day habit spark bars for summary strip
  const last7Keys = useMemo(() => getLastNDays(7, todayKey), [todayKey]);
  const miniSparkBars = useMemo(() => {
    const maxCount = Math.max(1, habits.length);
    return last7Keys.map((key) => {
      const count = habits.filter((h) => h.completedDates.includes(key)).length;
      return { key, pct: Math.round((count / maxCount) * 100) };
    });
  }, [habits, last7Keys]);

  // Task partitions
  const {
    activeTasks,
    overdueTasks,
    todayOpenTasks,
    todayDoneTasks,
    upcomingTasks,
    completedTasks,
    todayTaskPct,
  } = useMemo(() => {
    const sortByPriorityThenDue = (a: Task, b: Task) => {
      if (PRIORITY_RANK[a.priority] !== PRIORITY_RANK[b.priority]) {
        return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      }
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return b.createdAt.localeCompare(a.createdAt);
    };

    const active = tasks.filter((t) => !t.completed);
    const done = tasks
      .filter((t) => t.completed)
      .sort((a, b) => (b.completedAt ?? b.createdAt).localeCompare(a.completedAt ?? a.createdAt));

    const overdue = active
      .filter((t) => isOverdue(t.dueDate, t.completed, todayKey))
      .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));

    const todayOpen = active
      .filter((t) => isDueToday(t.dueDate, todayKey))
      .sort(sortByPriorityThenDue);

    const todayDone = done.filter(
      (t) => t.completedAt === todayKey || isDueToday(t.dueDate, todayKey),
    );

    const upcoming = active
      .filter((t) => !isOverdue(t.dueDate, t.completed, todayKey) && !isDueToday(t.dueDate, todayKey))
      .sort((a, b) => {
        if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
          return a.dueDate.localeCompare(b.dueDate);
        }
        if (a.dueDate && !b.dueDate) return -1;
        if (!a.dueDate && b.dueDate) return 1;
        return sortByPriorityThenDue(a, b);
      });

    const todayScopeTotal = overdue.length + todayOpen.length + todayDone.length;
    const pct = todayScopeTotal > 0 ? Math.round((todayDone.length / todayScopeTotal) * 100) : 0;

    return {
      activeTasks: active,
      overdueTasks: overdue,
      todayOpenTasks: todayOpen,
      todayDoneTasks: todayDone,
      upcomingTasks: upcoming,
      completedTasks: done,
      todayTaskPct: pct,
    };
  }, [tasks, todayKey]);

  // Category completion breakdown
  const categoryStats = useMemo(
    () =>
      Array.from(
        tasks.reduce((map, t) => {
          const entry = map.get(t.category) ?? { category: t.category, total: 0, done: 0 };
          entry.total += 1;
          if (t.completed) entry.done += 1;
          map.set(t.category, entry);
          return map;
        }, new Map<string, { category: string; total: number; done: number }>()),
      )
        .map(([, val]) => val)
        .sort((a, b) => b.total - a.total),
    [tasks],
  );

  // SVG Ring math
  const radius = 17;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (todayHabitPct / 100) * circumference;

  const toggleExpandSubtasks = (taskId: string) => {
    setExpandedTaskIds((prev) => {
      const next = new Set(prev);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });
  };

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed) return;
    onQuickAddTask({
      title: trimmed,
      priority: quickPriority,
      dueDate: taskTab === 'upcoming' ? null : todayKey,
      category: categories.includes(quickCategory) ? quickCategory : categories[0] ?? 'Personal',
    });
    setQuickTitle('');
    if (taskTab === 'done') setTaskTab('today');
  };

  const cycleQuickPriority = () => {
    const idx = PRIORITY_CYCLE.indexOf(quickPriority);
    setQuickPriority(PRIORITY_CYCLE[(idx + 1) % PRIORITY_CYCLE.length]);
  };

  const renderTaskRow = (task: Task) => {
    const overdue = isOverdue(task.dueDate, task.completed, todayKey);
    const today = isDueToday(task.dueDate, todayKey);
    const hasSubtasks = task.subtasks.length > 0;
    const doneSubs = task.subtasks.filter((s) => s.completed).length;
    const isExpanded = expandedTaskIds.has(task.id);

    return (
      <div
        key={task.id}
        className={`dash-task-row${task.completed ? ' is-completed' : ''}`}
      >
        <button
          type="button"
          className={`task-checkbox priority-ring-${task.priority}${task.completed ? ' checked' : ''}`}
          onClick={() => onToggleTask(task.id)}
          aria-label={`Mark "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`}
          aria-pressed={task.completed}
          title={`Priority: ${task.priority}`}
        >
          <Check size={12} strokeWidth={3} />
        </button>

        <div className="dash-task-main">
          <div className="dash-task-top">
            <button
              type="button"
              className="dash-task-title-btn"
              onClick={() => onEditTask(task)}
              title="Click to edit task"
            >
              <span className="dash-task-title">{task.title}</span>
            </button>

            <div className="dash-task-right">
              {hasSubtasks && (
                <button
                  type="button"
                  className="subtask-toggle-pill"
                  onClick={() => toggleExpandSubtasks(task.id)}
                  aria-expanded={isExpanded}
                  title="Toggle subtasks"
                >
                  {isExpanded ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
                  <span>
                    {doneSubs}/{task.subtasks.length}
                  </span>
                </button>
              )}

              <span className="dash-task-category">{task.category}</span>

              {task.dueDate && (
                <span
                  className={`dash-task-due${
                    overdue ? ' is-overdue' : today && !task.completed ? ' is-today' : ''
                  }`}
                >
                  {formatRelativeDue(task.dueDate, todayKey)}
                </span>
              )}

              <div className="dash-task-actions">
                {overdue && (
                  <button
                    type="button"
                    className="btn-inline-action"
                    onClick={() => onRescheduleTask(task.id, todayKey)}
                    title="Move due date to today"
                    aria-label={`Reschedule "${task.title}" to today`}
                  >
                    <CalendarClock size={13} />
                    <span>Today</span>
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-ghost btn-icon-xs"
                  onClick={() => onEditTask(task)}
                  aria-label={`Edit "${task.title}"`}
                  title="Edit"
                >
                  <Edit3 size={13} />
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon-xs"
                  onClick={() => onDeleteTask(task.id)}
                  aria-label={`Delete "${task.title}"`}
                  title="Delete"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          </div>

          {task.notes && !task.completed && (
            <p className="dash-task-notes">{task.notes}</p>
          )}

          {hasSubtasks && isExpanded && (
            <div className="subtask-list">
              {task.subtasks.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  className={`subtask-item${sub.completed ? ' done' : ''}`}
                  onClick={() => onToggleSubtask(task.id, sub.id)}
                >
                  <span className="subtask-box" aria-hidden="true">
                    <Check size={10} strokeWidth={3} />
                  </span>
                  <span>{sub.title}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  const visibleUpcoming = showAllUpcoming ? upcomingTasks : upcomingTasks.slice(0, 4);
  const hasAnyFocusTask =
    overdueTasks.length > 0 || todayOpenTasks.length > 0 || upcomingTasks.length > 0;

  return (
    <div>
      <header className="page-header">
        <div>
          <div className="page-eyebrow">{formatFullToday()}</div>
          <h1 className="page-title">{getGreeting()}</h1>
          <p className="page-subtitle">
            {habitsDoneToday} of {totalHabits} habits checked in · {todayDoneTasks.length} tasks
            completed today
            {overdueTasks.length > 0 ? ` · ${overdueTasks.length} overdue` : ''}
          </p>
        </div>
        <div className="page-actions">
          <button id="dash-add-habit" type="button" className="btn" onClick={onOpenNewHabit}>
            <Plus size={15} />
            New Habit
          </button>
          <button
            id="dash-add-task"
            type="button"
            className="btn btn-primary"
            onClick={onOpenNewTask}
          >
            <Plus size={15} />
            New Task
          </button>
        </div>
      </header>

      {/* Unified Editorial Summary Strip */}
      <section className="summary-strip" aria-label="Daily progress summary">
        <div className="summary-cell">
          <div className="summary-cell-body">
            <div className="summary-label">Today&apos;s Habits</div>
            <div className="summary-value">
              {habitsDoneToday}
              <span className="summary-denom">/{totalHabits}</span>
            </div>
            <div className="summary-meta">
              {totalHabits === 0
                ? 'No habits yet'
                : habitsDoneToday === totalHabits
                  ? 'All checked in'
                  : `${totalHabits - habitsDoneToday} remaining`}
            </div>
          </div>
          <div className="ring-wrap" aria-hidden="true">
            <svg width="44" height="44" viewBox="0 0 44 44">
              <circle
                cx="22"
                cy="22"
                r={radius}
                fill="none"
                stroke="var(--bg-surface-subtle)"
                strokeWidth="4"
              />
              <circle
                cx="22"
                cy="22"
                r={radius}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 22 22)"
                style={{ transition: 'stroke-dashoffset 320ms var(--ease-out)' }}
              />
            </svg>
            <span className="ring-text">{todayHabitPct}%</span>
          </div>
        </div>

        <div className="summary-cell">
          <div className="summary-cell-body">
            <div className="summary-label">Tasks Today</div>
            <div className="summary-value">
              {todayDoneTasks.length}
              <span className="summary-denom">
                /{overdueTasks.length + todayOpenTasks.length + todayDoneTasks.length}
              </span>
            </div>
            <div className="summary-meta">
              {overdueTasks.length > 0
                ? `${overdueTasks.length} overdue · ${activeTasks.length} open total`
                : `${activeTasks.length} open total`}
            </div>
          </div>
          <div className="summary-bar-col" aria-hidden="true">
            <span className="summary-pct">{todayTaskPct}%</span>
            <div className="summary-bar-track">
              <div className="summary-bar-fill" style={{ width: `${todayTaskPct}%` }} />
            </div>
          </div>
        </div>

        <div className="summary-cell">
          <div className="summary-cell-body">
            <div className="summary-label">Longest Active Streak</div>
            <div className="summary-value">
              {longestActiveStreak}
              <span className="summary-denom"> days</span>
            </div>
            <div className="summary-meta">
              {longestActiveStreak > 0 ? 'Active daily momentum' : 'Check in to start'}
            </div>
          </div>
          <div className="summary-flame-badge" aria-hidden="true">
            <Flame size={18} />
          </div>
        </div>

        <div className="summary-cell">
          <div className="summary-cell-body">
            <div className="summary-label">7-Day Consistency</div>
            <div className="summary-value">{weeklyConsistencyPct}%</div>
            <div className="summary-meta">
              {sevenDayCheckIns} of {sevenDayTarget} weekly goals
            </div>
          </div>
          <div className="mini-spark" aria-hidden="true">
            {miniSparkBars.map((bar) => (
              <span
                key={bar.key}
                className="mini-spark-bar"
                style={{
                  height: `${Math.max(18, bar.pct)}%`,
                  opacity: bar.pct > 0 ? 0.35 + (bar.pct / 100) * 0.65 : 0.16,
                }}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Primary Action Workspace: Tasks (left, wider) + Today's Habits (right) */}
      <section className="dashboard-split">
        {/* Tasks Panel */}
        <div className="card card-flush">
          <div className="panel-header">
            <div className="panel-header-top">
              <div>
                <h2 className="card-title">Tasks</h2>
                <p className="card-subtitle">
                  {overdueTasks.length > 0
                    ? `${overdueTasks.length} overdue · ${todayOpenTasks.length} due today`
                    : `${todayOpenTasks.length} due today · ${upcomingTasks.length} upcoming`}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('tasks')}
              >
                All tasks
                <ArrowRight size={14} />
              </button>
            </div>

            <div className="panel-tabs-row">
              <div className="segmented" role="tablist" aria-label="Dashboard task views">
                {(
                  [
                    { id: 'focus', label: 'Focus', count: activeTasks.length },
                    {
                      id: 'today',
                      label: 'Today',
                      count: overdueTasks.length + todayOpenTasks.length,
                    },
                    { id: 'upcoming', label: 'Upcoming', count: upcomingTasks.length },
                    { id: 'done', label: 'Done', count: completedTasks.length },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    id={`dash-task-tab-${tab.id}`}
                    type="button"
                    role="tab"
                    aria-selected={taskTab === tab.id}
                    className={`segmented-btn${taskTab === tab.id ? ' active' : ''}`}
                    onClick={() => setTaskTab(tab.id)}
                  >
                    <span>{tab.label}</span>
                    {tab.count > 0 && <span className="tab-count">{tab.count}</span>}
                  </button>
                ))}
              </div>
            </div>

            {/* Inline Quick Add */}
            <form className="dash-quick-add" onSubmit={handleQuickSubmit}>
              <Plus size={15} className="dash-quick-add-icon" aria-hidden="true" />
              <input
                id="dash-quick-task-input"
                type="text"
                className="dash-quick-add-input"
                placeholder={
                  taskTab === 'upcoming'
                    ? 'Add an upcoming task and press Enter...'
                    : 'Add a task for today and press Enter...'
                }
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                aria-label="Quick add task on dashboard"
              />
              <button
                type="button"
                className={`priority-cycle-btn priority-${quickPriority}`}
                onClick={cycleQuickPriority}
                title={`Priority: ${quickPriority} (click to cycle)`}
                aria-label={`Cycle task priority, currently ${quickPriority}`}
              >
                <Flag size={12} />
                <span>{quickPriority.charAt(0).toUpperCase() + quickPriority.slice(1)}</span>
              </button>
              <select
                className="dash-quick-select"
                value={quickCategory}
                onChange={(e) => setQuickCategory(e.target.value)}
                aria-label="Quick add category"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <button
                id="dash-quick-task-submit"
                type="submit"
                className="btn btn-primary btn-xs"
                disabled={!quickTitle.trim()}
              >
                Add
              </button>
            </form>
          </div>

          {/* Task List Content */}
          <div className="panel-list-body">
            {taskTab === 'focus' && (
              <>
                {!hasAnyFocusTask ? (
                  <div className="empty-state">
                    <div className="empty-state-title">All clear</div>
                    <p className="empty-state-desc">
                      Every open task is checked off. Type above to capture your next priority.
                    </p>
                  </div>
                ) : (
                  <>
                    {overdueTasks.length > 0 && (
                      <div className="task-group">
                        <div className="task-group-header is-overdue">
                          <span>Overdue</span>
                          <span className="task-group-count">{overdueTasks.length}</span>
                        </div>
                        <div className="hairline-list">{overdueTasks.map(renderTaskRow)}</div>
                      </div>
                    )}

                    {todayOpenTasks.length > 0 && (
                      <div className="task-group">
                        <div className="task-group-header is-today">
                          <span>Today</span>
                          <span className="task-group-count">{todayOpenTasks.length}</span>
                        </div>
                        <div className="hairline-list">{todayOpenTasks.map(renderTaskRow)}</div>
                      </div>
                    )}

                    {upcomingTasks.length > 0 && (
                      <div className="task-group">
                        <div className="task-group-header">
                          <span>Up Next</span>
                          <span className="task-group-count">{upcomingTasks.length}</span>
                        </div>
                        <div className="hairline-list">{visibleUpcoming.map(renderTaskRow)}</div>
                        {upcomingTasks.length > 4 && (
                          <button
                            type="button"
                            className="show-more-row"
                            onClick={() => setShowAllUpcoming((v) => !v)}
                          >
                            {showAllUpcoming
                              ? 'Show fewer upcoming tasks'
                              : `Show ${upcomingTasks.length - 4} more upcoming tasks`}
                          </button>
                        )}
                      </div>
                    )}
                  </>
                )}
              </>
            )}

            {taskTab === 'today' && (
              <>
                {overdueTasks.length === 0 &&
                todayOpenTasks.length === 0 &&
                todayDoneTasks.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-title">Nothing scheduled for today</div>
                    <p className="empty-state-desc">
                      Add a task above or pull something from Upcoming to plan your day.
                    </p>
                  </div>
                ) : (
                  <>
                    {overdueTasks.length > 0 && (
                      <div className="task-group">
                        <div className="task-group-header is-overdue">
                          <span>Overdue</span>
                          <span className="task-group-count">{overdueTasks.length}</span>
                        </div>
                        <div className="hairline-list">{overdueTasks.map(renderTaskRow)}</div>
                      </div>
                    )}

                    {todayOpenTasks.length > 0 && (
                      <div className="task-group">
                        <div className="task-group-header is-today">
                          <span>Due Today</span>
                          <span className="task-group-count">{todayOpenTasks.length}</span>
                        </div>
                        <div className="hairline-list">{todayOpenTasks.map(renderTaskRow)}</div>
                      </div>
                    )}

                    {todayDoneTasks.length > 0 && (
                      <div className="task-group">
                        <div className="task-group-header">
                          <span>Completed Today</span>
                          <span className="task-group-count">{todayDoneTasks.length}</span>
                        </div>
                        <div className="hairline-list">{todayDoneTasks.map(renderTaskRow)}</div>
                      </div>
                    )}
                  </>
                )}
              </>
            )}

            {taskTab === 'upcoming' && (
              <>
                {upcomingTasks.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-title">No upcoming tasks</div>
                    <p className="empty-state-desc">
                      Future-dated and undated open tasks will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="hairline-list">{upcomingTasks.map(renderTaskRow)}</div>
                )}
              </>
            )}

            {taskTab === 'done' && (
              <>
                {completedTasks.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-title">No completed tasks yet</div>
                    <p className="empty-state-desc">
                      Check off a task to track your completed wins here.
                    </p>
                  </div>
                ) : (
                  <div className="hairline-list">
                    {completedTasks.slice(0, 8).map(renderTaskRow)}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Today's Habits Companion Panel */}
        <div className="card card-flush">
          <div className="panel-header">
            <div className="panel-header-top">
              <div>
                <h2 className="card-title">Today&apos;s Habits</h2>
                <p className="card-subtitle">
                  {habitsDoneToday} of {totalHabits} completed today
                </p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('habits')}
              >
                All habits
                <ArrowRight size={14} />
              </button>
            </div>
            {totalHabits > 0 && (
              <div className="panel-progress-track" aria-hidden="true">
                <div
                  className="panel-progress-fill"
                  style={{ width: `${todayHabitPct}%` }}
                />
              </div>
            )}
          </div>

          <div className="panel-list-body">
            {habits.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-title">No habits tracked yet</div>
                <p className="empty-state-desc">
                  Start with one small daily habit to build a streak.
                </p>
                <button type="button" className="btn btn-primary btn-sm" onClick={onOpenNewHabit}>
                  <Plus size={14} />
                  Create Habit
                </button>
              </div>
            ) : (
              <div className="hairline-list">
                {habits.map((habit) => {
                  const isDone = habit.completedDates.includes(todayKey);
                  const streak = calculateCurrentStreak(habit.completedDates, todayKey);
                  const colorMeta = getHabitColorMeta(habit.color);
                  const activeBg = theme === 'dark' ? colorMeta.darkHex : colorMeta.hex;

                  return (
                    <div
                      key={habit.id}
                      className={`dash-habit-row${isDone ? ' is-done' : ''}`}
                    >
                      <button
                        type="button"
                        className={`habit-check-btn${isDone ? ' checked' : ''}`}
                        style={
                          isDone
                            ? { backgroundColor: activeBg }
                            : { borderColor: activeBg }
                        }
                        onClick={() => onToggleHabitDate(habit.id, todayKey)}
                        aria-label={`Mark "${habit.name}" as ${isDone ? 'incomplete' : 'complete'} today`}
                        aria-pressed={isDone}
                      >
                        <Check size={14} strokeWidth={3} />
                      </button>

                      <button
                        type="button"
                        className="dash-habit-info"
                        onClick={() => onToggleHabitDate(habit.id, todayKey)}
                      >
                        <span className="dash-habit-name">{habit.name}</span>
                        {habit.description && (
                          <span className="dash-habit-cue">{habit.description}</span>
                        )}
                      </button>

                      <span
                        className={`streak-pill${streak === 0 ? ' zero' : ''}`}
                        title={`Current streak: ${streak} days`}
                      >
                        <Flame size={12} />
                        {streak}d
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Insights & Consistency */}
      <div className="section-divider-label">Progress &amp; Consistency</div>

      <section className="analytics-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">14-Day Activity</h2>
              <p className="card-subtitle">Daily habit check-ins &amp; completed tasks</p>
            </div>
            <div className="chart-legend">
              <span>
                <span className="legend-dot" style={{ background: 'var(--chart-habits)' }} />
                Habits
              </span>
              <span>
                <span className="legend-dot" style={{ background: 'var(--chart-tasks)' }} />
                Tasks
              </span>
            </div>
          </div>
          <ActivityChart habits={habits} tasks={tasks} days={14} />
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Tasks by Category</h2>
              <p className="card-subtitle">Completion progress across categories</p>
            </div>
          </div>

          {categoryStats.length === 0 ? (
            <div className="empty-state" style={{ padding: '24px 12px' }}>
              <p className="empty-state-desc" style={{ margin: 0 }}>
                Create tasks to see progress by category.
              </p>
            </div>
          ) : (
            <div className="category-bars">
              {categoryStats.map((item) => {
                const pct = item.total > 0 ? Math.round((item.done / item.total) * 100) : 0;
                return (
                  <div key={item.category}>
                    <div className="cat-row-head">
                      <span style={{ fontWeight: 500 }}>{item.category}</span>
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: 12,
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {item.done}/{item.total} ({pct}%)
                      </span>
                    </div>
                    <div className="cat-track">
                      <div className="cat-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Contribution Heatmap */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Habit Activity Heatmap</h2>
            <p className="card-subtitle">Combined daily consistency over the last 16 weeks</p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onNavigate('habits')}
          >
            Inspect per habit
            <ArrowRight size={14} />
          </button>
        </div>
        <Heatmap habits={habits} selectedHabitId="all" theme={theme} numWeeks={16} />
      </section>
    </div>
  );
}
