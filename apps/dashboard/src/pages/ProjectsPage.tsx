import { useState } from 'react';
import { Link } from 'react-router';
import { useProjects } from '../hooks/useDashboard';
import type { Project } from '../api/schemas';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';
import CreateProjectModal from '../components/CreateProjectModal';

function CopyIdButton({ id }: { id: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-ghost btn-sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(id);
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        } catch {
          setDone(false);
        }
      }}
    >
      {done ? 'Copied' : 'Copy ID'}
    </button>
  );
}

function OriginsSummary({ project }: { project: Project }) {
  const origins = project.allowed_origins ?? [];
  if (origins.length === 0) {
    return <span className="meta-muted">Any origin (empty allow list)</span>;
  }
  if (origins.length === 1 && origins[0] === '*') {
    return <span className="meta-tag">*</span>;
  }
  const shown = origins.slice(0, 2).join(', ');
  const more = origins.length > 2 ? ` +${origins.length - 2}` : '';
  return (
    <span className="meta-mono" title={origins.join('\n')}>
      {shown}
      {more}
    </span>
  );
}

export default function ProjectsPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const { data: projects, isLoading, error } = useProjects();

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
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">
            Each project has a stable ID for the SDK and its own sessions. Open a project to browse recordings.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
          New project
        </button>
      </header>

      {projects?.length === 0 ? (
        <div className="empty-panel">
          <p className="empty-title">No projects yet</p>
          <p className="empty-body">Create one to get a project ID for the EchoDom SDK, or seed the database for a sample project.</p>
          <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
            Create your first project
          </button>
        </div>
      ) : (
        <ul className="project-grid">
          {projects?.map((p) => (
            <li key={p.id}>
              <Link to={`/projects/${p.id}/sessions`} className="project-card">
                <div className="project-card-top">
                  <h2 className="project-card-title">{p.name}</h2>
                  <span className="project-card-chevron" aria-hidden>
                    →
                  </span>
                </div>
                <div className="project-card-meta">
                  <span className="meta-label">Origins</span>
                  <OriginsSummary project={p} />
                </div>
                <div className="project-card-id-row">
                  <code className="project-id">{p.id}</code>
                  <CopyIdButton id={p.id} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <CreateProjectModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
