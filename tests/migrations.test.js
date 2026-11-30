import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

function migration(name) {
  return readFileSync(new URL(`../migrations/${name}`, import.meta.url), "utf8");
}

test("migração aditiva preserva registros e triagem ao reabrir um banco existente", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "gs-radar-migration-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const path = join(directory, "catalog.sqlite");
  const firstSeen = "2026-11-01T10:00:00Z";
  const change = "2026-11-02T10:00:00Z";

  const previous = new DatabaseSync(path);
  previous.exec(migration("0001_core.sql"));
  previous.prepare("INSERT INTO users VALUES ('owner','owner@example.test','Teste','admin',1,?)")
    .run(firstSeen);
  previous.prepare(`INSERT INTO vehicles
    (id,source,external_id,status,first_seen,last_seen,discarded,discard_reason,payload)
    VALUES ('copart:123','copart','123','eligible',?,?,1,'Critério anterior',?)`)
    .run(firstSeen, change, '{"title":"Honda Fit"}');
  previous.prepare("INSERT INTO favorites VALUES ('owner','copart:123',?)").run(firstSeen);
  previous.prepare(`INSERT INTO audit_log(actor_id,action,subject,created_at)
    VALUES ('owner','vehicle_discard','copart:123',?)`).run(change);
  previous.exec(migration("0002_round02.sql"));
  previous.close();

  const migrated = new DatabaseSync(path);
  try {
    assert.equal(migrated.prepare("SELECT first_seen FROM vehicles").get().first_seen, firstSeen);
    assert.equal(migrated.prepare("SELECT saved_at FROM favorites").get().saved_at, firstSeen);
    assert.deepEqual(
      { ...migrated.prepare(`SELECT excluded, context_id, actor_id, changed_at, reason
        FROM selection_exclusions WHERE vehicle_id='copart:123'`).get() },
      { excluded: 1, context_id: "primary", actor_id: "owner", changed_at: change, reason: "Critério anterior" },
    );
    assert.deepEqual(migrated.prepare("PRAGMA foreign_key_check").all(), []);
  } finally {
    migrated.close();
  }
});
