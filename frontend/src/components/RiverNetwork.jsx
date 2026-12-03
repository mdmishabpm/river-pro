import { useMemo, useState } from "react";
import { ArrowRight, Droplets, Gauge, MapPin, Radio, Waves } from "lucide-react";

import {
  cx,
  num,
  riskTheme,
  wqiTheme,
} from "../lib/format";
import { scenarioById } from "../lib/scenarios";
import { Chip, EmptyState, KeyValue, Meter, Panel, PanelHead, RiskBadge } from "./ui";

/* ------------------------------------------------------------------ */
/* River geometry                                                      */
/* ------------------------------------------------------------------ */

const CONTROL_POINTS = [
  { x: -40, y: 210 },
  { x: 110, y: 140 },
  { x: 250, y: 250 },
  { x: 410, y: 135 },
  { x: 560, y: 215 },
  { x: 720, y: 125 },
  { x: 880, y: 240 },
  { x: 1040, y: 170 },
];

function catmullRomPath(points) {
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x} ${p2.y}`;
  }
  return d;
}

function pointOnCurve(points, t) {
  const segments = points.length - 1;
  const scaled = Math.min(Math.max(t, 0), 1) * segments;
  const index = Math.min(Math.floor(scaled), segments - 1);
  const local = scaled - index;
  const p0 = points[index - 1] || points[index];
  const p1 = points[index];
  const p2 = points[index + 1];
  const p3 = points[index + 2] || p2;

  const t2 = local * local;
  const t3 = t2 * local;

  const x =
    0.5 *
    (2 * p1.x +
      (-p0.x + p2.x) * local +
      (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
      (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
  const y =
    0.5 *
    (2 * p1.y +
      (-p0.y + p2.y) * local +
      (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
      (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);

  return { x, y };
}

const RIVER_PATH = catmullRomPath(CONTROL_POINTS);

function StationPin({ station, position, selected, onSelect, index }) {
  const theme = riskTheme(station.risk);
  const critical = station.risk === "HIGH";

  return (
    <button
      type="button"
      onClick={() => onSelect(station)}
      aria-pressed={selected}
      aria-label={`${station.name} — ${station.risk} risk`}
      className="group absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center focus-visible:z-30"
      style={{ left: `${position.left}%`, top: `${position.top}%` }}
    >
      <span className="relative grid place-items-center">
        {critical ? (
          <span
            className="absolute h-9 w-9 rounded-full animate-pulse-ring"
            style={{ background: `${theme.hex}33` }}
          />
        ) : null}
        <span
          className={cx(
            "grid h-8 w-8 place-items-center rounded-full border-2 transition-all duration-300",
            selected ? "scale-110" : "group-hover:scale-110"
          )}
          style={{
            color: theme.hex,
            borderColor: theme.hex,
            background: `${theme.hex}22`,
            boxShadow: selected
              ? `0 0 0 3px ${theme.hex}33, 0 0 24px ${theme.hex}66`
              : `0 0 0 0 transparent`,
          }}
        >
          <MapPin size={14} strokeWidth={2.4} />
        </span>
      </span>

      <span
        className={cx(
          "mt-1.5 whitespace-nowrap rounded-md border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold tracking-wide backdrop-blur-sm transition-colors",
          selected
            ? "border-white/25 bg-abyss-950/90 text-white"
            : "border-white/10 bg-abyss-950/70 text-slate-300 group-hover:text-white"
        )}
        style={{ animation: `fade-in .5s ease ${index * 80 + 200}ms both` }}
      >
        {station.id}
      </span>
    </button>
  );
}

export default function RiverNetwork({ stations = [], scenario, onNavigate }) {
  const [selectedId, setSelectedId] = useState(null);

  const geometry = useMemo(() => {
    if (!stations.length) return { pins: [], ticks: [] };

    const maxKm = Math.max(...stations.map((station) => Number(station.river_km) || 0), 1);
    const toCurve = (km) => 0.06 + 0.88 * (Math.min(km, maxKm) / maxKm);

    const pins = stations.map((station) => {
      const point = pointOnCurve(CONTROL_POINTS, toCurve(Number(station.river_km) || 0));
      return {
        station,
        left: (point.x / 1000) * 100,
        top: (point.y / 400) * 100,
      };
    });

    const tickStep = maxKm > 60 ? 20 : 10;
    const ticks = [];
    for (let km = 0; km <= maxKm; km += tickStep) {
      const point = pointOnCurve(CONTROL_POINTS, toCurve(km));
      ticks.push({ km, left: (point.x / 1000) * 100, top: (point.y / 400) * 100 });
    }

    return { pins, ticks, maxKm };
  }, [stations]);

  const selected =
    stations.find((station) => station.id === selectedId) || stations[0] || null;

  const highCount = stations.filter((station) => station.risk === "HIGH").length;
  const scenarioMeta = scenarioById(scenario);
  const isEvent = scenario !== "clean" && scenario !== "baseline";

  return (
    <Panel className="overflow-hidden">
      <div className="p-5 md:p-6">
        <PanelHead
          icon={Waves}
          eyebrow="Basin schematic"
          title="Interactive river network"
          subtitle={`${stations.length} telemetry nodes along the modelled corridor · upstream → downstream`}
          right={
            <>
              <Chip tone={isEvent ? "rose" : "mint"}>
                <Radio size={11} />
                {scenarioMeta.label}
              </Chip>
              <Chip tone="neutral">{highCount} high risk</Chip>
            </>
          }
        />

        <div className="relative mt-5 overflow-hidden rounded-2xl border border-white/[0.07] bg-abyss-950">
          <div className="absolute inset-0 bg-grid-dense opacity-40" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_120%_at_50%_0%,rgba(53,213,242,0.12),transparent_60%)]" />

          <div className="relative h-[320px] w-full sm:h-[370px]">
            <svg
              viewBox="0 0 1000 400"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="river-body" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#0d4f63" />
                  <stop offset="45%" stopColor="#17809b" />
                  <stop offset="100%" stopColor="#0d4f63" />
                </linearGradient>
                <linearGradient id="river-glow" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#35d5f2" stopOpacity="0.1" />
                  <stop offset="50%" stopColor="#35d5f2" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#3ee0a8" stopOpacity="0.12" />
                </linearGradient>
              </defs>

              <path
                d={RIVER_PATH}
                fill="none"
                stroke="url(#river-glow)"
                strokeWidth="92"
                strokeLinecap="round"
                opacity="0.55"
              />
              <path
                d={RIVER_PATH}
                fill="none"
                stroke="url(#river-body)"
                strokeWidth="46"
                strokeLinecap="round"
              />
              <path
                d={RIVER_PATH}
                fill="none"
                stroke="#6fe3ff"
                strokeWidth="1.4"
                strokeOpacity="0.55"
                strokeDasharray="18 22"
                className="river-flow"
              />
              <path
                d={RIVER_PATH}
                fill="none"
                stroke="#a5eeff"
                strokeWidth="0.8"
                strokeOpacity="0.25"
                strokeDasharray="2 14"
                className="river-flow"
                style={{ animationDuration: "22s" }}
              />
            </svg>

            <div className="pointer-events-none absolute left-4 top-3.5 font-mono text-[9.5px] uppercase tracking-[0.22em] text-slate-500">
              Upstream
            </div>
            <div className="pointer-events-none absolute bottom-3.5 right-4 font-mono text-[9.5px] uppercase tracking-[0.22em] text-slate-500">
              Downstream
            </div>

            {geometry.ticks?.map((tick) => (
              <div
                key={tick.km}
                className="pointer-events-none absolute -translate-x-1/2 font-mono text-[9px] text-slate-600"
                style={{ left: `${tick.left}%`, top: `${tick.top}%`, transform: "translate(-50%, 62px)" }}
              >
                {tick.km}km
              </div>
            ))}

            {geometry.pins.map((pin, index) => (
              <StationPin
                key={pin.station.id}
                station={pin.station}
                position={pin}
                index={index}
                selected={selected?.id === pin.station.id}
                onSelect={(station) => setSelectedId(station.id)}
              />
            ))}

            {!stations.length ? (
              <div className="absolute inset-0 grid place-items-center">
                <EmptyState
                  icon={Waves}
                  title="No station telemetry"
                  description="Start the FastAPI service to populate the basin schematic."
                  className="border-none bg-transparent"
                />
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-4 border-t border-white/[0.06] px-4 py-2.5">
            {[
              ["Low", "#3ee0a8"],
              ["Medium", "#fbbf24"],
              ["High", "#fb7185"],
            ].map(([label, color]) => (
              <span key={label} className="flex items-center gap-1.5 text-[10.5px] text-slate-400">
                <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                {label} risk
              </span>
            ))}
            <span className="ml-auto font-mono text-[9.5px] uppercase tracking-[0.16em] text-slate-600">
              Schematic · not geospatial
            </span>
          </div>
        </div>
      </div>

      {selected ? (
        <div className="grid gap-5 border-t border-white/[0.07] bg-white/[0.015] p-5 md:grid-cols-[1.1fr_1fr] md:p-6">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-white">{selected.name}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                  {selected.zone}
                </p>
              </div>
              <RiskBadge risk={selected.risk} />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2">
              <KeyValue label="Station" value={selected.id} />
              <KeyValue label="River km" value={`${num(selected.river_km, 1)} km`} />
              <KeyValue label="Flow" value={`${num(selected.flow_m3s, 0)} m³/s`} />
              <KeyValue label="Asset" value={selected.critical_asset} mono={false} />
            </div>

            <div className="mt-4 rounded-xl border border-white/[0.07] bg-abyss-900/60 p-3">
              <p className="label-xs">Pollution signature</p>
              <p className="mt-1.5 text-[13px] font-medium text-aqua-200">
                {selected.pollution_signature?.primary_source || "—"}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <Meter
                  value={selected.pollution_signature?.confidence || 0}
                  color="#35d5f2"
                  height={4}
                />
                <span className="metric shrink-0 text-[10px] text-slate-400">
                  {num(selected.pollution_signature?.confidence, 1)}%
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {[
              ["pH", num(selected.ph, 2), "6.5 – 8.5", 14, selected.ph],
              ["Dissolved O₂", `${num(selected.dissolved_oxygen, 2)} mg/L`, "≥ 6.0 mg/L", 12, selected.dissolved_oxygen],
              ["Turbidity", `${num(selected.turbidity, 1)} NTU`, "≤ 25 NTU", 90, selected.turbidity],
            ].map(([label, value, range, max, raw]) => (
              <div key={label}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[11px] text-slate-400">{label}</span>
                  <span className="metric text-[11px] text-slate-200">{value}</span>
                </div>
                <div className="mt-1.5">
                  <Meter
                    value={raw}
                    max={max}
                    color={riskTheme(selected.risk).hex}
                    height={4}
                  />
                </div>
                <p className="mt-1 font-mono text-[9.5px] text-slate-600">safe {range}</p>
              </div>
            ))}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="rounded-lg border border-white/[0.07] bg-abyss-900/60 px-3 py-2">
                <p className="label-xs">WQI</p>
                <p
                  className="metric mt-1 text-lg font-semibold"
                  style={{ color: wqiTheme(selected.wqi).hex }}
                >
                  {num(selected.wqi, 1)}
                </p>
              </div>
              <div className="rounded-lg border border-white/[0.07] bg-abyss-900/60 px-3 py-2">
                <p className="label-xs">Anomaly</p>
                <p className="metric mt-1 text-lg font-semibold text-aqua-200">
                  {num(selected.anomaly_score, 1)}
                </p>
              </div>
            </div>

            {onNavigate ? (
              <button
                type="button"
                onClick={() => onNavigate("monitoring")}
                className="btn btn-ghost w-full justify-between"
              >
                <span className="flex items-center gap-2">
                  <Gauge size={14} /> Inspect station detail
                </span>
                <ArrowRight size={14} />
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="border-t border-white/[0.07] p-5">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Droplets size={14} />
            Select a station pin to inspect live telemetry.
          </div>
        </div>
      )}
    </Panel>
  );
}
