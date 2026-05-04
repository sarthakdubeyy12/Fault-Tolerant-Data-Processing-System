import Database from "better-sqlite3";

let db = null;

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS raw_events (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    source          TEXT    NOT NULL,
    raw_payload     TEXT    NOT NULL,
    received_at     TEXT    NOT NULL DEFAULT (datetime('now')),
    idempotency_key TEXT    NOT NULL UNIQUE
  );

  CREATE TABLE IF NOT EXISTS canonical_events (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    raw_event_id INTEGER NOT NULL REFERENCES raw_events(id),
    client_id    TEXT    NOT NULL,
    metric       TEXT    NOT NULL,
    amount       REAL    NOT NULL,
    event_ts     TEXT    NOT NULL,
    processed_at TEXT    NOT NULL DEFAULT (datetime('now')),
    status       TEXT    NOT NULL DEFAULT 'ok'
  );

  CREATE TABLE IF NOT EXISTS failed_events (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    raw_payload TEXT    NOT NULL,
    reason      TEXT    NOT NULL,
    failed_at   TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_canonical_client ON canonical_events(client_id);
  CREATE INDEX IF NOT EXISTS idx_canonical_ts     ON canonical_events(event_ts);
  CREATE INDEX IF NOT EXISTS idx_canonical_metric ON canonical_events(metric);
`;

export function initDb() {
  db = new Database("./data.db");
  db.exec(SCHEMA);
  return db;
}

export function getDb() {
  if (!db) throw new Error("DB not initialised — call initDb() first");
  return db;
}

export const queries = {
  insertRawEvent(source, rawPayload, idempotencyKey) {
    const stmt = db.prepare(
      `INSERT INTO raw_events (source, raw_payload, idempotency_key)
       VALUES (?, ?, ?)`
    );
    const result = stmt.run(source, JSON.stringify(rawPayload), idempotencyKey);
    return result.lastInsertRowid;
  },

  rawEventExistsByKey(idempotencyKey) {
    const stmt = db.prepare(
      `SELECT 1 FROM raw_events WHERE idempotency_key = ? LIMIT 1`
    );
    return stmt.get(idempotencyKey) !== undefined;
  },

  insertCanonicalEvent(rawEventId, canonical) {
    const stmt = db.prepare(
      `INSERT INTO canonical_events (raw_event_id, client_id, metric, amount, event_ts)
       VALUES (?, ?, ?, ?, ?)`
    );
    stmt.run(rawEventId, canonical.client_id, canonical.metric, canonical.amount, canonical.timestamp);
  },

  insertFailedEvent(rawPayload, reason) {
    const stmt = db.prepare(
      `INSERT INTO failed_events (raw_payload, reason) VALUES (?, ?)`
    );
    stmt.run(JSON.stringify(rawPayload), reason);
  },

  getCanonicalEvents({ client_id, from, to } = {}) {
    let sql = `SELECT * FROM canonical_events WHERE 1=1`;
    const params = [];
    if (client_id) { sql += ` AND client_id = ?`; params.push(client_id); }
    if (from)      { sql += ` AND event_ts >= ?`; params.push(from); }
    if (to)        { sql += ` AND event_ts <= ?`; params.push(to); }
    sql += ` ORDER BY event_ts DESC`;
    return db.prepare(sql).all(...params);
  },

  getFailedEvents() {
    return db.prepare(`SELECT * FROM failed_events ORDER BY failed_at DESC`).all();
  },

  getAggregation({ client_id, from, to } = {}) {
    let sql = `
      SELECT
        client_id,
        metric,
        COUNT(*)     AS event_count,
        SUM(amount)  AS total_amount,
        AVG(amount)  AS avg_amount,
        MIN(event_ts) AS earliest,
        MAX(event_ts) AS latest
      FROM canonical_events
      WHERE 1=1
    `;
    const params = [];
    if (client_id) { sql += ` AND client_id = ?`; params.push(client_id); }
    if (from)      { sql += ` AND event_ts >= ?`; params.push(from); }
    if (to)        { sql += ` AND event_ts <= ?`; params.push(to); }
    sql += ` GROUP BY client_id, metric ORDER BY client_id, metric`;
    return db.prepare(sql).all(...params);
  },
};
