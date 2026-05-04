/**
 * ingestion/pipeline.js
 *
 * Orchestrates the full event lifecycle:
 *   Receive → Key → Deduplicate → Normalise → Persist (atomically)
 *
 * Step ordering guarantee:
 *  1. Generate idempotency key  ← pure, no IO
 *  2. Check for duplicate       ← read-only
 *  3. Normalise                 ← pure, no IO
 *  4. Validate                  ← pure
 *  5. INSERT raw + canonical    ← single atomic transaction
 *
 * If step 5 fails and client retries:
 *   TX rolled back → key never written → retry hits step 2 clean → succeeds.
 * If step 5 succeeds but response is lost:
 *   Client retries → step 2 finds key → returns 200 Duplicate → no double-count.
 */

import { generateIdempotencyKey } from "../deduplication/idempotency.js";
import { normalize } from "../normalization/normalizer.js";
import { getDb, queries } from "../db/database.js";

export function processEvent(source, payload, { simulateFailure = false } = {}) {
  const idempotencyKey = generateIdempotencyKey(source, payload);

  if (queries.rawEventExistsByKey(idempotencyKey)) {
    return {
      status: "duplicate",
      message: "Event already processed — idempotent no-op",
      idempotencyKey,
    };
  }

  const result = normalize(source, payload);
  if (result.status === "error") {
    queries.insertFailedEvent(payload, result.error);
    return {
      status: "rejected",
      message: result.error,
      warnings: result.warnings,
    };
  }

  if (simulateFailure) {
    return {
      status: "rejected",
      message: "Simulated DB failure — retry this request to succeed",
      warnings: result.warnings,
      simulatedFailure: true,
    };
  }

  const db = getDb();
  const writeTransaction = db.transaction(() => {
    const rawId = queries.insertRawEvent(source, payload, idempotencyKey);
    queries.insertCanonicalEvent(rawId, result.canonical);
  });

  try {
    writeTransaction();
  } catch (err) {
    throw err;
  }

  return {
    status: "accepted",
    message: "Event processed successfully",
    warnings: result.warnings,
    canonical: result.canonical,
    idempotencyKey,
  };
}
