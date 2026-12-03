import {
  Activity,
  CloudRain,
  Factory,
  ShieldCheck,
  Zap,
} from "lucide-react";

/**
 * Scenario catalogue — mirrors SCENARIO_METADATA in the FastAPI service.
 * `id` values must match the backend Literal type exactly.
 */
export const SCENARIOS = [
  {
    id: "baseline",
    label: "Baseline",
    short: "Baseline",
    icon: Activity,
    tone: "#8fa9bd",
    description:
      "Default telemetry: localised industrial stress at RG-002 and moderate urban runoff at RG-003.",
  },
  {
    id: "clean",
    label: "Clean River",
    short: "Clean",
    icon: ShieldCheck,
    tone: "#3ee0a8",
    description:
      "Healthy ecological baseline across the 82 km corridor with optimal dissolved oxygen and low turbidity.",
  },
  {
    id: "industrial",
    label: "Industrial Discharge",
    short: "Industrial",
    icon: Factory,
    tone: "#fb7185",
    description:
      "Acidic chemical effluent released near RG-002 (km 18.5) — conductivity, ammonia and downstream DO are affected.",
  },
  {
    id: "rainfall",
    label: "Heavy Rainfall",
    short: "Rainfall",
    icon: CloudRain,
    tone: "#35d5f2",
    description:
      "Storm runoff washes suspended solids and agricultural nitrates through every monitoring station.",
  },
  {
    id: "spike",
    label: "Pollution Spike",
    short: "Spike",
    icon: Zap,
    tone: "#fbbf24",
    description:
      "Acute contamination near RG-003 (km 34.0) threatening the municipal intake and the downstream wetland.",
  },
];

export function scenarioById(id) {
  return SCENARIOS.find((scenario) => scenario.id === id) || SCENARIOS[0];
}

export const NAV_GROUPS = [
  {
    label: "Operations",
    items: [
      { id: "overview", label: "Overview" },
      { id: "monitoring", label: "Monitoring" },
    ],
  },
  {
    label: "Intelligence",
    items: [
      { id: "predictions", label: "AI Predictions" },
      { id: "downstream", label: "Downstream Impact" },
    ],
  },
  {
    label: "Response",
    items: [{ id: "alerts", label: "Alerts & Warnings" }],
  },
];
