# Fault-Tolerant Data Processing System

## Assumptions Made

- Clients send events as JSON with a `source` string and a `payload` object.
- The system runs on a single server with SQLite as the database (using better-sqlite3 for synchronous operations).
- No authentication or authorization is required.
- Clients may resend events, but timestamps are not reliable for uniqueness.
- The system should handle partial failures gracefully without losing data or creating inconsistencies.
- Field names in payloads may vary, but common aliases are supported (e.g., `amount` can be `value`, `total`, etc.).
- Database schema can be migrated on startup (e.g., adding columns if missing).

## How Does Your System Prevent Double Counting?

The system uses idempotency keys to prevent double counting:
- Each event generates a unique SHA-256 key from the `source` and sorted payload (deep key sorting for consistency).
- Before processing, it checks if the key already exists in the `raw_events` table.
- If it exists, returns a "duplicate" status without reprocessing.
- If not, proceeds with normalization and atomic insertion.
- If the database write fails, the key is never stored, so retries hit the duplicate check cleanly.
- This ensures events are processed exactly once, even across retries or partial failures.

## What Happens If the Database Fails Mid-Request?

- The system uses atomic transactions for all writes (raw event + canonical event in one transaction).
- If the database fails during the write, the transaction rolls back automatically (better-sqlite3 handles this synchronously).
- No partial data is committed, maintaining consistency.
- The idempotency key is not stored, so the client can safely retry the request.
- The response indicates an internal error, but the system remains in a clean state for retries.
- Failed events (e.g., validation errors) are stored separately in `failed_events` with reasons.

## What Would Break First at Scale?

- **Database Concurrency**: SQLite is single-writer, so high concurrent writes will bottleneck at the DB level. Multiple clients submitting events simultaneously will queue up.
- **Memory Usage**: Large payloads or high event volumes could consume memory during processing (e.g., JSON parsing, key generation).
- **No Caching**: Repeated queries (e.g., aggregations) hit the DB directly without caching, leading to performance degradation under load.
- **Single Server**: No horizontal scaling; all requests go to one instance, limiting throughput.
- **Disk I/O**: SQLite writes to disk synchronously, so I/O bottlenecks on busy disks.
- **Query Performance**: Without advanced indexing or partitioning, large tables (e.g., millions of events) will slow down aggregations and filters.</content>
<parameter name="filePath">/Users/sarthakdubey/server/README.md