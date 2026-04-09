-- Insert a test project for local development.
-- The wildcard origin allows requests from any browser origin.
--
-- Usage: psql $DATABASE_URL -f scripts/seed.sql
INSERT INTO projects (id, name, allowed_origins)
VALUES (
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Local Dev Project',
    ARRAY['*']
) ON CONFLICT (id) DO NOTHING;
