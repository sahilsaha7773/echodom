import { useMemo } from 'react';
import type { TelemetryEvent } from '../api/schemas';
import {
  latestWebVitalsByName,
  orderedVitalNames,
  formatVitalDisplay,
} from '../lib/sessionTelemetry';

const METRIC_HELP: Record<string, string> = {
  LCP: 'Largest Contentful Paint — load responsiveness',
  INP: 'Interaction to Next Paint — responsiveness to input',
  CLS: 'Cumulative Layout Shift — visual stability',
  FID: 'First Input Delay — legacy input latency',
  FCP: 'First Contentful Paint',
  TTFB: 'Time to First Byte',
};

interface Props {
  events: TelemetryEvent[];
}

export default function SessionPerformancePanel({ events }: Props) {
  const byName = useMemo(() => latestWebVitalsByName(events), [events]);
  const names = useMemo(() => orderedVitalNames(byName.keys()), [byName]);

  if (names.length === 0) {
    return (
      <div className="rum-panel">
        <div className="rum-panel-head">
          <h2 className="rum-panel-title">Web Vitals</h2>
          <p className="rum-panel-desc">LCP, INP, CLS from the SDK PerformanceObserver pipeline.</p>
        </div>
        <p className="rum-panel-empty">No performance metrics in this session.</p>
      </div>
    );
  }

  return (
    <div className="rum-panel">
      <div className="rum-panel-head">
        <h2 className="rum-panel-title">Web Vitals</h2>
        <p className="rum-panel-desc">Latest value per metric from captured RUM events.</p>
      </div>
      <ul className="metric-grid" aria-label="Web Vitals">
        {names.map((name) => {
          const row = byName.get(name)!;
          return (
            <li key={name} className="metric-card">
              <div className="metric-card-top">
                <span className="metric-label">{name}</span>
                <span className="metric-value">{formatVitalDisplay(name, row.value)}</span>
              </div>
              <p className="metric-hint">{METRIC_HELP[name] ?? 'Custom metric'}</p>
              <time className="metric-time" dateTime={new Date(row.timestamp).toISOString()}>
                {new Date(row.timestamp).toLocaleString()}
              </time>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
