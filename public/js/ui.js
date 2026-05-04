// Create HTML table from headers and rows
function createTable(headers, rows) {
  if (!rows || rows.length === 0) {
    return `<div class="empty-state">No records found.</div>`;
  }

  const headerRow = headers
    .map((column) => `<th>${column.label}</th>`)
    .join("");

  const bodyRows = rows
    .map(
      (row) =>
        `<tr>${headers
          .map((column) => `<td>${column.render ? column.render(row) : row[column.key] ?? ""}</td>`)
          .join("")}</tr>`
    )
    .join("");

  return `<table><thead><tr>${headerRow}</tr></thead><tbody>${bodyRows}</tbody></table>`;
}

// Format value as JSON
function formatJson(value) {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

// Convert to local datetime
function toLocalDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 16);
}

// Set API status
export function setStatus(online) {
  const status = document.getElementById("api-status");
  status.textContent = online ? "API connected" : "API unreachable";
  status.style.backgroundColor = online ? "#16a34a" : "#be123c";
}

// Render response in container
export function renderResponse(containerId, data) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.hidden = false;
  container.querySelector("pre").textContent = formatJson(data);
}

// Render canonical events table
export function renderCanonicalEvents(events) {
  const container = document.getElementById("events-table");
  container.innerHTML = createTable(
    [
      { label: "ID", key: "id" },
      { label: "Client", key: "client_id" },
      { label: "Metric", key: "metric" },
      { label: "Amount", key: "amount" },
      { label: "Event Timestamp", key: "event_ts" },
      { label: "Processed", key: "processed_at" },
      { label: "Status", key: "status" },
    ],
    events
  );
}

// Render failed events table
export function renderFailedEvents(events) {
  const container = document.getElementById("failed-table");
  container.innerHTML = createTable(
    [
      { label: "ID", key: "id" },
      { label: "Source", key: "source" },
      { label: "Reason", key: "reason" },
      {
        label: "Payload",
        render: (row) => `<pre>${formatJson(row.payload ?? row.raw_payload)}</pre>`,
      },
      { label: "Failed At", key: "failed_at" },
    ],
    events
  );
}

// Render aggregations table
export function renderAggregations(rows) {
  const container = document.getElementById("aggregations-table");
  container.innerHTML = createTable(
    [
      { label: "Client", key: "client_id" },
      { label: "Metric", key: "metric" },
      { label: "Count", key: "event_count" },
      { label: "Total", key: "total_amount" },
      { label: "Average", key: "avg_amount" },
      { label: "Earliest", key: "earliest" },
      { label: "Latest", key: "latest" },
    ],
    rows
  );
}

// Format date for input
export function formatDateTimeForInput(value) {
  return toLocalDateTime(value);
}
