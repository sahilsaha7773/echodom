import { useMemo, useState } from 'react';
import type { TelemetryEvent } from '../api/schemas';
import { errorEventsChronological, EVENT_CONSOLE_ERROR, EVENT_UNHANDLED_REJECTION } from '../lib/sessionTelemetry';

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null;
}

function errorMessage(payload: unknown): string {
  if (!isRecord(payload)) return '—';
  const msg = payload.message;
  return typeof msg === 'string' && msg.length > 0 ? msg : '—';
}

function errorMeta(payload: unknown): { source?: string; lineno?: number; colno?: number } {
  if (!isRecord(payload)) return {};
  const source = payload.source;
  const lineno = payload.lineno;
  const colno = payload.colno;
  return {
    source: typeof source === 'string' ? source : undefined,
    lineno: typeof lineno === 'number' ? lineno : undefined,
    colno: typeof colno === 'number' ? colno : undefined,
  };
}

function errorStack(payload: unknown): string | undefined {
  if (!isRecord(payload)) return undefined;
  const stack = payload.stack;
  return typeof stack === 'string' && stack.length > 0 ? stack : undefined;
}

function typeLabel(eventType: string): string {
  if (eventType === EVENT_CONSOLE_ERROR) return 'Window error';
  if (eventType === EVENT_UNHANDLED_REJECTION) return 'Unhandled rejection';
  return eventType;
}

interface Props {
  events: TelemetryEvent[];
}

export default function SessionErrorsPanel({ events }: Props) {
  const list = useMemo(() => errorEventsChronological(events), [events]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (list.length === 0) {
    return (
      <div className="rum-panel">
        <div className="rum-panel-head">
          <h2 className="rum-panel-title">Errors</h2>
          <p className="rum-panel-desc">Global errors and unhandled promise rejections from telemetry.</p>
        </div>
        <p className="rum-panel-empty">No error events in this session.</p>
      </div>
    );
  }

  return (
    <div className="rum-panel">
      <div className="rum-panel-head">
        <h2 className="rum-panel-title">Errors</h2>
        <p className="rum-panel-desc">{list.length} event{list.length === 1 ? '' : 's'} — expand a row for stack traces.</p>
      </div>
      <ul className="error-feed" aria-label="JavaScript errors">
        {list.map((e) => {
          const expanded = expandedId === e.event_id;
          const stack = errorStack(e.payload);
          const meta = errorMeta(e.payload);
          const loc =
            meta.source != null
              ? `${meta.source}${meta.lineno != null ? `:${meta.lineno}` : ''}${meta.colno != null ? `:${meta.colno}` : ''}`
              : null;
          return (
            <li key={e.event_id} className="error-row">
              <div className="error-row-main">
                <div className="error-row-badges">
                  <span className="badge badge-error-type">{typeLabel(e.event_type)}</span>
                  <time className="error-time" dateTime={new Date(e.timestamp).toISOString()}>
                    {new Date(e.timestamp).toLocaleString()}
                  </time>
                </div>
                <p className="error-message-line">{errorMessage(e.payload)}</p>
                {loc && <p className="error-loc mono-quiet">{loc}</p>}
                {stack && (
                  <button
                    type="button"
                    className="btn-link error-toggle"
                    onClick={() => setExpandedId(expanded ? null : e.event_id)}
                  >
                    {expanded ? 'Hide stack' : 'Show stack'}
                  </button>
                )}
                {expanded && stack && <pre className="error-stack">{stack}</pre>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
