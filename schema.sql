CREATE TABLE IF NOT EXISTS cometa_rooms (
  code text PRIMARY KEY,
  state jsonb NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS cometa_limits (
  key text PRIMARY KEY,
  count int NOT NULL,
  expires_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS cometa_teachers (
  id text PRIMARY KEY,
  email text UNIQUE NOT NULL,
  state jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS cometa_teacher_sessions_idx ON cometa_teachers USING gin ((state->'sessions'));
