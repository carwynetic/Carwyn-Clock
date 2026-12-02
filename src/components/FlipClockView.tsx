import React, { useEffect, useMemo, useState } from 'react';
import { FlipDigit } from './FlipDigit';

interface FlipClockViewProps {
  use24Hour: boolean;
  onToggleFullscreen: () => void;
}

const WEEKDAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

function getTimezoneLabel(): string {
  const offsetMinutes = -new Date().getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const hh = String(Math.floor(abs / 60)).padStart(2, '0');
  const mm = String(abs % 60).padStart(2, '0');
  const tzName = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return `UTC${sign}${hh}:${mm} · ${tzName}`;
}

export const FlipClockView: React.FC<FlipClockViewProps> = ({ use24Hour, onToggleFullscreen }) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    let timeoutId: number;
    const scheduleNext = () => {
      const current = new Date();
      setNow(current);
      const msUntilNextSecond = 1000 - current.getMilliseconds();
      timeoutId = window.setTimeout(scheduleNext, msUntilNextSecond);
    };
    scheduleNext();
    return () => window.clearTimeout(timeoutId);
  }, []);

  const tzLabel = useMemo(() => getTimezoneLabel(), []);

  const rawHours = now.getHours();
  const displayHours = use24Hour ? rawHours : rawHours % 12 || 12;
  const ampm = rawHours >= 12 ? 'PM' : 'AM';

  const hh = String(displayHours).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const weekday = WEEKDAYS[now.getDay()];

  return (
    <div className="clock-stage" onDoubleClick={onToggleFullscreen} title="Double-click or press F11 for Fullscreen">
      <div className="clock-date-header">
        <span>{`${year}.${month}.${day}`}</span>
        <span className="clock-date-sep" />
        <span>{weekday}</span>
        {!use24Hour && <span className="clock-ampm-pill">{ampm}</span>}
      </div>

      <div className="clock-groups">
        <div className="clock-group">
          <div className="clock-pair">
            <FlipDigit value={hh[0]} />
            <FlipDigit value={hh[1]} />
          </div>
          <div className="clock-unit-label">HOUR</div>
        </div>

        <div className="clock-group">
          <div className="clock-pair">
            <FlipDigit value={mm[0]} />
            <FlipDigit value={mm[1]} />
          </div>
          <div className="clock-unit-label">MIN</div>
        </div>

        <div className="clock-group">
          <div className="clock-pair">
            <FlipDigit value={ss[0]} />
            <FlipDigit value={ss[1]} />
          </div>
          <div className="clock-unit-label">SEC</div>
        </div>
      </div>

      <div className="clock-tz-subtle">{tzLabel}</div>
    </div>
  );
};
