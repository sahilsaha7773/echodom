import { apiFetch } from './client';
import {
  ProjectListSchema,
  ProjectEnvelopeSchema,
  SessionListSchema,
  EventListSchema,
  type Project,
  type Session,
  type TelemetryEvent,
} from './schemas';

export async function fetchProjects(limit = 100, offset = 0): Promise<Project[]> {
  const raw = await apiFetch(`/v1/dashboard/projects?limit=${limit}&offset=${offset}`);
  return ProjectListSchema.parse(raw).data;
}

export async function createProject(body: {
  name: string;
  allowed_origins?: string[];
}): Promise<Project> {
  const raw = await apiFetch<unknown>('/v1/dashboard/projects', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return ProjectEnvelopeSchema.parse(raw).data;
}

export async function fetchSessions(
  projectId: string,
  limit = 100,
  offset = 0,
): Promise<Session[]> {
  const raw = await apiFetch(
    `/v1/dashboard/projects/${projectId}/sessions?limit=${limit}&offset=${offset}`,
  );
  return SessionListSchema.parse(raw).data;
}

export async function fetchEvents(
  sessionId: string,
  limit = 500,
  offset = 0,
): Promise<TelemetryEvent[]> {
  const raw = await apiFetch(
    `/v1/dashboard/sessions/${sessionId}/events?limit=${limit}&offset=${offset}`,
  );
  return EventListSchema.parse(raw).data;
}
