import React, { useMemo, useState } from 'react';
import { getLocalDateKey } from '../services/storage';

interface PomodoroHeatmapViewProps {
  logs: Record<string, number>;
}

interface DayCell {
  dateKey: string;
  date: Date;
  seconds: number;
  inSelectedYear: boolean;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getIntensityLevel(seconds: number): number {
  if (seconds <= 0) return 0;
  const hours = seconds / 3600;
  if (hours < 1) return 1;
  if (hours < 2.5) return 2;
  if (hours < 4.5) return 3;
  return 4;
}

function formatHours(seconds: number): string {
  const hours = seconds / 3600;
  if (hours === 0) return '0h';
  if (hours < 0.1) return `${Math.round(seconds / 60)}m`;
  return `${hours.toFixed(1)}h`;
}

function formatTooltip(cell: DayCell): string {
  const formattedDate = cell.date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  if (cell.seconds <= 0) {
    return `No focus time on ${formattedDate}`;
  }
  const hrs = (cell.seconds / 3600).toFixed(2);
  const h = Math.floor(cell.seconds / 3600);
  const m = Math.floor((cell.seconds % 3600) / 60);
  const detail = h > 0 ? `${h}h ${m}m` : `${m}m`;
  return `${hrs} hrs (${detail}) on ${formattedDate}`;
}

export const PomodoroHeatmapView: React.FC<PomodoroHeatmapViewProps> = ({ logs }) => {
  const currentYear = new Date().getFullYear();

  const availableYears = useMemo(() => {
    const years = new Set<number>([currentYear, currentYear - 1]);
    for (const key of Object.keys(logs)) {
      const y = parseInt(key.slice(0, 4), 10);
      if (!Number.isNaN(y)) years.add(y);
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [logs, currentYear]);

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [hoveredCell, setHoveredCell] = useState<{ cell: DayCell; x: number; y: number } | null>(null);

  const { weeks, monthLabels, yearTotalSeconds, activeDays, currentStreak, bestDaySeconds } = useMemo(() => {
    const jan1 = new Date(selectedYear, 0, 1);
    const dec31 = new Date(selectedYear, 11, 31);

    const gridStart = new Date(jan1);
    gridStart.setDate(jan1.getDate() - jan1.getDay());

    const gridEnd = new Date(dec31);
    gridEnd.setDate(dec31.getDate() + (6 - dec31.getDay()));

    const allWeeks: DayCell[][] = [];
    const labels: { weekIndex: number; label: string }[] = [];
    let lastMonth = -1;

    let totalSec = 0;
    let daysWithFocus = 0;
    let maxDaySec = 0;

    const cursor = new Date(gridStart);
    let weekIdx = 0;

    while (cursor <= gridEnd) {
      const week: DayCell[] = [];
      for (let dow = 0; dow < 7; dow++) {
        const d = new Date(cursor);
        const key = getLocalDateKey(d);
        const inYear = d.getFullYear() === selectedYear;
        const sec = inYear ? logs[key] ?? 0 : 0;

        if (inYear && sec > 0) {
          totalSec += sec;
          daysWithFocus += 1;
          if (sec > maxDaySec) maxDaySec = sec;
        }

        if (inYear && dow === 0 && d.getMonth() !== lastMonth) {
          lastMonth = d.getMonth();
          labels.push({ weekIndex: weekIdx, label: MONTHS[lastMonth] });
        }

        week.push({
          dateKey: key,
          date: d,
          seconds: sec,
          inSelectedYear: inYear,
        });

        cursor.setDate(cursor.getDate() + 1);
      }
      allWeeks.push(week);
      weekIdx += 1;
    }

    // Calculate current streak up to today
    let streak = 0;
    const today = new Date();
    const checkDate = new Date(today);
    while (true) {
      const key = getLocalDateKey(checkDate);
      if ((logs[key] ?? 0) > 0) {
        streak += 1;
        checkDate.setDate(checkDate.getDate() - 1);
      } else if (streak === 0 && getLocalDateKey(checkDate) === getLocalDateKey(today)) {
        // Allow streak if today hasn't been logged yet but yesterday was
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    return {
      weeks: allWeeks,
      monthLabels: labels,
      yearTotalSeconds: totalSec,
      activeDays: daysWithFocus,
      currentStreak: streak,
      bestDaySeconds: maxDaySec,
    };
  }, [logs, selectedYear]);

  const todaySeconds = logs[getLocalDateKey()] ?? 0;

  return (
    <div className="heatmap-stage">
      <div className="heatmap-container">
        <div className="heatmap-top-bar">
          <div>
            <h1 className="heatmap-title">
              {(yearTotalSeconds / 3600).toFixed(1)} hours focused in {selectedYear}
            </h1>
            <p className="heatmap-subtitle">
              Pomodoro focus history · darker green means more hours focused that day
            </p>
          </div>
          <div className="heatmap-year-list">
            {availableYears.map((y) => (
              <button
                key={y}
                type="button"
                className={`heatmap-year-btn ${selectedYear === y ? 'active' : ''}`}
                onClick={() => setSelectedYear(y)}
              >
                {y}
              </button>
            ))}
          </div>
        </div>

        <div className="heatmap-stats-row">
          <div className="heatmap-stat-card">
            <span className="heatmap-stat-label">Today</span>
            <strong className="heatmap-stat-value">{formatHours(todaySeconds)}</strong>
          </div>
          <div className="heatmap-stat-card">
            <span className="heatmap-stat-label">Active Days ({selectedYear})</span>
            <strong className="heatmap-stat-value">{activeDays} days</strong>
          </div>
          <div className="heatmap-stat-card">
            <span className="heatmap-stat-label">Current Streak</span>
            <strong className="heatmap-stat-value">{currentStreak} days</strong>
          </div>
          <div className="heatmap-stat-card">
            <span className="heatmap-stat-label">Best Day ({selectedYear})</span>
            <strong className="heatmap-stat-value">{formatHours(bestDaySeconds)}</strong>
          </div>
        </div>

        <div className="heatmap-card">
          <div className="heatmap-scroll-wrap">
            <div className="heatmap-months-row" style={{ gridTemplateColumns: `28px repeat(${weeks.length}, 13px)` }}>
              <span />
              {weeks.map((_, idx) => {
                const found = monthLabels.find((m) => m.weekIndex === idx);
                return (
                  <span key={idx} className="heatmap-month-label">
                    {found ? found.label : ''}
                  </span>
                );
              })}
            </div>

            <div className="heatmap-grid-body">
              <div className="heatmap-weekdays">
                <span>&nbsp;</span>
                <span>Mon</span>
                <span>&nbsp;</span>
                <span>Wed</span>
                <span>&nbsp;</span>
                <span>Fri</span>
                <span>&nbsp;</span>
              </div>

              <div className="heatmap-weeks">
                {weeks.map((week, wIdx) => (
                  <div key={wIdx} className="heatmap-week-col">
                    {week.map((cell) => {
                      const level = cell.inSelectedYear ? getIntensityLevel(cell.seconds) : -1;
                      return (
                        <div
                          key={cell.dateKey}
                          className={`heatmap-cell level-${level}`}
                          onMouseEnter={(e) => {
                            if (!cell.inSelectedYear) return;
                            const rect = e.currentTarget.getBoundingClientRect();
                            setHoveredCell({
                              cell,
                              x: rect.left + rect.width / 2,
                              y: rect.top,
                            });
                          }}
                          onMouseLeave={() => setHoveredCell(null)}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="heatmap-legend-row">
            <span className="heatmap-legend-note">0h · &lt;1h · 1–2.5h · 2.5–4.5h · 4.5h+</span>
            <div className="heatmap-legend-scale">
              <span>Less</span>
              <span className="heatmap-cell level-0" />
              <span className="heatmap-cell level-1" />
              <span className="heatmap-cell level-2" />
              <span className="heatmap-cell level-3" />
              <span className="heatmap-cell level-4" />
              <span>More</span>
            </div>
          </div>
        </div>
      </div>

      {hoveredCell && (
        <div
          className="heatmap-tooltip"
          style={{ left: hoveredCell.x, top: hoveredCell.y - 10 }}
        >
          {formatTooltip(hoveredCell.cell)}
        </div>
      )}
    </div>
  );
};
