import { useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import type { Priority, Subtask, Task } from '../types';
import { addDays, getTodayKey } from '../utils/dates';
import { createId } from '../utils/storage';

interface TaskModalProps {
  initialTask: Task | null;
  categories: string[];
  onSave: (taskData: {
    id?: string;
    title: string;
    notes: string;
    priority: Priority;
    dueDate: string | null;
    category: string;
    subtasks: Subtask[];
  }) => void;
  onClose: () => void;
}

export function TaskModal({ initialTask, categories, onSave, onClose }: TaskModalProps) {
  const todayKey = getTodayKey();

  const [title, setTitle] = useState(initialTask?.title ?? '');
  const [notes, setNotes] = useState(initialTask?.notes ?? '');
  const [priority, setPriority] = useState<Priority>(initialTask?.priority ?? 'medium');
  const [dueDate, setDueDate] = useState<string>(initialTask?.dueDate ?? todayKey);
  const [category, setCategory] = useState<string>(
    initialTask?.category ?? categories[0] ?? 'Personal',
  );
  const [customCategory, setCustomCategory] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);
  const [subtasks, setSubtasks] = useState<Subtask[]>(initialTask?.subtasks ?? []);
  const [newSubtask, setNewSubtask] = useState('');

  const handleAddSubtask = () => {
    const trimmed = newSubtask.trim();
    if (!trimmed) return;
    setSubtasks((prev) => [...prev, { id: createId('sub'), title: trimmed, completed: false }]);
    setNewSubtask('');
  };

  const handleToggleSubtask = (id: string) => {
    setSubtasks((prev) =>
      prev.map((s) => (s.id === id ? { ...s, completed: !s.completed } : s)),
    );
  };

  const handleRemoveSubtask = (id: string) => {
    setSubtasks((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;
    const resolvedCategory =
      addingCategory && customCategory.trim() ? customCategory.trim() : category;

    onSave({
      id: initialTask?.id,
      title: trimmedTitle,
      notes: notes.trim(),
      priority,
      dueDate: dueDate || null,
      category: resolvedCategory,
      subtasks,
    });
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal">
        <div className="modal-header">
          <h2 id="task-modal-title" className="modal-title">
            {initialTask ? 'Edit Task' : 'New Task'}
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={17} />
          </button>
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="task-title-input" className="field-label">
              Title
            </label>
            <input
              id="task-title-input"
              type="text"
              className="input"
              placeholder="What needs to get done?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
              required
            />
          </div>

          <div>
            <label htmlFor="task-notes-input" className="field-label">
              Notes
            </label>
            <textarea
              id="task-notes-input"
              className="textarea"
              rows={3}
              placeholder="Optional context, links, or acceptance notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="form-row-2">
            <div>
              <label htmlFor="task-priority-select" className="field-label">
                Priority
              </label>
              <select
                id="task-priority-select"
                className="select"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div>
              <label htmlFor="task-category-select" className="field-label">
                Category
              </label>
              {addingCategory ? (
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    type="text"
                    className="input"
                    placeholder="Category name"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    autoFocus
                  />
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setAddingCategory(false);
                      setCustomCategory('');
                    }}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <select
                  id="task-category-select"
                  className="select"
                  value={category}
                  onChange={(e) => {
                    if (e.target.value === '__new__') {
                      setAddingCategory(true);
                    } else {
                      setCategory(e.target.value);
                    }
                  }}
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value="__new__">+ New category...</option>
                </select>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="task-due-input" className="field-label">
              Due Date
            </label>
            <input
              id="task-due-input"
              type="date"
              className="input"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
            <div className="chip-row">
              <button
                type="button"
                className="chip"
                onClick={() => setDueDate(todayKey)}
              >
                Today
              </button>
              <button
                type="button"
                className="chip"
                onClick={() => setDueDate(addDays(todayKey, 1))}
              >
                Tomorrow
              </button>
              <button
                type="button"
                className="chip"
                onClick={() => setDueDate(addDays(todayKey, 7))}
              >
                Next Week
              </button>
              <button type="button" className="chip" onClick={() => setDueDate('')}>
                No Date
              </button>
            </div>
          </div>

          <div>
            <span className="field-label">Subtasks ({subtasks.length})</span>
            <div style={{ display: 'flex', gap: 6, marginBottom: subtasks.length ? 8 : 0 }}>
              <input
                type="text"
                className="input"
                placeholder="Add a step and press +"
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
              />
              <button
                type="button"
                className="btn"
                onClick={handleAddSubtask}
                disabled={!newSubtask.trim()}
                aria-label="Add subtask"
              >
                <Plus size={15} />
              </button>
            </div>

            {subtasks.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {subtasks.map((sub) => (
                  <div
                    key={sub.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      padding: '6px 9px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-surface-subtle)',
                    }}
                  >
                    <button
                      type="button"
                      className={`subtask-item${sub.completed ? ' done' : ''}`}
                      style={{ flex: 1 }}
                      onClick={() => handleToggleSubtask(sub.id)}
                    >
                      <span className="subtask-box">
                        <Check size={10} strokeWidth={3} />
                      </span>
                      <span>{sub.title}</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      style={{ width: 24, height: 24 }}
                      onClick={() => handleRemoveSubtask(sub.id)}
                      aria-label={`Remove subtask "${sub.title}"`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button
              id="save-task-btn"
              type="submit"
              className="btn btn-primary"
              disabled={!title.trim()}
            >
              {initialTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
