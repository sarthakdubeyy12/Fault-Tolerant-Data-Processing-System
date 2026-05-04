/**
 * normalization/normalizer.js
 *
 * Converts raw, unpredictable client payloads → canonical internal shape.
 *
 * Design:
 *  - Field-alias map is DATA, not code. Adding a new alias = one line.
 *  - Unknown extra fields are ignored (open-world assumption).
 *  - Date parsing tries multiple formats before failing.
 *  - Validation is SEPARATE from mapping — each independently testable.
 */

const FIELD_ALIASES = {
  metric:    ["metric", "metric_name", "event_type", "type", "name"],
  amount:    ["amount", "value", "total", "qty", "quantity", "sum"],
  timestamp: ["timestamp", "ts", "date", "event_date", "created_at", "time"],
};

function resolveField(payload, canonicalKey) {
  const aliases = FIELD_ALIASES[canonicalKey] ?? [canonicalKey];
  for (const alias of aliases) {
    const matchingKey = Object.keys(payload).find(
      (k) => k.trim().toLowerCase() === alias.toLowerCase()
    );
    if (matchingKey !== undefined && payload[matchingKey] !== undefined) {
      return payload[matchingKey];
    }
  }
  return undefined;
}

function coerceAmount(raw) {
  if (raw === null || raw === undefined) return NaN;
  if (typeof raw === "number") return isFinite(raw) ? raw : NaN;
  const cleaned = String(raw).replace(/[^0-9.\-]/g, "");
  const n = parseFloat(cleaned);
  return isFinite(n) ? n : NaN;
}

const DATE_PARSERS = [
  (s) => { const d = new Date(s); return isNaN(d) ? null : d; },
  (s) => {
    const m = s.match(/^(\d{4})\/(\d{2})\/(\d{2})$/);
    if (!m) return null;
    const d = new Date(`${m[1]}-${m[2]}-${m[3]}T00:00:00Z`);
    return isNaN(d) ? null : d;
  },
  (s) => {
    const m = s.match(/^(\d{2})-(\d{2})-(\d{4})$/);
    if (!m) return null;
    const d = new Date(`${m[3]}-${m[2]}-${m[1]}T00:00:00Z`);
    return isNaN(d) ? null : d;
  },
  (s) => {
    const n = Number(s);
    if (!isNaN(n) && n > 1e9) {
      const d = new Date(n * 1000);
      return isNaN(d) ? null : d;
    }
    return null;
  },
];

function coerceTimestamp(raw) {
  if (raw === null || raw === undefined) return null;
  const s = String(raw).trim();
  for (const parser of DATE_PARSERS) {
    const d = parser(s);
    if (d) return d.toISOString();
  }
  return null;
}

export function normalize(source, payload) {
  const warnings = [];

  const client_id = String(source ?? "").trim();
  if (!client_id) {
    return { status: "error", canonical: null, warnings, error: "Missing source/client_id" };
  }

  const rawMetric = resolveField(payload, "metric");
  const metric = rawMetric !== undefined ? String(rawMetric).trim() : null;
  if (!metric) {
    return { status: "error", canonical: null, warnings, error: "Missing or empty metric field" };
  }

  const rawAmount = resolveField(payload, "amount");
  const amount = coerceAmount(rawAmount);
  if (isNaN(amount)) {
    return {
      status: "error", canonical: null, warnings,
      error: `Cannot coerce amount to number: "${rawAmount}"`,
    };
  }

  const rawTs = resolveField(payload, "timestamp");
  let timestamp = rawTs !== undefined ? coerceTimestamp(rawTs) : null;
  if (!timestamp) {
    timestamp = new Date().toISOString();
    warnings.push(`Timestamp "${rawTs}" unparseable — using ingestion time`);
  }

  return {
    status: "ok",
    warnings,
    error: null,
    canonical: { client_id, metric, amount, timestamp },
  };
}
