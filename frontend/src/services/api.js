/**
 * RiverGuard AI — API client.
 *
 * By default requests are same-origin (relative "/api/..."). On Vercel the
 * top-level rewrite routes /api/* to the backend service; with `npm run dev`
 * the Vite dev server proxies /api to the FastAPI app on :8000.
 * Set VITE_API_BASE_URL only if the backend lives on a different origin.
 */

const DEFAULT_ORIGIN = "";

export const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || DEFAULT_ORIGIN
).replace(/\/+$/, "");

const DEFAULT_TIMEOUT = 12000;

export class ApiError extends Error {
  constructor(message, { status = 0, detail = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

function describeFailure(error) {
  if (error instanceof ApiError) return error.message;
  if (error?.name === "AbortError") return "Request timed out";
  if (error instanceof TypeError) {
    return "Cannot reach the telemetry service";
  }
  return error?.message || "Unexpected request failure";
}

function extractDetail(payload) {
  if (!payload) return null;
  if (typeof payload === "string") return payload;
  if (Array.isArray(payload)) {
    return payload
      .map((item) => item?.msg || item?.detail || JSON.stringify(item))
      .join("; ");
  }
  if (typeof payload.detail === "string") return payload.detail;
  if (payload.detail) return extractDetail(payload.detail);
  if (typeof payload.message === "string") return payload.message;
  return null;
}

async function request(path, { method = "GET", body, timeout = DEFAULT_TIMEOUT } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const contentType = response.headers.get("content-type") || "";
    const payload = contentType.includes("application/json")
      ? await response.json().catch(() => null)
      : await response.text().catch(() => "");

    if (!response.ok) {
      throw new ApiError(
        extractDetail(payload) || `Request failed (${response.status})`,
        { status: response.status, detail: payload }
      );
    }

    return payload;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(describeFailure(error), { detail: error?.message });
  } finally {
    clearTimeout(timer);
  }
}

function query(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  });
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export const api = {
  health: () => request("/api/health"),

  stations: (scenario) => request(`/api/stations${query({ scenario })}`),

  alerts: (scenario, status) =>
    request(`/api/alerts${query({ scenario, status })}`),

  summary: (scenario) =>
    request(`/api/detection/summary${query({ scenario })}`),

  prediction: (stationId, scenario, horizonHours = 12) =>
    request(
      `/api/predictions/${encodeURIComponent(stationId)}${query({
        scenario,
        horizon_hours: horizonHours,
      })}`
    ),

  history: (stationId, scenario, hours = 24) =>
    request(
      `/api/stations/${encodeURIComponent(stationId)}/history${query({
        scenario,
        hours,
      })}`
    ),

  downstream: (scenario, sourceStationId) =>
    request(
      `/api/downstream-impact${query({
        scenario,
        source_station_id: sourceStationId,
      })}`
    ),

  remediate: (payload) =>
    request("/api/remediate", { method: "POST", body: payload }),

  updateAlert: (alertId, payload) =>
    request(`/api/alerts/${encodeURIComponent(alertId)}`, {
      method: "PATCH",
      body: payload,
    }),

  setScenario: (scenario) =>
    request("/api/scenario", { method: "POST", body: { scenario } }),

  reset: () => request("/api/reset", { method: "POST" }),

  reportUrl: (format = "csv", scenario) =>
    `${API_BASE}/api/report/export${query({ format, scenario })}`,
};

export default api;
