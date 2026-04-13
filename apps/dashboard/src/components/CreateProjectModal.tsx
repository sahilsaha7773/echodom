import { useEffect, useState, type FormEvent } from 'react';
import { useCreateProject } from '../hooks/useDashboard';
import { ApiError } from '../api/client';

type Props = {
  open: boolean;
  onClose: () => void;
};

function parseOrigins(text: string): string[] | undefined {
  const lines = text
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return lines.length ? lines : undefined;
}

export default function CreateProjectModal({ open, onClose }: Props) {
  const [name, setName] = useState('');
  const [originsText, setOriginsText] = useState('*');
  const [formError, setFormError] = useState<string | null>(null);
  const createProject = useCreateProject();

  useEffect(() => {
    if (!open) return;
    setFormError(null);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const trimmed = name.trim();
    if (!trimmed) {
      setFormError('Enter a project name.');
      return;
    }
    try {
      await createProject.mutateAsync({
        name: trimmed,
        allowed_origins: parseOrigins(originsText),
      });
      setName('');
      setOriginsText('*');
      onClose();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Could not create project.';
      setFormError(msg);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-project-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="create-project-title">New project</h2>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <p className="modal-lead">
          Projects isolate sessions and replay data. Allowed origins control which browser origins may send
          telemetry to ingest.
        </p>
        <form onSubmit={onSubmit} className="modal-form">
          <label className="field">
            <span className="field-label">Name</span>
            <input
              className="field-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Production web app"
              maxLength={200}
              autoFocus
            />
          </label>
          <label className="field">
            <span className="field-label">Allowed origins</span>
            <textarea
              className="field-input field-textarea"
              value={originsText}
              onChange={(e) => setOriginsText(e.target.value)}
              placeholder={'https://app.example.com\nhttp://localhost:5173\n*'}
              rows={4}
            />
            <span className="field-hint">One per line or comma-separated. Use * for any origin (dev only).</span>
          </label>
          {formError && <p className="form-error">{formError}</p>}
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={createProject.isPending}>
              {createProject.isPending ? 'Creating…' : 'Create project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
