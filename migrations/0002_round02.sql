CREATE TABLE selection_contexts (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL
);
INSERT INTO selection_contexts VALUES ('primary', 'Seleção compartilhada');

CREATE TABLE selection_exclusions (
  context_id TEXT NOT NULL REFERENCES selection_contexts(id),
  vehicle_id TEXT NOT NULL REFERENCES vehicles(id),
  excluded INTEGER NOT NULL CHECK(excluded IN (0,1)),
  actor_id TEXT REFERENCES users(id),
  changed_at TEXT NOT NULL,
  reason TEXT,
  operation_id TEXT NOT NULL,
  PRIMARY KEY(context_id, vehicle_id)
);

ALTER TABLE audit_log ADD COLUMN context_id TEXT REFERENCES selection_contexts(id);
UPDATE audit_log SET context_id='primary' WHERE action IN ('vehicle_discard','vehicle_restore');
CREATE INDEX audit_selection ON audit_log(context_id,id DESC);
INSERT INTO selection_exclusions
SELECT 'primary',v.id,1,a.actor_id,COALESCE(a.created_at,v.last_seen),v.discard_reason,'legacy:' || v.id
FROM vehicles v LEFT JOIN audit_log a ON a.id=(
  SELECT id FROM audit_log WHERE action='vehicle_discard' AND subject=v.id ORDER BY id DESC LIMIT 1
) WHERE v.discarded=1;

CREATE TABLE source_baselines (
  source TEXT PRIMARY KEY REFERENCES integrations(source),
  completed_at TEXT NOT NULL
);
INSERT INTO source_baselines SELECT source,MIN(finished_at) FROM sync_runs
WHERE state='done' AND finished_at IS NOT NULL GROUP BY source;

CREATE TABLE news_seen (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vehicle_id TEXT NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  seen_at TEXT NOT NULL,
  PRIMARY KEY(user_id, vehicle_id)
);

ALTER TABLE monitored_groups ADD COLUMN display_name TEXT;
ALTER TABLE monitored_groups ADD COLUMN enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0,1));
ALTER TABLE monitored_groups ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE monitored_groups ADD COLUMN sources TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(sources));

ALTER TABLE integrations ADD COLUMN attempted_at TEXT;
UPDATE integrations SET status='Disponível via Actor · aguardando autorização' WHERE source='copart';
UPDATE integrations SET status='HTTPS bloqueado · Actor em avaliação' WHERE source='sodre';
INSERT INTO integrations(source,status) VALUES
  ('vip','Necessita investigação adicional'),
  ('sumare','Necessita autorização'),
  ('leilo','HTTPS parcialmente viável'),
  ('pestana','HTTPS parcialmente viável'),
  ('guariglia','Necessita autorização'),
  ('milan','Bloqueio técnico'),
  ('pacto','HTTPS parcialmente viável'),
  ('sato','Necessita autorização'),
  ('win','HTTPS parcialmente viável'),
  ('leiloespb','Necessita investigação adicional');
ALTER TABLE sync_runs ADD COLUMN collection_max_items INTEGER;
ALTER TABLE sync_runs ADD COLUMN coverage TEXT;
ALTER TABLE sync_runs ADD COLUMN scope TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(scope));

CREATE TABLE collection_policy (
  id INTEGER PRIMARY KEY CHECK(id=1),
  apify_budget_micros INTEGER NOT NULL CHECK(apify_budget_micros > 0)
);
INSERT INTO collection_policy VALUES (1,5000000);
