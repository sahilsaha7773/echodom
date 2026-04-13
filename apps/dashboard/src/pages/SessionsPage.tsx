import { Link, useParams } from 'react-router';
import { useProjects, useSessions } from '../hooks/useDashboard';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';

export default function SessionsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { data: projects } = useProjects();
  const { data: sessions, isLoading, error } = useSessions(projectId!);

  const projectName = projects?.find((p) => p.id === projectId)?.name;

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
        <span className="crumb-sep">/</span>
        <span className="crumb-current">{projectName ?? 'Sessions'}</span>
      </nav>

      <header className="page-header page-header-tight">
        <div className="page-header-text">
          <h1 className="page-title">Sessions</h1>
          <p className="page-subtitle mono-subtle">{projectId}</p>
        </div>
      </header>

      {sessions?.length === 0 ? (
        <div className="empty-panel">
          <p className="empty-title">No sessions yet</p>
          <p className="empty-body">
            When the SDK sends batches for this project, sessions appear here automatically.
          </p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Session</th>
                <th>Created</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {sessions?.map((s) => (
                <tr key={s.id}>
                  <td>
                    <Link
                      to={`/sessions/${s.id}`}
                      state={{ fromProjectId: projectId }}
                      className="table-link mono-cell"
                    >
                      {s.id}
                    </Link>
                  </td>
                  <td className="cell-muted">{new Date(s.created_at).toLocaleString()}</td>
                  <td className="cell-muted">{new Date(s.updated_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
