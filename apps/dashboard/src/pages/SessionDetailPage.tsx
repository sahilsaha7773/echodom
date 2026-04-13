import { useMemo } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { useEvents } from '../hooks/useDashboard';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';
import ReplayPlayer from '../components/ReplayPlayer';
import EventsTable from '../components/EventsTable';
import SessionPerformancePanel from '../components/SessionPerformancePanel';
import SessionErrorsPanel from '../components/SessionErrorsPanel';
import { eventsForReplayTable } from '../lib/sessionTelemetry';

type LocationState = { fromProjectId?: string };

export default function SessionDetailPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const location = useLocation();
  const fromProjectId = (location.state as LocationState | null)?.fromProjectId;

  const { data: events, isLoading, error } = useEvents(sessionId!);
  const tableEvents = useMemo(() => eventsForReplayTable(events ?? []), [events]);

  if (isLoading) {
    return (
      <div className="page">
        <Spinner />
      </div>
    );
  }
  if (error) {
    return (
      <div className="page">
        <ErrorMessage message={error.message} />
      </div>
    );
  }

  return (
    <div className="page">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to="/">Projects</Link>
        {fromProjectId ? (
          <>
            <span className="crumb-sep">/</span>
            <Link to={`/projects/${fromProjectId}/sessions`}>Sessions</Link>
          </>
        ) : null}
        <span className="crumb-sep">/</span>
        <span className="crumb-current">Replay</span>
      </nav>

      <header className="page-header page-header-tight">
        <div className="page-header-text">
          <h1 className="page-title">Session replay</h1>
          <p className="page-subtitle mono-subtle">{sessionId}</p>
        </div>
      </header>

      <section className="section rum-split" aria-label="Real user monitoring">
        <SessionPerformancePanel events={events ?? []} />
        <SessionErrorsPanel events={events ?? []} />
      </section>

      <section className="section">
        <ReplayPlayer events={events ?? []} />
      </section>

      <section className="section section-tight">
        <h2 className="section-title">Replay events</h2>
        <p className="section-lead">DOM and interaction events. Web Vitals and JS errors are summarized above.</p>
        <EventsTable events={tableEvents} />
      </section>
    </div>
  );
}
