import { useMemo, useState } from "react";
import {
  BatteryCharging,
  Droplets,
  Gauge as GaugeIcon,
  Search,
  ShieldCheck,
  Signal,
  Thermometer,
  Waves,
  Wind,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ChartShell, ChartTooltip } from "../components/charts";
import { AXIS_PROPS, CHART } from "../lib/chartTheme";
import {
  Chip,
  EmptyState,
  KeyValue,
  Meter,
  Panel,
  PanelHead,
  RiskBadge,
  SectionHead,
  Skeleton,
} from "../components/ui";
import { api } from "../services/api";
import { useResource } from "../lib/hooks";
import {
  complianceTheme,
  cx,
  num,
  riskTheme,
  wqiTheme,
} from "../lib/format";

const METRICS = [
  { id: "ph", label: "pH", color: CHART.ph, unit: "pH" },
  { id: "dissolved_oxygen", label: "Dissolved O₂", color: CHART.oxygen, unit: "mg/L" },
  { id: "turbidity", label: "Turbidity", color: CHART.turbidity, unit: "NTU" },
  { id: "conductivity", label: "Conductivity", color: CHART.conductivity, unit: "µS/cm" },
];

const RISK_FILTERS = ["ALL", "HIGH", "MEDIUM", "LOW"];

function StationRow({ station, selected, onSelect }) {
  const theme = riskTheme(station.risk);
  return (
    <button
      type="button"
      onClick={() => onSelect(station.id)}
      aria-pressed={selected}
      className={cx(
        "group relative w-full rounded-xl border px-3 py-2.5 text-left transition-all duration-200",
        selected
          ? "border-aqua-400/40 bg-aqua-400/[0.09]"
          : "border-white/[0.06] bg-white/[0.015] hover:border-white/15 hover:bg-white/[0.04]"
      )}
    >
      <div className="flex items-center gap-2.5">
        <span
          className="h-7 w-[3px] shrink-0 rounded-full"
          style={{ background: theme.hex }}
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12.5px] font-medium text-slate-100">{station.name}</p>
          <p className="font-mono text-[10px] text-slate-500">
            {station.id} · km {num(station.river_km, 1)}
          </p>
        </div>
        <span className="metric text-xs" style={{ color: wqiTheme(station.wqi).hex }}>
          {num(station.wqi, 0)}
        </span>
      </div>
    </button>
  );
}

function MetricTile({ icon: Icon, label, value, unit, color }) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
      <div className="flex items-center gap-1.5 text-slate-500">
        <Icon size={12} style={{ color }} />
        <span className="text-[10px] uppercase tracking-[0.08em]">{label}</span>
      </div>
      <p className="metric mt-1.5 text-[15px] font-semibold text-white">
        {value}
        {unit ? <span className="ml-1 text-[9.5px] font-normal text-slate-500">{unit}</span> : null}
      </p>
    </div>
  );
}

export default function Monitoring({ stations, scenario, loading }) {
  const [query, setQuery] = useState("");
  const [riskFilter, setRiskFilter] = useState("ALL");
  const [selectedId, setSelectedId] = useState(null);
  const [metric, setMetric] = useState("dissolved_oxygen");

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return stations.filter((station) => {
      const matchesRisk = riskFilter === "ALL" || station.risk === riskFilter;
      const matchesQuery =
        !term ||
        station.name.toLowerCase().includes(term) ||
        station.id.toLowerCase().includes(term) ||
        (station.zone || "").toLowerCase().includes(term);
      return matchesRisk && matchesQuery;
    });
  }, [stations, query, riskFilter]);

  const selected =
    stations.find((station) => station.id === selectedId) ||
    filtered[0] ||
    stations[0] ||
    null;

  const historyRes = useResource(
    `monitor-history:${selected?.id ?? "none"}:${scenario}`,
    () =>
      selected
        ? api.history(selected.id, scenario, 24)
        : Promise.resolve({ history: [] }),
    { cache: true, pollMs: 90000 }
  );

  const history = historyRes.data?.history ?? [];
  const activeMetric = METRICS.find((item) => item.id === metric) || METRICS[0];
  const breaches = (selected?.compliance || []).filter((item) => item.status === "BREACH");
  const watch = (selected?.compliance || []).filter((item) => item.status === "WATCH");

  return (
    <div className="space-y-6">
      <SectionHead
        eyebrow="Live telemetry"
        icon={Waves}
        title="Monitoring network"
        description="Inspect multi-parameter telemetry per station: diurnal history, threshold compliance, sensor integrity and ML anomaly consensus."
        right={
          <>
            <Chip tone="neutral">{stations.length} nodes</Chip>
            <Chip tone={breaches.length ? "rose" : "mint"}>
              <ShieldCheck size={11} />
              {breaches.length} breach{breaches.length === 1 ? "" : "es"}
            </Chip>
          </>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[320px_1fr]">
        {/* Station index ------------------------------------------- */}
        <Panel className="flex h-fit flex-col p-4 xl:sticky xl:top-[132px]">
          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search station, id or zone"
              aria-label="Search stations"
              className="w-full rounded-xl border border-white/[0.08] bg-abyss-950/70 py-2 pl-9 pr-3 text-xs text-slate-200 placeholder:text-slate-600 focus:border-aqua-400/50 focus:outline-none"
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {RISK_FILTERS.map((risk) => (
              <button
                key={risk}
                type="button"
                onClick={() => setRiskFilter(risk)}
                className={cx(
                  "rounded-lg border px-2 py-1 font-mono text-[10px] uppercase tracking-[0.08em] transition-colors",
                  riskFilter === risk
                    ? "border-aqua-400/40 bg-aqua-400/12 text-aqua-200"
                    : "border-white/[0.07] text-slate-500 hover:text-slate-300"
                )}
              >
                {risk}
              </button>
            ))}
          </div>

          <div className="mt-3 max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
            {loading ? (
              [0, 1, 2, 3, 4].map((row) => <Skeleton key={row} className="h-12 w-full" />)
            ) : filtered.length ? (
              filtered.map((station) => (
                <StationRow
                  key={station.id}
                  station={station}
                  selected={selected?.id === station.id}
                  onSelect={setSelectedId}
                />
              ))
            ) : (
              <p className="py-6 text-center text-xs text-slate-500">No matching stations.</p>
            )}
          </div>

          <div className="mt-3 flex items-center gap-2 border-t border-white/[0.07] pt-3 text-[10px] text-slate-600">
            <Signal size={12} />
            Polling /api/stations · 60 s
          </div>
        </Panel>

        {/* Detail --------------------------------------------------- */}
        {!selected ? (
          <EmptyState
            icon={Waves}
            title="No station selected"
            description="Start the backend service to stream station telemetry into the monitoring grid."
          />
        ) : (
          <div className="space-y-5">
            <Panel glow className="overflow-hidden p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500">
                      {selected.id}
                    </span>
                    {selected.is_custom_override ? (
                      <Chip tone="amber">Manual override</Chip>
                    ) : (
                      <Chip tone="neutral">Scenario telemetry</Chip>
                    )}
                  </div>
                  <h2 className="mt-1.5 text-lg font-semibold tracking-tight text-white">
                    {selected.name}
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">{selected.zone}</p>
                  <p className="mt-1.5 font-mono text-[10px] text-slate-600">
                    {selected.critical_asset} · {num(selected.population_served, 0)} people served
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <RiskBadge risk={selected.risk} />
                  <div className="flex items-center gap-2">
                    <span
                      className="metric text-xl font-semibold"
                      style={{ color: wqiTheme(selected.wqi).hex }}
                    >
                      {num(selected.wqi, 1)}
                    </span>
                    <span className="text-[10px] text-slate-500">WQI</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                <MetricTile icon={Droplets} label="pH" value={num(selected.ph, 2)} color={CHART.ph} />
                <MetricTile
                  icon={Wind}
                  label="O₂"
                  value={num(selected.dissolved_oxygen, 2)}
                  unit="mg/L"
                  color={CHART.oxygen}
                />
                <MetricTile
                  icon={GaugeIcon}
                  label="Turbidity"
                  value={num(selected.turbidity, 1)}
                  unit="NTU"
                  color={CHART.turbidity}
                />
                <MetricTile
                  icon={Thermometer}
                  label="Temp"
                  value={num(selected.temperature, 1)}
                  unit="°C"
                  color="#fb923c"
                />
                <MetricTile
                  icon={Signal}
                  label="Cond."
                  value={num(selected.conductivity, 0)}
                  unit="µS"
                  color={CHART.conductivity}
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/[0.07] pt-3 text-[10.5px] text-slate-500">
                <span className="flex items-center gap-1.5">
                  <BatteryCharging size={13} className="text-mint-300/80" />
                  Battery {num(selected.battery_pct, 0)}%
                </span>
                <span className="flex items-center gap-1.5">
                  <Signal size={13} className="text-aqua-300/80" />
                  Sensor health {num(selected.sensor_health, 0)}%
                </span>
                <span className="flex items-center gap-1.5">
                  <Waves size={13} className="text-aqua-300/80" />
                  Flow {num(selected.flow_m3s, 0)} m³/s
                </span>
                <span className="ml-auto font-mono text-[9.5px] uppercase tracking-[0.12em] text-slate-600">
                  {selected.pollution_signature?.primary_source}
                </span>
              </div>
            </Panel>

            <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
              <Panel className="p-5">
                <PanelHead
                  eyebrow="24 h history"
                  title={`${activeMetric.label} trajectory`}
                  subtitle="Diurnal variation with acute-stress ramp"
                  right={
                    <div className="flex flex-wrap gap-1">
                      {METRICS.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setMetric(item.id)}
                          className={cx(
                            "rounded-md px-2 py-1 font-mono text-[10px] transition-colors",
                            metric === item.id
                              ? "bg-white/10 text-white"
                              : "text-slate-500 hover:text-slate-300"
                          )}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  }
                />

                <ChartShell
                  height={240}
                  className="mt-4"
                  empty={!historyRes.isLoading && history.length === 0}
                >
                  {historyRes.isLoading && history.length === 0 ? (
                    <Skeleton className="h-full w-full" />
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={history} margin={{ top: 6, right: 6, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="monitorFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={activeMetric.color} stopOpacity={0.3} />
                            <stop offset="100%" stopColor={activeMetric.color} stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke={CHART.grid} strokeDasharray="3 5" vertical={false} />
                        <XAxis dataKey="time" {...AXIS_PROPS} minTickGap={30} />
                        <YAxis {...AXIS_PROPS} width={44} domain={["auto", "auto"]} />
                        <Tooltip
                          content={
                            <ChartTooltip units={{ [activeMetric.id]: activeMetric.unit }} />
                          }
                          cursor={{ stroke: "rgba(150,197,226,0.18)" }}
                        />
                        <Area
                          type="monotone"
                          dataKey={activeMetric.id}
                          name={activeMetric.label}
                          stroke={activeMetric.color}
                          strokeWidth={2}
                          fill="url(#monitorFill)"
                          activeDot={{ r: 3.5, strokeWidth: 0 }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </ChartShell>

                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/[0.07] pt-3">
                  <KeyValue label="Min" value={num(Math.min(...history.map((h) => h[activeMetric.id])), 2)} />
                  <KeyValue label="Mean" value={num(history.reduce((sum, h) => sum + h[activeMetric.id], 0) / (history.length || 1), 2)} />
                  <KeyValue label="Max" value={num(Math.max(...history.map((h) => h[activeMetric.id])), 2)} />
                </div>
              </Panel>

              <Panel className="p-5">
                <PanelHead
                  eyebrow="Threshold screening"
                  title="Parameter compliance"
                  subtitle={`${breaches.length} breach · ${watch.length} watch`}
                />

                <div className="mt-4 space-y-2">
                  {(selected.compliance || []).map((item) => {
                    const theme = complianceTheme(item.status);
                    return (
                      <div key={item.parameter} className="flex items-center gap-3">
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ background: theme.hex }}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[11.5px] text-slate-300">{item.label}</p>
                          <p className="font-mono text-[9.5px] text-slate-600">
                            safe {item.safe_range}
                          </p>
                        </div>
                        <span className="metric text-[11px] text-slate-200">
                          {num(item.value, 2)}
                        </span>
                        <span
                          className={cx(
                            "w-16 shrink-0 text-right font-mono text-[9.5px] uppercase tracking-[0.08em]",
                            theme.text
                          )}
                        >
                          {theme.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 border-t border-white/[0.07] pt-3">
                  <p className="label-xs">Recommended actions</p>
                  <ul className="mt-2 space-y-1.5">
                    {(selected.recommended_actions || []).map((action) => (
                      <li key={action} className="flex gap-2 text-[11px] leading-relaxed text-slate-400">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-aqua-400" />
                        {action}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span>ML anomaly consensus</span>
                    <span className="metric text-slate-300">
                      {num(selected.anomaly_score, 1)} / 100
                    </span>
                  </div>
                  <div className="mt-2">
                    <Meter
                      value={selected.anomaly_score}
                      color={selected.is_anomalous ? "#fb7185" : "#35d5f2"}
                      height={5}
                    />
                  </div>
                  <p className="mt-2 text-[10px] leading-relaxed text-slate-600">
                    {selected.is_anomalous
                      ? "IsolationForest flagged this reading as a multivariate outlier."
                      : "Reading falls within the learned clean-regime envelope."}
                  </p>
                </div>
              </Panel>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
