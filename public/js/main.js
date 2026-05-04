import {
  submitEvent,
  fetchEvents,
  fetchFailedEvents,
  fetchAggregations,
  pingHealth,
} from "./api.js";
import {
  setStatus,
  renderResponse,
  renderCanonicalEvents,
  renderFailedEvents,
  renderAggregations,
} from "./ui.js";

// Get DOM elements
const eventForm = document.getElementById("event-form");
const eventSourceInput = document.getElementById("event-source");
const payloadInput = document.getElementById("event-payload");
const simulateFailureInput = document.getElementById("simulate-failure");
const resetPayloadButton = document.getElementById("reset-payload");
const refreshEventsButton = document.getElementById("refresh-events");
const refreshFailedButton = document.getElementById("refresh-failed");
const refreshAggregationsButton = document.getElementById("refresh-aggregations");
const eventsClientFilter = document.getElementById("events-client-filter");
const aggClientFilter = document.getElementById("agg-client-filter");
const aggFromInput = document.getElementById("agg-from");
const aggToInput = document.getElementById("agg-to");

// Get datetime value for filters
function getFilterDateTimeValue(input) {
  return input.value ? new Date(input.value).toISOString() : undefined;
}

// Refresh API status
async function refreshStatus() {
  try {
    await pingHealth();
    setStatus(true);
  } catch {
    setStatus(false);
  }
}

// Refresh events
async function refreshEvents() {
  try {
    const filters = { client_id: eventsClientFilter.value.trim() || undefined };
    const data = await fetchEvents(filters);
    renderCanonicalEvents(data.events ?? []);
  } catch (error) {
    renderResponse("submit-response", { error: error.message, details: error.details });
  }
}

// Refresh failed events
async function refreshFailed() {
  try {
    const data = await fetchFailedEvents();
    renderFailedEvents(data.events ?? []);
  } catch (error) {
    renderResponse("submit-response", { error: error.message, details: error.details });
  }
}

// Refresh aggregations
async function refreshAggregations() {
  try {
    const filters = {
      client_id: aggClientFilter.value.trim() || undefined,
      from: getFilterDateTimeValue(aggFromInput),
      to: getFilterDateTimeValue(aggToInput),
    };
    const data = await fetchAggregations(filters);
    renderAggregations(data.results ?? []);
  } catch (error) {
    renderResponse("submit-response", { error: error.message, details: error.details });
  }
}

// Load default values
function loadDefaults() {
  eventSourceInput.value = "client_A";
  simulateFailureInput.checked = false;
}

// Handle form submit
eventForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const rawJson = payloadInput.value.trim();
    const payload = rawJson ? JSON.parse(rawJson) : {};
    const result = await submitEvent(eventSourceInput.value.trim(), payload, simulateFailureInput.checked);
    renderResponse("submit-response", result);
    await refreshEvents();
    await refreshFailed();
    await refreshAggregations();
  } catch (error) {
    renderResponse("submit-response", {
      error: error.message,
      details: error.details,
    });
  }
});

// Handle reset payload
resetPayloadButton.addEventListener("click", () => {
  payloadInput.value = JSON.stringify(
    {
      client_id: "client_A",
      metric: "revenue",
      amount: "1200",
      timestamp: new Date().toISOString(),
    },
    null,
    2
  );
});

// Attach refresh handlers
refreshEventsButton.addEventListener("click", refreshEvents);
refreshFailedButton.addEventListener("click", refreshFailed);
refreshAggregationsButton.addEventListener("click", refreshAggregations);

// Initialize on load
window.addEventListener("load", async () => {
  loadDefaults();
  await refreshStatus();
  await refreshEvents();
  await refreshFailed();
  await refreshAggregations();
});

async function refreshFailed() {
  try {
    const data = await fetchFailedEvents();
    renderFailedEvents(data.events ?? []);
  } catch (error) {
    renderResponse("submit-response", { error: error.message, details: error.details });
  }
}

async function refreshAggregations() {
  try {
    const filters = {
      client_id: aggClientFilter.value.trim() || undefined,
      from: getFilterDateTimeValue(aggFromInput),
      to: getFilterDateTimeValue(aggToInput),
    };
    const data = await fetchAggregations(filters);
    renderAggregations(data.results ?? []);
  } catch (error) {
    renderResponse("submit-response", { error: error.message, details: error.details });
  }
}

function loadDefaults() {
  eventSourceInput.value = "client_A";
  simulateFailureInput.checked = false;
}

eventForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const rawJson = payloadInput.value.trim();
    const payload = rawJson ? JSON.parse(rawJson) : {};
    const result = await submitEvent(eventSourceInput.value.trim(), payload, simulateFailureInput.checked);
    renderResponse("submit-response", result);
    await refreshEvents();
    await refreshFailed();
    await refreshAggregations();
  } catch (error) {
    renderResponse("submit-response", {
      error: error.message,
      details: error.details,
    });
  }
});

resetPayloadButton.addEventListener("click", () => {
  payloadInput.value = JSON.stringify(
    {
      client_id: "client_A",
      metric: "revenue",
      amount: "1200",
      timestamp: new Date().toISOString(),
    },
    null,
    2
  );
});

refreshEventsButton.addEventListener("click", refreshEvents);
refreshFailedButton.addEventListener("click", refreshFailed);
refreshAggregationsButton.addEventListener("click", refreshAggregations);

window.addEventListener("load", async () => {
  loadDefaults();
  await refreshStatus();
  await refreshEvents();
  await refreshFailed();
  await refreshAggregations();
});
