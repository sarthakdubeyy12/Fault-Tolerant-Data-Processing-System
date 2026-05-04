/**
 * deduplication/idempotency.js
 *
 * Generates a stable idempotency key from a raw event WITHOUT relying on
 * the client supplying a unique ID.
 *
 * Algorithm:
 *  1. Extract source + payload fields
 *  2. Sort keys, stringify deterministically
 *  3. SHA-256 → 64-char hex string used as DB UNIQUE key
 */

import { createHash } from "crypto";

function deepSortKeys(obj) {
  if (typeof obj !== "object" || obj === null || Array.isArray(obj)) return obj;
  return Object.keys(obj)
    .filter((k) => obj[k] !== undefined && obj[k] !== null)
    .sort()
    .reduce((acc, k) => {
      acc[k] = deepSortKeys(obj[k]);
      return acc;
    }, {});
}

function canonicalStringify(source, payload) {
  const clean = deepSortKeys({ source, ...payload });
  return JSON.stringify(clean);
}

export function generateIdempotencyKey(source, payload) {
  const canonical = canonicalStringify(source, payload);
  return createHash("sha256").update(canonical).digest("hex");
}
