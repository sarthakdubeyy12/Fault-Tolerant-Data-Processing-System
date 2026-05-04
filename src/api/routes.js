/**
 * api/routes.js
 *
 * REST surface. Thin layer — all business logic lives in pipeline.js.
 * Routes only handle HTTP concerns.
 *
 * POST /api/events          — ingest one event
 * GET  /api/events          — list canonical events (with filters)
 * GET  /api/events/failed   — list rejected events
 * GET  /api/aggregations    — grouped aggregations
 */

import { Router } from "express";
import { processEvent } from "../ingestion/pipeline.js";
import { queries } from "../db/database.js";

const router = Router();

router.post("/events", (req, res) => {
  const { source, payload } = req.body ?? {};
  const simulateFailure = req.body?.simulate_failure === true;

  if (!source || typeof source !== "string") {
    return res.status(400).json({ error: "Missing or invalid 'source' field" });
  }
  if (!payload || typeof payload !== "object") {
    return res.status(400).json({ error: "Missing or invalid 'payload' object" });
  }

  try {
    const result = processEvent(source, payload, { simulateFailure });
    const statusCode =
      result.status === "accepted"  ? 201 :
      result.status === "duplicate" ? 200 :
      422;
    return res.status(statusCode).json(result);
  } catch (err) {
    console.error("Pipeline error:", err.message);
    return res.status(500).json({
      error: "Internal processing error — safe to retry",
      detail: err.message,
    });
  }
});

router.get("/events", (req, res) => {
  const { client_id, from, to } = req.query;
  try {
    const events = queries.getCanonicalEvents({ client_id, from, to });
    res.json({ count: events.length, events });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/events/failed", (req, res) => {
  try {
    const events = queries.getFailedEvents();
    res.json({ count: events.length, events });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/aggregations", (req, res) => {
  const { client_id, from, to } = req.query;
  try {
    const rows = queries.getAggregation({ client_id, from, to });
    res.json({ filters: { client_id, from, to }, results: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
