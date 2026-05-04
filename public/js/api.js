const BASE_URL = "/api";

// Build query string from params
function buildQueryString(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, value);
    }
  });
  const queryString = query.toString();
  return queryString ? `?${queryString}` : "";
}

// Make API request
async function request(endpoint, options = {}) {
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(body?.error || response.statusText || "Request failed");
    error.details = body;
    throw error;
  }
  return body;
}

// Submit event
export async function submitEvent(source, payload, simulateFailure) {
  return request("/events", {
    method: "POST",
    body: JSON.stringify({ source, payload, simulate_failure: simulateFailure }),
  });
}

// Fetch events
export async function fetchEvents(filters = {}) {
  return request(`/events${buildQueryString(filters)}`);
}

// Fetch failed events
export async function fetchFailedEvents() {
  return request("/events/failed");
}

// Fetch aggregations
export async function fetchAggregations(filters = {}) {
  return request(`/aggregations${buildQueryString(filters)}`);
}

// Ping health
export async function pingHealth() {
  return request("/health");
}
