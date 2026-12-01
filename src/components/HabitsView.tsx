import { useMemo, useState } from 'react';
import { Check, Edit3, Flame, Plus, Trash2, Trophy } from 'lucide-react';
import type { Habit, ThemeMode } from '../types';
import { getHabitColorMeta } from '../utils/colors';
import {
  calculateBestStreak,
  calculateCurrentStreak,
  calculateWindowCompletionCount,
  getDayNumber,
  getDayShortLabel,
  getLastNDays,
  getTodayKey,
} from '../utils/dates';
import { Heatmap } from './Heatmap';

interface HabitsViewProps {
  habits: Habit[];
  theme: ThemeMode;
  onToggleHabitDate: (habitId: string, dateKey: string) => void;
  onOpenNewHabit: () => void;
  onEditHabit: (habit: Habit) => void;
  onDeleteHabit: (habitId: string) => void;
}

export function HabitsView({
  habits,
  theme,
  onToggleHabitDate,
  onOpenNewHabit,
  onEditHabit,
  onDeleteHabit,
}: HabitsViewProps) {
  const todayKey = getTodayKey();
  const rollingDays = useMemo(() => getLastNDays(7, todayKey), [todayKey]);
  const [selectedHabitId, setSelectedHabitId] = useState<string | 'all'>('all');

  // If the selected habit was deleted, fall back to 'all'
  const effectiveSelectedId =
    selectedHabitId === 'all' || habits.some((h) => h.id === selectedHabitId)
      ? selectedHabitId
      : 'all';

  const selectedHabit =
    effectiveSelectedId === 'all'
      ? null
      : habits.find((h) => h.id === effectiveSelectedId) ?? null;

  const doneTodayCount = habits.filter((h) => h.completedDates.includes(todayKey)).length;

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Habits</h1>
          <p className="page-subtitle">
            {doneTodayCount} of {habits.length} completed today · Click any day cell to log check-ins
          </p>
        </div>
        <div className="page-actions">
          <button
            id="habits-new-btn"
            type="button"
            className="btn btn-primary"
            onClick={onOpenNewHabit}
          >
            <Plus size={15} />
            New Habit
          </button>
        </div>
      </header>

      {/* Rolling 7-Day Matrix */}
      <section className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">Last 7 Days</h2>
            <p className="card-subtitle">Select a habit name to filter the heatmap below</p>
          </div>
          {effectiveSelectedId !== 'all' && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setSelectedHabitId('all')}
            >
              Show All in Heatmap
            </button>
          )}
        </div>

        {habits.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">Build your first routine</div>
            <p className="empty-state-desc">
              Track daily or weekly habits, build streaks, and watch your consistency heatmap fill in.
            </p>
            <button type="button" className="btn btn-primary btn-sm" onClick={onOpenNewHabit}>
              <Plus size={14} />
              Create Habit
            </button>
          </div>
        ) : (
          <div className="habit-matrix-wrap">
            <table className="habit-matrix">
              <thead>
                <tr>
                  <th className="col-habit">Habit</th>
                  {rollingDays.map((dayKey) => {
                    const isToday = dayKey === todayKey;
                    return (
                      <th key={dayKey} className={isToday ? 'is-today' : undefined}>
                        {getDayShortLabel(dayKey)}
                        <span className="day-head-num">{getDayNumber(dayKey)}</span>
                      </th>
                    );
                  })}
                  <th>Streak</th>
                  <th>Best</th>
                  <th style={{ textAlign: 'right', paddingRight: 12 }}>30d Rate</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {habits.map((habit) => {
                  const colorMeta = getHabitColorMeta(habit.color);
                  const activeHex = theme === 'dark' ? colorMeta.darkHex : colorMeta.hex;
                  const currentStreak = calculateCurrentStreak(habit.completedDates, todayKey);
                  const bestStreak = calculateBestStreak(habit.completedDates);
                  const weekCount = calculateWindowCompletionCount(habit.completedDates, 7, todayKey);
                  const monthCount = calculateWindowCompletionCount(
                    habit.completedDates,
                    30,
                    todayKey,
                  );
                  const monthPct = Math.round((monthCount / 30) * 100);
                  const isSelected = effectiveSelectedId === habit.id;

                  return (
                    <tr key={habit.id} className={isSelected ? 'selected' : undefined}>
                      <td>
                        <button
                          type="button"
                          className="habit-label-btn"
                          onClick={() =>
                            setSelectedHabitId(isSelected ? 'all' : habit.id)
                          }
                          title="Click to inspect this habit's 16-week heatmap"
                        >
                          <span
                            className="habit-dot"
                            style={{ backgroundColor: activeHex }}
                            aria-hidden="true"
                          />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 600, fontSize: 13.5 }}>{habit.name}</div>
                            <div className="habit-desc">
                              {habit.description
                                ? `${habit.description} · ${weekCount}/${habit.targetPerWeek} wk`
                                : `${weekCount}/${habit.targetPerWeek} days this week`}
                            </div>
                          </div>
                        </button>
                      </td>

                      {rollingDays.map((dayKey) => {
                        const checked = habit.completedDates.includes(dayKey);
                        return (
                          <td key={dayKey}>
                            <button
                              type="button"
                              className={`habit-cell-btn${checked ? ' checked' : ''}`}
                              style={checked ? { backgroundColor: activeHex } : undefined}
                              onClick={() => onToggleHabitDate(habit.id, dayKey)}
                              aria-label={`${habit.name} on ${dayKey}: ${checked ? 'completed' : 'not completed'}`}
                              aria-pressed={checked}
                            >
                              <Check size={15} strokeWidth={3} />
                            </button>
                          </td>
                        );
                      })}

                      <td>
                        <span className={`streak-pill${currentStreak === 0 ? ' zero' : ''}`}>
                          <Flame size={12} />
                          {currentStreak}d
                        </span>
                      </td>

                      <td>
                        <span
                          className="tag tag-mono"
                          title="Longest consecutive streak"
                        >
                          <Trophy size={11} />
                          {bestStreak}d
                        </span>
                      </td>

                      <td>
                        <div className="rate-bar-wrap">
                          <span
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: 11.5,
                              color: 'var(--text-secondary)',
                            }}
                          >
                            {monthPct}%
                          </span>
                          <div className="rate-bar-track">
                            <div
                              className="rate-bar-fill"
                              style={{ width: `${monthPct}%`, backgroundColor: activeHex }}
                            />
                          </div>
                        </div>
                      </td>

                      <td>
                        <div style={{ display: 'inline-flex', gap: 2 }}>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            onClick={() => onEditHabit(habit)}
                            aria-label={`Edit "${habit.name}"`}
                            title="Edit habit"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            onClick={() => onDeleteHabit(habit.id)}
                            aria-label={`Delete "${habit.name}"`}
                            title="Delete habit"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Interactive Contribution Heatmap */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              {selectedHabit ? `${selectedHabit.name} — Heatmap` : 'All Habits — Contribution Heatmap'}
            </h2>
            <p className="card-subtitle">
              {selectedHabit
                ? 'Click any square to toggle historical check-ins for this habit'
                : 'Select an individual habit to edit older dates directly on the calendar'}
            </p>
          </div>
          <select
            id="heatmap-habit-select"
            className="select select-compact"
            value={effectiveSelectedId}
            onChange={(e) => setSelectedHabitId(e.target.value)}
            aria-label="Filter heatmap by habit"
          >
            <option value="all">All Habits (Combined)</option>
            {habits.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>
        </div>

        <Heatmap
          habits={habits}
          selectedHabitId={effectiveSelectedId}
          theme={theme}
          numWeeks={16}
          onCellClick={
            selectedHabit
              ? (dateKey) => onToggleHabitDate(selectedHabit.id, dateKey)
              : undefined
          }
        />
      </section>
    </div>
  );
}
