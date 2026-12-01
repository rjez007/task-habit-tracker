import { ArrowRight, Check, Flame, Plus } from 'lucide-react';
import type { Habit, Task, ThemeMode, ViewTab } from '../types';
import { getHabitColorMeta } from '../utils/colors';
import {
  calculateCurrentStreak,
  calculateWindowCompletionCount,
  formatFullToday,
  formatRelativeDue,
  getGreeting,
  getTodayKey,
  isDueToday,
  isOverdue,
} from '../utils/dates';
import { ActivityChart } from './ActivityChart';
import { Heatmap } from './Heatmap';

interface DashboardViewProps {
  tasks: Task[];
  habits: Habit[];
  theme: ThemeMode;
  onToggleTask: (taskId: string) => void;
  onToggleHabitDate: (habitId: string, dateKey: string) => void;
  onNavigate: (tab: ViewTab) => void;
  onOpenNewTask: () => void;
  onOpenNewHabit: () => void;
}

export function DashboardView({
  tasks,
  habits,
  theme,
  onToggleTask,
  onToggleHabitDate,
  onNavigate,
  onOpenNewTask,
  onOpenNewHabit,
}: DashboardViewProps) {
  const todayKey = getTodayKey();

  // Habit stats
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

  // Task stats
  const activeTasks = tasks.filter((t) => !t.completed);
  const overdueTasks = activeTasks.filter((t) => isOverdue(t.dueDate, t.completed, todayKey));
  const dueTodayTasks = activeTasks.filter((t) => isDueToday(t.dueDate, todayKey));
  const completedTasks = tasks.filter((t) => t.completed);

  // Focus tasks: prioritize overdue -> due today -> high priority -> earliest due date
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  const focusTasks = [...activeTasks]
    .sort((a, b) => {
      const aOver = isOverdue(a.dueDate, a.completed, todayKey) ? 0 : 1;
      const bOver = isOverdue(b.dueDate, b.completed, todayKey) ? 0 : 1;
      if (aOver !== bOver) return aOver - bOver;

      const aToday = isDueToday(a.dueDate, todayKey) ? 0 : 1;
      const bToday = isDueToday(b.dueDate, todayKey) ? 0 : 1;
      if (aToday !== bToday) return aToday - bToday;

      if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      }
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return 0;
    })
    .slice(0, 5);

  // Category completion breakdown
  const categoryStats = Array.from(
    tasks.reduce((map, t) => {
      const entry = map.get(t.category) ?? { category: t.category, total: 0, done: 0 };
      entry.total += 1;
      if (t.completed) entry.done += 1;
      map.set(t.category, entry);
      return map;
    }, new Map<string, { category: string; total: number; done: number }>()),
  )
    .map(([, val]) => val)
    .sort((a, b) => b.total - a.total);

  // SVG Ring math
  const radius = 19;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (todayHabitPct / 100) * circumference;

  return (
    <div>
      <header className="page-header">
        <div>
          <div className="page-eyebrow">{formatFullToday()}</div>
          <h1 className="page-title">{getGreeting()}</h1>
          <p className="page-subtitle">
            {habitsDoneToday} of {totalHabits} habits checked in today · {dueTodayTasks.length}{' '}
            {dueTodayTasks.length === 1 ? 'task' : 'tasks'} due today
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

      {/* KPI Metrics Row */}
      <section className="kpi-grid" aria-label="Key progress metrics">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Today&apos;s Habits</div>
            <div className="kpi-value">
              {habitsDoneToday}/{totalHabits}
            </div>
            <div className="kpi-meta">
              {totalHabits === 0
                ? 'Add a daily habit'
                : habitsDoneToday === totalHabits
                  ? 'All done for today'
                  : `${totalHabits - habitsDoneToday} remaining`}
            </div>
          </div>
          <div className="ring-wrap" aria-hidden="true">
            <svg width="48" height="48" viewBox="0 0 48 48">
              <circle
                cx="24"
                cy="24"
                r={radius}
                fill="none"
                stroke="var(--bg-surface-subtle)"
                strokeWidth="4.5"
              />
              <circle
                cx="24"
                cy="24"
                r={radius}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 24 24)"
                style={{ transition: 'stroke-dashoffset 320ms var(--ease-out)' }}
              />
            </svg>
            <span className="ring-text">{todayHabitPct}%</span>
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Open Tasks</div>
            <div className="kpi-value">{activeTasks.length}</div>
            <div className="kpi-meta">
              {overdueTasks.length > 0
                ? `${overdueTasks.length} overdue · ${completedTasks.length} done`
                : `${completedTasks.length} completed total`}
            </div>
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Longest Active Streak</div>
            <div className="kpi-value">
              {longestActiveStreak}
              <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-tertiary)' }}>
                {' '}
                days
              </span>
            </div>
            <div className="kpi-meta">
              {longestActiveStreak > 0 ? 'Keep momentum going' : 'Check in to start a streak'}
            </div>
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">7-Day Consistency</div>
            <div className="kpi-value">{weeklyConsistencyPct}%</div>
            <div className="kpi-meta">
              {sevenDayCheckIns} of {sevenDayTarget} weekly goals
            </div>
          </div>
        </div>
      </section>

      {/* Daily Check-in + Priority Tasks */}
      <section className="dashboard-split">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Today&apos;s Habits</h2>
              <p className="card-subtitle">Click to check in for today</p>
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

          {habits.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-title">No habits tracked yet</div>
              <p className="empty-state-desc">Start with one small daily habit to build a streak.</p>
              <button type="button" className="btn btn-primary btn-sm" onClick={onOpenNewHabit}>
                <Plus size={14} />
                Create Habit
              </button>
            </div>
          ) : (
            <div className="check-list">
              {habits.map((habit) => {
                const isDone = habit.completedDates.includes(todayKey);
                const streak = calculateCurrentStreak(habit.completedDates, todayKey);
                const colorMeta = getHabitColorMeta(habit.color);
                const activeBg = theme === 'dark' ? colorMeta.darkHex : colorMeta.hex;

                return (
                  <div key={habit.id} className={`habit-quick-row${isDone ? ' done' : ''}`}>
                    <button
                      type="button"
                      className={`habit-check-btn${isDone ? ' checked' : ''}`}
                      style={isDone ? { backgroundColor: activeBg } : undefined}
                      onClick={() => onToggleHabitDate(habit.id, todayKey)}
                      aria-label={`Mark "${habit.name}" as ${isDone ? 'incomplete' : 'complete'} today`}
                      aria-pressed={isDone}
                    >
                      <Check size={14} strokeWidth={3} />
                    </button>

                    <button
                      type="button"
                      className="habit-quick-info"
                      onClick={() => onToggleHabitDate(habit.id, todayKey)}
                    >
                      <span
                        className="habit-dot"
                        style={{ backgroundColor: activeBg }}
                        aria-hidden="true"
                      />
                      <span className="habit-name-text">{habit.name}</span>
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

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Focus Tasks</h2>
              <p className="card-subtitle">Up next by urgency &amp; priority</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('tasks')}
            >
              Manage all
              <ArrowRight size={14} />
            </button>
          </div>

          {focusTasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-title">You&apos;re all caught up</div>
              <p className="empty-state-desc">No open tasks remaining. Add a new one whenever ready.</p>
              <button type="button" className="btn btn-primary btn-sm" onClick={onOpenNewTask}>
                <Plus size={14} />
                Add Task
              </button>
            </div>
          ) : (
            <div className="check-list">
              {focusTasks.map((task) => {
                const overdue = isOverdue(task.dueDate, task.completed, todayKey);
                const today = isDueToday(task.dueDate, todayKey);
                const doneSubs = task.subtasks.filter((s) => s.completed).length;

                return (
                  <div key={task.id} className="task-row" style={{ padding: '10px 12px' }}>
                    <button
                      type="button"
                      className="task-checkbox"
                      onClick={() => onToggleTask(task.id)}
                      aria-label={`Complete "${task.title}"`}
                    >
                      <Check size={13} strokeWidth={3} />
                    </button>
                    <div className="task-body">
                      <div className="task-title">{task.title}</div>
                      <div className="task-meta">
                        <span className={`tag priority-${task.priority}`}>
                          {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                        </span>
                        <span className="tag">{task.category}</span>
                        {task.dueDate && (
                          <span
                            className={`tag tag-mono${
                              overdue ? ' due-overdue' : today ? ' due-today' : ''
                            }`}
                          >
                            {formatRelativeDue(task.dueDate, todayKey)}
                          </span>
                        )}
                        {task.subtasks.length > 0 && (
                          <span className="tag tag-mono">
                            {doneSubs}/{task.subtasks.length} steps
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Analytics Charts */}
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
