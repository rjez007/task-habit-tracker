import { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Edit3,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { Priority, Task } from '../types';
import { formatRelativeDue, getTodayKey, isDueToday, isOverdue } from '../utils/dates';

interface TasksViewProps {
  tasks: Task[];
  categories: string[];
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
  onClearCompleted: () => void;
  onOpenNewTaskModal: () => void;
}

type StatusFilter = 'all' | 'active' | 'completed' | 'overdue';
type SortOption = 'smart' | 'dueDate' | 'priority' | 'newest';

export function TasksView({
  tasks,
  categories,
  onQuickAddTask,
  onToggleTask,
  onToggleSubtask,
  onEditTask,
  onDeleteTask,
  onClearCompleted,
  onOpenNewTaskModal,
}: TasksViewProps) {
  const todayKey = getTodayKey();

  // Quick-add form state
  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState<Priority>('medium');
  const [quickCategory, setQuickCategory] = useState<string>(categories[0] ?? 'Personal');
  const [quickDueDate, setQuickDueDate] = useState<string>(todayKey);

  // Filter & sort state
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('active');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('smart');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  const counts = useMemo(() => {
    let active = 0;
    let completed = 0;
    let overdue = 0;
    for (const t of tasks) {
      if (t.completed) {
        completed += 1;
      } else {
        active += 1;
        if (isOverdue(t.dueDate, t.completed, todayKey)) {
          overdue += 1;
        }
      }
    }
    return { all: tasks.length, active, completed, overdue };
  }, [tasks, todayKey]);

  const filteredTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const priorityRank: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

    return tasks
      .filter((t) => {
        if (statusFilter === 'active' && t.completed) return false;
        if (statusFilter === 'completed' && !t.completed) return false;
        if (statusFilter === 'overdue' && !isOverdue(t.dueDate, t.completed, todayKey)) return false;
        if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
        if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
        if (query) {
          const hay = `${t.title} ${t.notes} ${t.category}`.toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') {
          return b.createdAt.localeCompare(a.createdAt);
        }
        if (sortBy === 'priority') {
          if (a.completed !== b.completed) return a.completed ? 1 : -1;
          return priorityRank[a.priority] - priorityRank[b.priority];
        }
        if (sortBy === 'dueDate') {
          if (a.completed !== b.completed) return a.completed ? 1 : -1;
          if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
          if (a.dueDate) return -1;
          if (b.dueDate) return 1;
          return priorityRank[a.priority] - priorityRank[b.priority];
        }
        // Smart sort: open first -> overdue -> due today -> priority -> due date
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        const aOver = isOverdue(a.dueDate, a.completed, todayKey) ? 0 : 1;
        const bOver = isOverdue(b.dueDate, b.completed, todayKey) ? 0 : 1;
        if (aOver !== bOver) return aOver - bOver;
        if (priorityRank[a.priority] !== priorityRank[b.priority]) {
          return priorityRank[a.priority] - priorityRank[b.priority];
        }
        if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        if (a.dueDate) return -1;
        if (b.dueDate) return 1;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [tasks, statusFilter, priorityFilter, categoryFilter, sortBy, searchQuery, todayKey]);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed) return;
    onQuickAddTask({
      title: trimmed,
      priority: quickPriority,
      dueDate: quickDueDate || null,
      category: quickCategory,
    });
    setQuickTitle('');
  };

  const toggleExpand = (taskId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Tasks</h1>
          <p className="page-subtitle">
            {counts.active} active · {counts.completed} completed
            {counts.overdue > 0 ? ` · ${counts.overdue} overdue` : ''}
          </p>
        </div>
        <div className="page-actions">
          {counts.completed > 0 && (
            <button
              id="clear-completed-btn"
              type="button"
              className="btn"
              onClick={onClearCompleted}
            >
              Clear Completed ({counts.completed})
            </button>
          )}
          <button
            id="tasks-new-modal-btn"
            type="button"
            className="btn btn-primary"
            onClick={onOpenNewTaskModal}
          >
            <Plus size={15} />
            Detailed Task
          </button>
        </div>
      </header>

      {/* Inline Quick Add Bar */}
      <form className="quick-add-bar" onSubmit={handleQuickSubmit}>
        <input
          id="quick-add-task-input"
          type="text"
          className="quick-add-input"
          placeholder="Add a task quickly and press Enter..."
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          aria-label="Quick add task title"
        />
        <select
          className="select select-compact"
          value={quickPriority}
          onChange={(e) => setQuickPriority(e.target.value as Priority)}
          aria-label="Quick add priority"
        >
          <option value="high">High priority</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select
          className="select select-compact"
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
        <input
          type="date"
          className="select select-compact"
          value={quickDueDate}
          onChange={(e) => setQuickDueDate(e.target.value)}
          aria-label="Quick add due date"
        />
        <button
          id="quick-add-submit"
          type="submit"
          className="btn btn-primary btn-sm"
          disabled={!quickTitle.trim()}
        >
          <Plus size={14} />
          Add
        </button>
      </form>

      {/* Filters & Search Toolbar */}
      <div className="toolbar">
        <div className="segmented" role="tablist" aria-label="Filter tasks by status">
          {(
            [
              { id: 'active', label: `Active (${counts.active})` },
              { id: 'all', label: `All (${counts.all})` },
              { id: 'overdue', label: `Overdue (${counts.overdue})` },
              { id: 'completed', label: `Done (${counts.completed})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.id}
              className={`segmented-btn${statusFilter === tab.id ? ' active' : ''}`}
              onClick={() => setStatusFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="filter-controls">
          <div className="search-wrap">
            <Search size={14} className="search-icon" aria-hidden="true" />
            <input
              id="task-search-input"
              type="search"
              className="input search-input"
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search tasks"
            />
          </div>

          <select
            className="select select-compact"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as Priority | 'all')}
            aria-label="Filter by priority"
          >
            <option value="all">All priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            className="select select-compact"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="all">All categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            className="select select-compact"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort tasks"
          >
            <option value="smart">Sort: Smart</option>
            <option value="dueDate">Sort: Due Date</option>
            <option value="priority">Sort: Priority</option>
            <option value="newest">Sort: Newest</option>
          </select>
        </div>
      </div>

      {/* Task List */}
      {filteredTasks.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-title">No matching tasks</div>
          <p className="empty-state-desc">
            {searchQuery || priorityFilter !== 'all' || categoryFilter !== 'all'
              ? 'Try clearing one of your active filters.'
              : 'Use the quick-add bar above to capture your next task.'}
          </p>
          {(searchQuery || priorityFilter !== 'all' || categoryFilter !== 'all') && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setSearchQuery('');
                setPriorityFilter('all');
                setCategoryFilter('all');
                setStatusFilter('all');
              }}
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="card card-flush">
          <div className="hairline-list">
            {filteredTasks.map((task) => {
              const overdue = isOverdue(task.dueDate, task.completed, todayKey);
              const today = isDueToday(task.dueDate, todayKey);
              const hasSubtasks = task.subtasks.length > 0;
              const doneSubtasks = task.subtasks.filter((s) => s.completed).length;
              const isExpanded = expandedIds.has(task.id);

              return (
                <article
                  key={task.id}
                  className={`task-row task-row-flat${task.completed ? ' completed' : ''}`}
                >
                  <button
                    type="button"
                    className={`task-checkbox priority-ring-${task.priority}${task.completed ? ' checked' : ''}`}
                    onClick={() => onToggleTask(task.id)}
                    aria-label={`Mark "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`}
                    aria-pressed={task.completed}
                    title={`Priority: ${task.priority}`}
                  >
                    <Check size={13} strokeWidth={3} />
                  </button>

                  <div className="task-body">
                    <div className="task-title-line">
                      <button
                        type="button"
                        className="dash-task-title-btn"
                        onClick={() => onEditTask(task)}
                        title="Click to edit task"
                      >
                        <span className="task-title">{task.title}</span>
                      </button>
                    </div>
                    {task.notes && <p className="task-notes">{task.notes}</p>}

                    <div className="task-meta">
                      <span className={`tag priority-${task.priority}`}>
                        {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                      </span>
                      <span className="tag">{task.category}</span>
                      {task.dueDate && (
                        <span
                          className={`tag tag-mono${
                            overdue ? ' due-overdue' : today && !task.completed ? ' due-today' : ''
                          }`}
                        >
                          {formatRelativeDue(task.dueDate, todayKey)}
                        </span>
                      )}
                      {hasSubtasks && (
                        <button
                          type="button"
                          className="subtask-toggle-pill"
                          onClick={() => toggleExpand(task.id)}
                          aria-expanded={isExpanded}
                        >
                          {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                          {doneSubtasks}/{task.subtasks.length} steps
                        </button>
                      )}
                    </div>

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

                  <div className="task-actions">
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      onClick={() => onEditTask(task)}
                      aria-label={`Edit "${task.title}"`}
                      title="Edit task"
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Delete "${task.title}"`}
                      title="Delete task"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
