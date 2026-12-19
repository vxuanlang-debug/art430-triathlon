import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";

interface CountUpProps {
  value: number;
  durationMs?: number;
  format?: (value: number) => string;
  suffix?: string;
}

/** Smoothly counts from 0 to `value` when mounted or when `value` changes. */
export function CountUp({
  value,
  durationMs = 1_200,
  format = (current) => current.toLocaleString("vi-VN", { maximumFractionDigits: 1 }),
  suffix = "",
}: CountUpProps): ReactElement {
  const [display, setDisplay] = useState(0);
  const fromRef = useRef(0);

  useEffect(() => {
    const from = fromRef.current;
    const start = performance.now();
    let frame = 0;

    const tick = (now: number): void => {
      const progress = Math.min((now - start) / durationMs, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(from + (value - from) * eased);
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        fromRef.current = value;
      }
    };

    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      fromRef.current = value;
    };
  }, [value, durationMs]);

  return (
    <>
      {format(display)}
      {suffix}
    </>
  );
}
