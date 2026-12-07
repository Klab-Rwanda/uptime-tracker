import { useEffect, useRef, useState } from 'react';

const DURATION_MS = 1000;

/**
 * A number that counts up from 0 when it appears, then moves from the old value
 * to the new one when it changes. Shows the number straight away for people who
 * ask their device for less motion. Screen readers only get the real value.
 */
export const CountUp = ({ value, decimals = 0 }: { value: number; decimals?: number }) => {
  const [shown, setShown] = useState(0);
  const current = useRef(0);

  useEffect(() => {
    const show = (next: number) => {
      current.current = next;
      setShown(next);
    };
    const from = current.current;
    // Browsers pause animations in background tabs, which would leave a wrong number on screen.
    if (from === value || document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      show(value);
      return;
    }
    let frame = 0;
    let startedAt: number | null = null;
    const step = (now: number) => {
      startedAt ??= now;
      const progress = Math.min(1, (now - startedAt) / DURATION_MS);
      const eased = 1 - (1 - progress) ** 3; // fast at first, then settles
      const precision = 10 ** decimals;
      show(progress === 1 ? value : Math.round((from + (value - from) * eased) * precision) / precision);
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, decimals]);

  const format = (number: number) => number.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return (
    <>
      <span aria-hidden="true">{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </>
  );
};
