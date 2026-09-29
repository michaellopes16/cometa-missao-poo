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
