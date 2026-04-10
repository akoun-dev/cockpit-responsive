import { useEffect, useRef } from 'react';

/**
 * PERF-06: Web Vitals monitoring hook.
 * Logs Core Web Vitals (LCP, FID, CLS, FCP, TTFB) to console in dev mode.
 */

interface WebVital {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
}

function getRating(name: string, value: number): WebVital['rating'] {
  const thresholds: Record<string, [number, number]> = {
    LCP: [2500, 4000],
    FID: [100, 300],
    CLS: [0.1, 0.25],
    FCP: [1800, 3000],
    TTFB: [800, 1800],
    INP: [200, 500],
  };
  const [good, poor] = thresholds[name] ?? [Infinity, Infinity];
  if (value <= good) return 'good';
  if (value <= poor) return 'needs-improvement';
  return 'poor';
}

export function useWebVitals(enabled = import.meta.env.DEV) {
  const reported = useRef(false);

  useEffect(() => {
    if (!enabled || reported.current) return;
    reported.current = true;

    // LCP via PerformanceObserver
    try {
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) {
          const vital: WebVital = { name: 'LCP', value: last.startTime, rating: getRating('LCP', last.startTime) };
          console.info(`[WebVital] ${vital.name}: ${vital.value.toFixed(0)}ms (${vital.rating})`);
        }
      });
      lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
    } catch { /* unsupported */ }

    // CLS
    try {
      let clsValue = 0;
      const clsObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const layoutEntry = entry as PerformanceEntry & { hadRecentInput?: boolean; value?: number };
          if (!layoutEntry.hadRecentInput) {
            clsValue += layoutEntry.value ?? 0;
          }
        }
      });
      clsObserver.observe({ type: 'layout-shift', buffered: true });

      // Report after a delay
      setTimeout(() => {
        const vital: WebVital = { name: 'CLS', value: clsValue, rating: getRating('CLS', clsValue) };
        console.info(`[WebVital] ${vital.name}: ${vital.value.toFixed(3)} (${vital.rating})`);
      }, 5000);
    } catch { /* unsupported */ }

    // FCP from performance timing
    try {
      const fcpObserver = new PerformanceObserver((list) => {
        const fcp = list.getEntriesByName('first-contentful-paint')[0];
        if (fcp) {
          const vital: WebVital = { name: 'FCP', value: fcp.startTime, rating: getRating('FCP', fcp.startTime) };
          console.info(`[WebVital] ${vital.name}: ${vital.value.toFixed(0)}ms (${vital.rating})`);
        }
      });
      fcpObserver.observe({ type: 'paint', buffered: true });
    } catch { /* unsupported */ }

    // Navigation timing for TTFB
    setTimeout(() => {
      const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
      if (nav) {
        const ttfb = nav.responseStart - nav.requestStart;
        const vital: WebVital = { name: 'TTFB', value: ttfb, rating: getRating('TTFB', ttfb) };
        console.info(`[WebVital] ${vital.name}: ${vital.value.toFixed(0)}ms (${vital.rating})`);
      }
    }, 1000);
  }, [enabled]);
}
