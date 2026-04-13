import type { TelemetryEvent } from '../api/schemas';

export const EVENT_WEB_VITAL = 'WEB_VITAL';
export const EVENT_CONSOLE_ERROR = 'CONSOLE_ERROR';
export const EVENT_UNHANDLED_REJECTION = 'UNHANDLED_REJECTION';

const DEDICATED_PANEL_TYPES = new Set<string>([
  EVENT_WEB_VITAL,
  EVENT_CONSOLE_ERROR,
  EVENT_UNHANDLED_REJECTION,
]);

/** Events shown in the generic “Events” table (RUM rows use dedicated panels). */
export function eventsForReplayTable(events: TelemetryEvent[]): TelemetryEvent[] {
  return events.filter((e) => !DEDICATED_PANEL_TYPES.has(e.event_type));
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null;
}

export type WebVitalReading = {
  name: string;
  value: number;
  timestamp: number;
  event_id: string;
};

/** Latest reading per vital name (by event timestamp), matching typical “final” LCP / INP reporting. */
export function latestWebVitalsByName(events: TelemetryEvent[]): Map<string, WebVitalReading> {
  const byName = new Map<string, WebVitalReading>();
  for (const e of events) {
    if (e.event_type !== EVENT_WEB_VITAL) continue;
    const p = e.payload;
    if (!isRecord(p)) continue;
    const name = typeof p.name === 'string' ? p.name.trim() : '';
    const value = typeof p.value === 'number' ? p.value : Number.NaN;
    if (!name || Number.isNaN(value)) continue;
    const prev = byName.get(name);
    if (!prev || e.timestamp >= prev.timestamp) {
      byName.set(name, { name, value, timestamp: e.timestamp, event_id: e.event_id });
    }
  }
  return byName;
}

export function errorEventsChronological(events: TelemetryEvent[]): TelemetryEvent[] {
  return events
    .filter((e) => e.event_type === EVENT_CONSOLE_ERROR || e.event_type === EVENT_UNHANDLED_REJECTION)
    .sort((a, b) => a.timestamp - b.timestamp);
}

/** LCP / INP-style latency in milliseconds */
export function formatDurationMs(ms: number): string {
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)} s`;
  return `${Math.round(ms)} ms`;
}

export function formatCls(value: number): string {
  return value.toFixed(3);
}

export function formatVitalDisplay(name: string, value: number): string {
  const upper = name.toUpperCase();
  if (upper === 'CLS') return formatCls(value);
  return formatDurationMs(value);
}

const METRIC_ORDER = ['LCP', 'INP', 'CLS', 'FID', 'FCP', 'TTFB'] as const;
const metricOrderSet = new Set<string>(METRIC_ORDER);

export function orderedVitalNames(names: Iterable<string>): string[] {
  const set = new Set(names);
  const ordered = METRIC_ORDER.filter((n) => set.has(n));
  const rest = [...set].filter((n) => !metricOrderSet.has(n)).sort();
  return [...ordered, ...rest];
}
