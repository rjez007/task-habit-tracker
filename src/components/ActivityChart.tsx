import { useMemo, useState } from 'react';
import type { Habit, Task } from '../types';
import { formatReadableDate, getDayNumber, getDayShortLabel, getLastNDays, getTodayKey } from '../utils/dates';

interface ActivityChartProps {
  habits: Habit[];
  tasks: Task[];
  days?: number;
}

interface DayPoint {
  dateKey: string;
  shortLabel: string;
  dayNum: number;
  habitCount: number;
  taskCount: number;
}

export function ActivityChart({ habits, tasks, days = 14 }: ActivityChartProps) {
  const todayKey = getTodayKey();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const data: DayPoint[] = useMemo(() => {
    const keys = getLastNDays(days, todayKey);
    const habitMap = new Map<string, number>();
    for (const h of habits) {
      for (const d of h.completedDates) {
        habitMap.set(d, (habitMap.get(d) ?? 0) + 1);
      }
    }
    const taskMap = new Map<string, number>();
    for (const t of tasks) {
      if (t.completed && t.completedAt) {
        taskMap.set(t.completedAt, (taskMap.get(t.completedAt) ?? 0) + 1);
      }
    }
    return keys.map((dateKey) => ({
      dateKey,
      shortLabel: getDayShortLabel(dateKey).slice(0, 2),
      dayNum: getDayNumber(dateKey),
      habitCount: habitMap.get(dateKey) ?? 0,
      taskCount: taskMap.get(dateKey) ?? 0,
    }));
  }, [habits, tasks, days, todayKey]);

  const maxVal = Math.max(4, ...data.map((d) => Math.max(d.habitCount, d.taskCount)));

  const svgWidth = 560;
  const svgHeight = 166;
  const padTop = 12;
  const padBottom = 26;
  const plotHeight = svgHeight - padTop - padBottom;
  const slotWidth = svgWidth / data.length;
  const barWidth = Math.max(7, Math.floor((slotWidth - 10) / 2));

  const inspected = activeIndex !== null ? data[activeIndex] : data[data.length - 1];

  return (
    <div className="chart-wrap">
      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        width="100%"
        height="166"
        role="img"
        aria-label="14-day habit and task completion bar chart"
        style={{ display: 'block', overflow: 'visible' }}
      >
        {[0, 0.5, 1].map((fraction) => {
          const y = padTop + plotHeight * (1 - fraction);
          return (
            <line
              key={fraction}
              x1={0}
              x2={svgWidth}
              y1={y}
              y2={y}
              stroke="var(--border-subtle)"
              strokeDasharray={fraction === 0 ? undefined : '3 3'}
            />
          );
        })}

        {data.map((point, idx) => {
          const xCenter = idx * slotWidth + slotWidth / 2;
          const habitH = (point.habitCount / maxVal) * plotHeight;
          const taskH = (point.taskCount / maxVal) * plotHeight;
          const isHovered = activeIndex === idx;
          const isToday = point.dateKey === todayKey;

          return (
            <g
              key={point.dateKey}
              onMouseEnter={() => setActiveIndex(idx)}
              onMouseLeave={() => setActiveIndex(null)}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={idx * slotWidth + 2}
                y={padTop}
                width={slotWidth - 4}
                height={plotHeight}
                rx={5}
                fill={isHovered ? 'var(--bg-surface-subtle)' : 'transparent'}
              />

              {/* Habits bar */}
              <rect
                x={xCenter - barWidth - 1.5}
                y={padTop + plotHeight - Math.max(habitH, point.habitCount > 0 ? 4 : 2)}
                width={barWidth}
                height={Math.max(habitH, point.habitCount > 0 ? 4 : 2)}
                rx={3}
                fill="var(--chart-habits)"
                opacity={point.habitCount > 0 ? (isHovered ? 1 : 0.88) : 0.16}
              />

              {/* Tasks completed bar */}
              <rect
                x={xCenter + 1.5}
                y={padTop + plotHeight - Math.max(taskH, point.taskCount > 0 ? 4 : 2)}
                width={barWidth}
                height={Math.max(taskH, point.taskCount > 0 ? 4 : 2)}
                rx={3}
                fill="var(--chart-tasks)"
                opacity={point.taskCount > 0 ? (isHovered ? 1 : 0.85) : 0.16}
              />

              {/* X-axis label */}
              <text
                x={xCenter}
                y={svgHeight - 6}
                textAnchor="middle"
                fontSize="10"
                fontFamily="var(--font-mono)"
                fontWeight={isToday || isHovered ? 600 : 400}
                fill={isToday ? 'var(--accent)' : 'var(--text-tertiary)'}
              >
                {point.dayNum}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="chart-tooltip-bar">
        <span style={{ fontFamily: 'var(--font-mono)' }}>
          {inspected.dateKey === todayKey ? 'Today' : formatReadableDate(inspected.dateKey)}
        </span>
        <span style={{ fontFamily: 'var(--font-mono)' }}>
          {inspected.habitCount} habits · {inspected.taskCount} tasks done
        </span>
      </div>
    </div>
  );
}
