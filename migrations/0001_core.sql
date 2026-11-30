PRAGMA foreign_keys = ON;

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin','viewer')),
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
  created_at TEXT NOT NULL
);

CREATE TABLE allowed_users (
  email TEXT PRIMARY KEY,
  active INTEGER NOT NULL CHECK(active IN (0,1))
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);
CREATE INDEX sessions_expiry ON sessions(expires_at);

CREATE TABLE oauth_flows (
  state TEXT PRIMARY KEY,
  verifier TEXT NOT NULL,
  nonce TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX oauth_flows_expiry ON oauth_flows(expires_at);

CREATE TABLE monitored_groups (
  id TEXT PRIMARY KEY,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  year_min INTEGER NOT NULL,
  year_max INTEGER,
  include_next_year INTEGER NOT NULL DEFAULT 0 CHECK(include_next_year IN (0,1)),
  image_url TEXT,
  CHECK(year_max IS NULL OR year_max >= year_min)
);
INSERT INTO monitored_groups VALUES
  ('fit-older','Honda','Fit',2004,2012,0,'/assets/fit-older.webp'),
  ('fit-newer','Honda','Fit',2013,NULL,1,'/assets/fit-newer.webp');

CREATE TABLE vehicles (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  external_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('eligible','pending','excluded','closed')),
  auction_at TEXT,
  price_cents INTEGER CHECK(price_cents IS NULL OR price_cents >= 0),
  price_observed_at TEXT,
  first_seen TEXT NOT NULL,
  last_seen TEXT NOT NULL,
  discarded INTEGER NOT NULL DEFAULT 0 CHECK(discarded IN (0,1)),
  discard_reason TEXT,
  payload TEXT NOT NULL CHECK(json_valid(payload)),
  UNIQUE(source, external_id)
);
CREATE INDEX vehicles_status_auction ON vehicles(status, auction_at);
CREATE INDEX vehicles_last_seen ON vehicles(last_seen DESC);

CREATE TABLE favorites (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vehicle_id TEXT NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  saved_at TEXT NOT NULL,
  PRIMARY KEY(user_id, vehicle_id)
);
CREATE INDEX favorites_saved ON favorites(user_id, saved_at DESC);

CREATE TABLE integrations (
  source TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  synced_at TEXT,
  paused INTEGER NOT NULL DEFAULT 0 CHECK(paused IN (0,1))
);
INSERT INTO integrations(source,status) VALUES
  ('copart','Aguardando autorização'),
  ('freitas','Validada localmente'),
  ('superbid','Parcialmente validada'),
  ('palacio','Parcialmente validada'),
  ('sodre','Pausada'),
  ('loop','Sem autorização');

CREATE TABLE sync_runs (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL REFERENCES integrations(source),
  state TEXT NOT NULL CHECK(state IN ('reserving','running','importing','unknown','done','failed')),
  started_at TEXT NOT NULL,
  finished_at TEXT,
  external_run_id TEXT UNIQUE,
  budget_cycle TEXT NOT NULL,
  budget_micros INTEGER NOT NULL CHECK(budget_micros > 0),
  reserved_micros INTEGER NOT NULL CHECK(reserved_micros > 0),
  spent_micros INTEGER,
  expected_items INTEGER NOT NULL CHECK(expected_items BETWEEN 1 AND 20),
  results INTEGER,
  import_offset INTEGER NOT NULL DEFAULT 0,
  issue TEXT
);
CREATE INDEX sync_runs_source_started ON sync_runs(source,started_at DESC);
CREATE UNIQUE INDEX sync_runs_one_active ON sync_runs((1))
  WHERE state IN ('reserving','running','importing','unknown');

CREATE TABLE price_observations (
  vehicle_id TEXT NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  run_id TEXT NOT NULL REFERENCES sync_runs(id),
  price_cents INTEGER NOT NULL CHECK(price_cents >= 0),
  observed_at TEXT NOT NULL,
  PRIMARY KEY(vehicle_id,run_id)
);
CREATE INDEX price_observations_vehicle_time ON price_observations(vehicle_id,observed_at DESC);

CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id TEXT REFERENCES users(id),
  action TEXT NOT NULL,
  subject TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX audit_log_time ON audit_log(created_at DESC);

CREATE TABLE vehicle_observations (
  vehicle_id TEXT NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  run_id TEXT NOT NULL REFERENCES sync_runs(id),
  observed_at TEXT NOT NULL,
  payload TEXT NOT NULL CHECK(json_valid(payload)),
  PRIMARY KEY(vehicle_id,run_id)
);
CREATE INDEX vehicle_observations_time ON vehicle_observations(vehicle_id,observed_at DESC);

CREATE TABLE account_usage (
  source TEXT PRIMARY KEY REFERENCES integrations(source),
  used_micros INTEGER NOT NULL,
  included_micros INTEGER NOT NULL,
  observed_at TEXT NOT NULL
);

CREATE TABLE budget_alerts (
  id TEXT PRIMARY KEY,
  cycle TEXT NOT NULL,
  threshold INTEGER NOT NULL CHECK(threshold IN (50,70,80)),
  created_at TEXT NOT NULL,
  delivered_at TEXT,
  state TEXT NOT NULL DEFAULT 'queued' CHECK(state IN ('queued','sending','sent','failed')),
  message TEXT NOT NULL
);
CREATE INDEX budget_alerts_queue ON budget_alerts(state,created_at);
