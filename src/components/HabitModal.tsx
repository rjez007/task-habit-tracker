import { useState } from 'react';
import { Check, X } from 'lucide-react';
import type { Habit, HabitColor, ThemeMode } from '../types';
import { HABIT_COLORS } from '../utils/colors';

interface HabitModalProps {
  initialHabit: Habit | null;
  theme: ThemeMode;
  onSave: (habitData: {
    id?: string;
    name: string;
    description: string;
    color: HabitColor;
    targetPerWeek: number;
  }) => void;
  onClose: () => void;
}

export function HabitModal({ initialHabit, theme, onSave, onClose }: HabitModalProps) {
  const [name, setName] = useState(initialHabit?.name ?? '');
  const [description, setDescription] = useState(initialHabit?.description ?? '');
  const [color, setColor] = useState<HabitColor>(initialHabit?.color ?? 'forest');
  const [targetPerWeek, setTargetPerWeek] = useState<number>(initialHabit?.targetPerWeek ?? 7);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave({
      id: initialHabit?.id,
      name: trimmed,
      description: description.trim(),
      color,
      targetPerWeek,
    });
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal">
        <div className="modal-header">
          <h2 id="habit-modal-title" className="modal-title">
            {initialHabit ? 'Edit Habit' : 'New Habit'}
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
            <label htmlFor="habit-name-input" className="field-label">
              Habit Name
            </label>
            <input
              id="habit-name-input"
              type="text"
              className="input"
              placeholder="e.g., Read 20 pages, Morning walk, Meditate"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              required
            />
          </div>

          <div>
            <label htmlFor="habit-desc-input" className="field-label">
              Cue or Motivation (optional)
            </label>
            <input
              id="habit-desc-input"
              type="text"
              className="input"
              placeholder="e.g., Right after morning coffee"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div>
            <span className="field-label">Weekly Goal ({targetPerWeek} days / week)</span>
            <div className="segmented" style={{ width: '100%', justifyContent: 'space-between' }}>
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`segmented-btn${targetPerWeek === n ? ' active' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => setTargetPerWeek(n)}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="field-label">Accent Color</span>
            <div className="swatch-grid">
              {HABIT_COLORS.map((swatch) => {
                const bg = theme === 'dark' ? swatch.darkHex : swatch.hex;
                const isSelected = color === swatch.id;
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    className={`swatch-btn${isSelected ? ' selected' : ''}`}
                    style={{ backgroundColor: bg }}
                    onClick={() => setColor(swatch.id)}
                    aria-label={swatch.label}
                    aria-pressed={isSelected}
                    title={swatch.label}
                  >
                    {isSelected && <Check size={14} strokeWidth={3} />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button
              id="save-habit-btn"
              type="submit"
              className="btn btn-primary"
              disabled={!name.trim()}
            >
              {initialHabit ? 'Save Changes' : 'Create Habit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
