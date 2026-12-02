import React, { useState } from 'react';
import { PomodoroPhase, PomodoroSettings } from '../types';
import { FlipDigit } from './FlipDigit';

interface PomodoroViewProps {
  phase: PomodoroPhase;
  secondsLeft: number;
  isRunning: boolean;
  todaySeconds: number;
  settings: PomodoroSettings;
  onStartPause: () => void;
  onReset: () => void;
  onSwitchPhase: (phase: PomodoroPhase) => void;
  onUpdateSettings: (next: PomodoroSettings) => void;
  onToggleFullscreen: () => void;
}

function formatDurationShort(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) {
    return `${hours}h ${mins}m`;
  }
  return `${mins}m`;
}

export const PomodoroView: React.FC<PomodoroViewProps> = ({
  phase,
  secondsLeft,
  isRunning,
  todaySeconds,
  settings,
  onStartPause,
  onReset,
  onSwitchPhase,
  onUpdateSettings,
  onToggleFullscreen,
}) => {
  const [showSettings, setShowSettings] = useState(false);

  const totalHours = Math.floor(secondsLeft / 3600);
  const mins = Math.floor((secondsLeft % 3600) / 60);
  const secs = secondsLeft % 60;

  const hhStr = String(totalHours).padStart(2, '0');
  const mmStr = String(mins).padStart(2, '0');
  const ssStr = String(secs).padStart(2, '0');
  const showHours = totalHours > 0;

  const clampInt = (val: string, min: number, max: number, fallback: number) => {
    const parsed = parseInt(val, 10);
    if (Number.isNaN(parsed)) return fallback;
    return Math.min(max, Math.max(min, parsed));
  };

  return (
    <div className="clock-stage" onDoubleClick={onToggleFullscreen}>
      <div className="pomo-header">
        <div className="pomo-phase-tabs">
          <button
            type="button"
            className={`pomo-phase-btn ${phase === 'focus' ? 'active' : ''}`}
            onClick={() => onSwitchPhase('focus')}
          >
            FOCUS · {settings.focusMinutes}M
          </button>
          <button
            type="button"
            className={`pomo-phase-btn ${phase === 'break' ? 'active' : ''}`}
            onClick={() => onSwitchPhase('break')}
          >
            BREAK · {settings.breakMinutes}M
          </button>
        </div>
        <div className="pomo-today-badge">TODAY: {formatDurationShort(todaySeconds)}</div>
      </div>

      <div className="clock-groups">
        {showHours && (
          <div className="clock-group">
            <div className="clock-pair">
              <FlipDigit value={hhStr[0]} />
              <FlipDigit value={hhStr[1]} />
            </div>
            <div className="clock-unit-label">HOUR</div>
          </div>
        )}

        <div className="clock-group">
          <div className="clock-pair">
            <FlipDigit value={mmStr[0]} />
            <FlipDigit value={mmStr[1]} />
          </div>
          <div className="clock-unit-label">MIN</div>
        </div>

        <div className="clock-group">
          <div className="clock-pair">
            <FlipDigit value={ssStr[0]} />
            <FlipDigit value={ssStr[1]} />
          </div>
          <div className="clock-unit-label">SEC</div>
        </div>
      </div>

      <div className="pomo-controls" onDoubleClick={(e) => e.stopPropagation()}>
        <button type="button" className="pomo-btn pomo-btn-primary" onClick={onStartPause}>
          {isRunning ? 'Pause' : 'Start'}
        </button>
        <button type="button" className="pomo-btn" onClick={onReset}>
          Reset
        </button>
        <button
          type="button"
          className={`pomo-btn ${showSettings ? 'is-active' : ''}`}
          onClick={() => setShowSettings((prev) => !prev)}
        >
          Customize
        </button>
      </div>

      {showSettings && (
        <div className="pomo-settings-panel" onDoubleClick={(e) => e.stopPropagation()}>
          <div className="pomo-setting-row">
            <label htmlFor="focus-min-input">Focus Time (min)</label>
            <div className="pomo-preset-group">
              {[25, 45, 60].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`pomo-chip ${settings.focusMinutes === preset ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ ...settings, focusMinutes: preset })}
                >
                  {preset}m
                </button>
              ))}
              <input
                id="focus-min-input"
                type="number"
                min={1}
                max={240}
                value={settings.focusMinutes}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    focusMinutes: clampInt(e.target.value, 1, 240, settings.focusMinutes),
                  })
                }
              />
            </div>
          </div>

          <div className="pomo-setting-row">
            <label htmlFor="break-min-input">Break Time (min)</label>
            <div className="pomo-preset-group">
              {[5, 10, 15].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`pomo-chip ${settings.breakMinutes === preset ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ ...settings, breakMinutes: preset })}
                >
                  {preset}m
                </button>
              ))}
              <input
                id="break-min-input"
                type="number"
                min={1}
                max={60}
                value={settings.breakMinutes}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    breakMinutes: clampInt(e.target.value, 1, 60, settings.breakMinutes),
                  })
                }
              />
            </div>
          </div>

          <div className="pomo-toggles">
            <label className="pomo-checkbox">
              <input
                type="checkbox"
                checked={settings.autoStartBreak}
                onChange={(e) => onUpdateSettings({ ...settings, autoStartBreak: e.target.checked })}
              />
              <span>Auto-start Break</span>
            </label>
            <label className="pomo-checkbox">
              <input
                type="checkbox"
                checked={settings.autoStartFocus}
                onChange={(e) => onUpdateSettings({ ...settings, autoStartFocus: e.target.checked })}
              />
              <span>Auto-start Focus</span>
            </label>
            <label className="pomo-checkbox">
              <input
                type="checkbox"
                checked={settings.soundEnabled}
                onChange={(e) => onUpdateSettings({ ...settings, soundEnabled: e.target.checked })}
              />
              <span>Completion Chime</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
};
