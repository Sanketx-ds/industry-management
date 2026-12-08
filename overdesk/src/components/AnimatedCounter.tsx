'use client';

import React, { useEffect, useRef, useState } from 'react';

export function AnimatedCounter({
  target,
  durationMs = 950,
  decimals = 0,
  prefix = '',
  suffix = '',
  formatIndian = false,
}: {
  target: number;
  durationMs?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  formatIndian?: boolean;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [displayValue, setDisplayValue] = useState(target);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (reduced) {
      const id = requestAnimationFrame(() => setDisplayValue(target));
      return () => cancelAnimationFrame(id);
    }

    function runAnimation() {
      if (hasAnimatedRef.current) {
        setDisplayValue(target);
        return;
      }
      hasAnimatedRef.current = true;
      const start = performance.now();

      function tick(now: number) {
        const elapsed = now - start;
        const progress = Math.min(1, elapsed / durationMs);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplayValue(target * eased);
        if (progress < 1) {
          requestAnimationFrame(tick);
        } else {
          setDisplayValue(target);
        }
      }

      requestAnimationFrame(tick);
    }

    if (typeof IntersectionObserver === 'undefined') {
      runAnimation();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          runAnimation();
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [target, durationMs]);

  const rounded =
    decimals > 0
      ? Number(displayValue.toFixed(decimals))
      : Math.round(displayValue);

  const formatted = formatIndian
    ? new Intl.NumberFormat('en-IN', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }).format(rounded)
    : decimals > 0
      ? rounded.toFixed(decimals)
      : String(rounded);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
