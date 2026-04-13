import { useState } from 'react';
import type { TelemetryEvent } from '../api/schemas';

interface Props {
  events: TelemetryEvent[];
}

export default function EventsTable({ events }: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (events.length === 0) {
    return <p className="empty">No events recorded.</p>;
  }

  return (
    <table className="data-table">
      <thead>
        <tr>
          <th>Timestamp</th>
          <th>Type</th>
          <th>Payload</th>
        </tr>
      </thead>
      <tbody>
        {events.map((e) => {
          const isExpanded = expandedId === e.event_id;
          return (
            <tr key={e.event_id}>
              <td>{new Date(e.timestamp).toLocaleString()}</td>
              <td>
                <span className="badge">{e.event_type}</span>
              </td>
              <td>
                <button
                  type="button"
                  className="btn-link"
                  onClick={() => setExpandedId(isExpanded ? null : e.event_id)}
                >
                  {isExpanded ? 'Collapse' : 'Expand'}
                </button>
                {isExpanded && (
                  <pre className="payload-preview">
                    {JSON.stringify(e.payload, null, 2)}
                  </pre>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
