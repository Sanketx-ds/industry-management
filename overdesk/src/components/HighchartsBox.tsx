'use client';

import React, { useEffect, useRef, useState } from 'react';
import type Highcharts from 'highcharts';

interface HighchartsBoxProps {
  options: Highcharts.Options;
  height?: number;
  ariaLabel: string;
}

let cachedHighchartsPromise: Promise<typeof Highcharts> | null = null;

function loadHighcharts(): Promise<typeof Highcharts> {
  if (!cachedHighchartsPromise) {
    cachedHighchartsPromise = (async () => {
      const hcModule = await import('highcharts');
      const HighchartsLib =
        hcModule.default ?? (hcModule as unknown as typeof Highcharts);
      const mod3d = await import('highcharts/highcharts-3d');
      const init3d = (mod3d as unknown as { default?: unknown }).default;
      if (typeof init3d === 'function') {
        (init3d as (h: typeof Highcharts) => void)(HighchartsLib);
      }
      return HighchartsLib;
    })();
  }
  return cachedHighchartsPromise;
}

export function HighchartsBox({
  options,
  height = 340,
  ariaLabel,
}: HighchartsBoxProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<Highcharts.Chart | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function syncChart() {
      try {
        const HighchartsLib = await loadHighcharts();
        if (cancelled || !containerRef.current) return;

        const reducedMotion = window.matchMedia(
          '(prefers-reduced-motion: reduce)'
        ).matches;

        const mergedOptions: Highcharts.Options = {
          ...options,
          credits: { enabled: false },
          chart: {
            backgroundColor: 'transparent',
            height,
            style: {
              fontFamily: "'Inter Variable', system-ui, sans-serif",
            },
            ...options.chart,
            animation: reducedMotion ? false : options.chart?.animation ?? true,
          },
          plotOptions: {
            ...options.plotOptions,
            series: {
              ...options.plotOptions?.series,
              animation: reducedMotion ? false : { duration: 500 },
            },
          },
        };

        if (chartRef.current) {
          chartRef.current.update(mergedOptions, true, true);
        } else {
          chartRef.current = HighchartsLib.chart(
            containerRef.current,
            mergedOptions
          );
        }
      } catch {
        cachedHighchartsPromise = null;
        if (!cancelled) setLoadFailed(true);
      }
    }

    void syncChart();

    return () => {
      cancelled = true;
    };
  }, [options, height]);

  useEffect(() => {
    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, []);

  if (loadFailed) {
    return (
      <div
        role="img"
        aria-label={ariaLabel}
        className="flex items-center justify-center border border-[var(--od-border)] bg-[var(--od-page)] p-6 text-xs text-[var(--od-muted)]"
        style={{ height }}
      >
        Chart failed to initialize in this browser.
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={ariaLabel}
      className="w-full"
      style={{ minHeight: height }}
    />
  );
}
