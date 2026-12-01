import { useMemo, useState } from 'react';
import type { Habit, ThemeMode } from '../types';
import { getHabitColorMeta } from '../utils/colors';
import { buildHeatmapWeeks, formatReadableDate, getTodayKey } from '../utils/dates';

interface HeatmapProps {
  habits: Habit[];
  selectedHabitId?: string | 'all';
  theme: ThemeMode;
  numWeeks?: number;
  onCellClick?: (dateKey: string) => void;
}

export function Heatmap({
  habits,
  selectedHabitId = 'all',
  theme,
  numWeeks = 16,
  onCellClick,
}: HeatmapProps) {
  const todayKey = getTodayKey();
  const [hovered, setHovered] = useState<{ dateKey: string; count: number; max: number } | null>(
    null,
  );

  const selectedHabit =
    selectedHabitId === 'all' ? null : habits.find((h) => h.id === selectedHabitId) ?? null;

  const weeks = useMemo(() => buildHeatmapWeeks(numWeeks, todayKey), [numWeeks, todayKey]);

  const countsByDate = useMemo(() => {
    const map = new Map<string, number>();
    const targetHabits = selectedHabit ? [selectedHabit] : habits;
    for (const h of targetHabits) {
      for (const d of h.completedDates) {
        map.set(d, (map.get(d) ?? 0) + 1);
      }
    }
    return map;
  }, [habits, selectedHabit]);

  const maxPerDay = selectedHabit ? 1 : Math.max(1, habits.length);

  const totalCheckInsInRange = useMemo(() => {
    let total = 0;
    for (const week of weeks) {
      for (const cell of week) {
        if (!cell.isFuture) {
          total += countsByDate.get(cell.dateKey) ?? 0;
        }
      }
    }
    return total;
  }, [weeks, countsByDate]);

  const getLevel = (count: number): 0 | 1 | 2 | 3 | 4 => {
    if (count <= 0) return 0;
    if (selectedHabit) return 4;
    const ratio = count / maxPerDay;
    if (ratio <= 0.25) return 1;
    if (ratio <= 0.5) return 2;
    if (ratio <= 0.75) return 3;
    return 4;
  };

  const singleAccentHex = selectedHabit
    ? theme === 'dark'
      ? getHabitColorMeta(selectedHabit.color).darkHex
      : getHabitColorMeta(selectedHabit.color).hex
    : null;

  return (
    <div className="heatmap-outer">
      <div className="heatmap-scroll">
        <div className="heatmap-grid-wrap">
          <div className="heatmap-months" aria-hidden="true">
            {weeks.map((week, idx) => (
              <span key={idx}>{week[0].monthLabel ?? ''}</span>
            ))}
          </div>

          <div className="heatmap-body">
            <div className="heatmap-days" aria-hidden="true">
              <span />
              <span>Mon</span>
              <span />
              <span>Wed</span>
              <span />
              <span>Fri</span>
              <span />
            </div>

            <div className="heatmap-weeks" role="grid" aria-label="Habit contribution heatmap">
              {weeks.map((week, wIdx) => (
                <div className="heatmap-week" key={wIdx} role="row">
                  {week.map((cell) => {
                    const count = cell.isFuture ? 0 : countsByDate.get(cell.dateKey) ?? 0;
                    const level = getLevel(count);
                    const customStyle =
                      selectedHabit && count > 0 && singleAccentHex
                        ? { backgroundColor: singleAccentHex }
                        : undefined;
                    const label = cell.isFuture
                      ? `${formatReadableDate(cell.dateKey)} (upcoming)`
                      : selectedHabit
                        ? `${formatReadableDate(cell.dateKey)}: ${count > 0 ? 'Completed' : 'Not completed'}`
                        : `${formatReadableDate(cell.dateKey)}: ${count} of ${habits.length} habits`;

                    return (
                      <button
                        key={cell.dateKey}
                        type="button"
                        disabled={cell.isFuture}
                        className={`heatmap-cell lvl-${level}${cell.isFuture ? ' future' : ''}`}
                        style={customStyle}
                        aria-label={label}
                        title={label}
                        onMouseEnter={() =>
                          !cell.isFuture &&
                          setHovered({ dateKey: cell.dateKey, count, max: habits.length })
                        }
                        onFocus={() =>
                          !cell.isFuture &&
                          setHovered({ dateKey: cell.dateKey, count, max: habits.length })
                        }
                        onMouseLeave={() => setHovered(null)}
                        onBlur={() => setHovered(null)}
                        onClick={() => {
                          if (!cell.isFuture && onCellClick) {
                            onCellClick(cell.dateKey);
                          }
                        }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="heatmap-footer">
        <span style={{ fontFamily: 'var(--font-mono)' }}>
          {hovered
            ? selectedHabit
              ? `${formatReadableDate(hovered.dateKey)} · ${hovered.count > 0 ? 'Done' : 'Missed'}`
              : `${formatReadableDate(hovered.dateKey)} · ${hovered.count}/${hovered.max} habits`
            : `${totalCheckInsInRange} check-ins in the last ${numWeeks} weeks`}
        </span>

        {!selectedHabit && (
          <div className="heatmap-legend" aria-hidden="true">
            <span>Less</span>
            <span className="legend-swatch" style={{ background: 'var(--heat-0)' }} />
            <span className="legend-swatch" style={{ background: 'var(--heat-1)' }} />
            <span className="legend-swatch" style={{ background: 'var(--heat-2)' }} />
            <span className="legend-swatch" style={{ background: 'var(--heat-3)' }} />
            <span className="legend-swatch" style={{ background: 'var(--heat-4)' }} />
            <span>More</span>
          </div>
        )}
      </div>
    </div>
  );
}
