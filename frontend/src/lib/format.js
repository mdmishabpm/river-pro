/**
 * Shared formatting helpers and colour tokens.
 * Every visual decision about risk / water quality lives here so the
 * whole console stays consistent.
 */

export function cx(...parts) {
  return parts.filter(Boolean).join(" ");
}

export function toNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function num(value, digits = 1, fallback = "—") {
  const n = toNumber(value);
  return n === null ? fallback : n.toFixed(digits);
}

export function int(value, fallback = "—") {
  const n = toNumber(value);
  return n === null ? fallback : Math.round(n).toLocaleString("en-US");
}

export function compact(value, fallback = "—") {
  const n = toNumber(value);
  if (n === null) return fallback;
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n);
}

export function clock(date = new Date()) {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);
}

export function stamp(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

export function relativeTime(iso) {
  if (!iso) return "—";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "—";
  const diff = Math.max(0, Date.now() - then);
  const seconds = Math.floor(diff / 1000);
  if (seconds < 10) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

/* ------------------------------------------------------------------ */
/* Risk palette                                                        */
/* ------------------------------------------------------------------ */

const RISK_THEME = {
  HIGH: {
    label: "High",
    hex: "#fb7185",
    text: "text-rose-300",
    bg: "bg-rose-400/10",
    border: "border-rose-400/35",
    dot: "bg-rose-400",
  },
  MEDIUM: {
    label: "Medium",
    hex: "#fbbf24",
    text: "text-amber-300",
    bg: "bg-amber-400/10",
    border: "border-amber-400/35",
    dot: "bg-amber-400",
  },
  LOW: {
    label: "Low",
    hex: "#3ee0a8",
    text: "text-mint-300",
    bg: "bg-mint-400/10",
    border: "border-mint-400/35",
    dot: "bg-mint-400",
  },
};

const RISK_FALLBACK = {
  label: "Unknown",
  hex: "#8fa9bd",
  text: "text-slate-400",
  bg: "bg-white/5",
  border: "border-white/15",
  dot: "bg-slate-500",
};

export function riskTheme(risk) {
  return RISK_THEME[String(risk || "").toUpperCase()] || RISK_FALLBACK;
}

export const RISK_ORDER = ["HIGH", "MEDIUM", "LOW"];

/* ------------------------------------------------------------------ */
/* Water quality palette                                               */
/* ------------------------------------------------------------------ */

export function wqiTheme(wqi) {
  const n = toNumber(wqi) ?? 0;
  if (n >= 85) return { hex: "#3ee0a8", label: "Excellent", text: "text-mint-300" };
  if (n >= 70) return { hex: "#7de8ff", label: "Good", text: "text-aqua-300" };
  if (n >= 50) return { hex: "#fbbf24", label: "Fair", text: "text-amber-300" };
  if (n >= 30) return { hex: "#fb923c", label: "Marginal", text: "text-orange-300" };
  return { hex: "#fb7185", label: "Poor", text: "text-rose-300" };
}

export function complianceTheme(status) {
  switch (String(status || "").toUpperCase()) {
    case "OPTIMAL":
      return { hex: "#3ee0a8", text: "text-mint-300", label: "Optimal" };
    case "WATCH":
      return { hex: "#fbbf24", text: "text-amber-300", label: "Watch" };
    case "BREACH":
      return { hex: "#fb7185", text: "text-rose-300", label: "Breach" };
    default:
      return { hex: "#8fa9bd", text: "text-slate-400", label: "Unknown" };
  }
}

export function alertStatusTheme(status) {
  switch (String(status || "").toUpperCase()) {
    case "OPEN":
      return "text-rose-300 border-rose-400/35 bg-rose-400/10";
    case "ACKNOWLEDGED":
      return "text-amber-300 border-amber-400/35 bg-amber-400/10";
    case "DISPATCHED":
      return "text-aqua-300 border-aqua-400/35 bg-aqua-400/10";
    case "RESOLVED":
      return "text-mint-300 border-mint-400/35 bg-mint-400/10";
    default:
      return "text-slate-400 border-white/15 bg-white/5";
  }
}

/* ------------------------------------------------------------------ */
/* Misc                                                                */
/* ------------------------------------------------------------------ */

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function stationStatus(station) {
  if (!station) return "offline";
  if (station.sensor_health < 90) return "degraded";
  return "online";
}
