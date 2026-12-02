import React, { useEffect, useRef, useState } from 'react';
import './FlipDigit.css';

interface FlipDigitProps {
  value: string;
}

export const FlipDigit: React.FC<FlipDigitProps> = React.memo(({ value }) => {
  const [current, setCurrent] = useState(value);
  const [previous, setPrevious] = useState(value);
  const [isFlipping, setIsFlipping] = useState(false);
  const [flipId, setFlipId] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (value === current) return;

    setPrevious(current);
    setCurrent(value);
    setIsFlipping(true);
    setFlipId((id) => id + 1);

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setIsFlipping(false);
      setPrevious(value);
      timerRef.current = null;
    }, 520);
  }, [value, current]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  return (
    <div className="flip-card" aria-label={current}>
      {/* Static upper half: shows the NEW digit */}
      <div className="flip-half flip-top">
        <span className="flip-digit">{current}</span>
      </div>

      {/* Static lower half: shows the OLD digit while flipping, NEW digit when settled */}
      <div className="flip-half flip-bottom">
        <span className="flip-digit">{isFlipping ? previous : current}</span>
      </div>

      {/* Animated 3D flaps when digit changes */}
      {isFlipping && (
        <React.Fragment key={flipId}>
          <div className="flip-flap flip-flap-top">
            <span className="flip-digit">{previous}</span>
          </div>
          <div className="flip-flap flip-flap-bottom">
            <span className="flip-digit">{current}</span>
          </div>
        </React.Fragment>
      )}

      {/* Center mechanical split line */}
      <div className="flip-hinge-line" />
    </div>
  );
});
