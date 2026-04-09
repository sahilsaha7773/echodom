-- +goose Up
CREATE TABLE IF NOT EXISTS projects (
    id UUID PRIMARY KEY,
    name TEXT NOT NULL,
    allowed_origins TEXT[] NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS sessions (
    id UUID PRIMARY KEY,
    project_id UUID NOT NULL REFERENCES projects(id),
    browser_info JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sessions_project_id ON sessions(project_id);

CREATE TABLE IF NOT EXISTS events (
    event_id UUID PRIMARY KEY,
    project_id UUID NOT NULL REFERENCES projects(id),
    session_id UUID NOT NULL REFERENCES sessions(id),
    timestamp BIGINT NOT NULL,
    event_type TEXT NOT NULL,
    payload JSONB NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_events_session_timestamp ON events(session_id, timestamp);
CREATE INDEX IF NOT EXISTS idx_events_project_timestamp ON events(project_id, timestamp);

-- +goose Down
DROP TABLE IF EXISTS events;
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS projects;
 