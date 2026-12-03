import { useMemo } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BrainCircuit,
  Droplets,
  Radio,
  ShieldCheck,
  Signal,
  Users,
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

import RiverNetwork from "../components/RiverNetwork";
import { ChartShell, ChartTooltip } from "../components/charts";
import { AXIS_PROPS, CHART } from "../lib/chartTheme";
import {
  Chip,
  EmptyState,
  Gauge,
  KeyValue,
  Meter,
  Panel,
  PanelHead,
  RiskBadge,
  SectionHead,
  Skeleton,
  StatCard,
} from "../components/ui";
import { api } from "../services/api";
import { useResource } from "../lib/hooks";
import {
  compact,
  complianceTheme,
  cx,
  int,
  num,
  relativeTime,
  riskTheme,
  RISK_ORDER,
  wqiTheme,
} from "../lib/format";
import { scenarioById } from "../lib/scenarios";

function TrendChart({ history, loading, stationName }) {
  const data = history || [];

  return (
    <Panel className="p-5">
      <PanelHead
        icon={Activity}
        eyebrow="Rolling 24 h"
        title="Water quality trend"
        subtitle={
          stationName
            ? `Diurnal telemetry history · ${stationName}`
            : "Diurnal telemetry history"
        }
        right={
          <div className="flex items-center gap-3 text-[10px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: CHART.ph }} />
              pH
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: CHART.oxygen }} />
              Dissolved O₂
            </span>
          </div>
        }
      />

      <ChartShell height={252} className="mt-4" empty={!loading && data.length === 0}>
        {loading && data.length === 0 ? (
          <div className="h-full w-full">
            <Skeleton className="h-full w-full" />
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="overviewPh" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CHART.ph} stopOpacity={0.32} />
                  <stop offset="100%" stopColor={CHART.ph} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="overviewO2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CHART.oxygen} stopOpacity={0.26} />
                  <stop offset="100%" stopColor={CHART.oxygen} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={CHART.grid} strokeDasharray="3 5" vertical={false} />
              <XAxis dataKey="time" {...AXIS_PROPS} minTickGap={26} />
              <YAxis {...AXIS_PROPS} width={42} domain={["auto", "auto"]} />
              <Tooltip
                content={<ChartTooltip units={{ ph: "pH", dissolved_oxygen: "mg/L" }} />}
                cursor={{ stroke: "rgba(150,197,226,0.2)", strokeWidth: 1 }}
              />
              <Area
                type="monotone"
                dataKey="dissolved_oxygen"
                name="Dissolved O₂"
                stroke={CHART.oxygen}
                strokeWidth={2}
                fill="url(#overviewO2)"
                activeDot={{ r: 3.5, strokeWidth: 0 }}
              />
              <Area
                type="monotone"
                dataKey="ph"
                name="pH"
                stroke={CHART.ph}
                strokeWidth={2}
                fill="url(#overviewPh)"
                activeDot={{ r: 3.5, strokeWidth: 0 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </ChartShell>
    </Panel>
  );
}

function RiskBreakdown({ counts, total, stations, onNavigate }) {
  const rows = RISK_ORDER.map((risk) => ({
    risk,
    count: counts[risk] || 0,
    theme: riskTheme(risk),
  }));

  const ranked = [...stations]
    .sort((a, b) => (b.severity_score ?? 0) - (a.severity_score ?? 0))
    .slice(0, 3);

  return (
    <Panel className="flex flex-col p-5">
      <PanelHead
        icon={ShieldCheck}
        eyebrow="Screening output"
        title="Risk distribution"
        subtitle="Hybrid rules + ML anomaly consensus"
      />

      <div className="mt-5 space-y-4">
        {rows.map((row, index) => (
          <div key={row.risk}>
            <div className="flex items-baseline justify-between">
              <span className="flex items-center gap-2 text-xs text-slate-300">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: row.theme.hex }}
                />
                {row.theme.label} risk
              </span>
              <span className="metric text-sm font-semibold" style={{ color: row.theme.hex }}>
                {row.count}
                <span className="ml-1 text-[10px] font-normal text-slate-600">
                  / {total}
                </span>
              </span>
            </div>
            <div className="mt-1.5">
              <Meter
                value={row.count}
                max={total || 1}
                color={row.theme.hex}
                height={5}
                delay={index * 90}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 border-t border-white/[0.07] pt-4">
        <p className="label-xs">Priority queue</p>
        <div className="mt-2.5 space-y-2.5">
          {ranked.length ? (
            ranked.map((station) => (
              <div key={station.id} className="flex items-center gap-3">
                <span
                  className="h-6 w-1 shrink-0 rounded-full"
                  style={{ background: riskTheme(station.risk).hex }}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-slate-200">
                    {station.name}
                  </p>
                  <p className="font-mono text-[10px] text-slate-600">
                    {station.id} · severity {num(station.severity_score, 1)}
                  </p>
                </div>
                <RiskBadge risk={station.risk} dot={false} />
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-500">Awaiting station data…</p>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onNavigate("alerts")}
        className="btn btn-ghost mt-4 w-full justify-between"
      >
        Open alert center
        <ArrowUpRight size={14} />
      </button>
    </Panel>
  );
}

export default function Overview({
  stations,
  alerts,
  summary,
  health,
  scenario,
  connection,
  onNavigate,
  loading,
}) {
  const priority = useMemo(() => {
    if (!stations.length) return null;
    return [...stations].sort(
      (a, b) => (b.severity_score ?? 0) - (a.severity_score ?? 0)
    )[0];
  }, [stations]);

  const historyRes = useResource(
    `history:${priority?.id ?? "none"}:${scenario}`,
    () =>
      priority
        ? api.history(priority.id, scenario, 24)
        : Promise.resolve({ history: [] }),
    { pollMs: 120000, cache: true }
  );

  const counts = useMemo(() => {
    const base = { HIGH: 0, MEDIUM: 0, LOW: 0 };
    stations.forEach((station) => {
      if (base[station.risk] !== undefined) base[station.risk] += 1;
    });
    return base;
  }, [stations]);

  const basinWqi = summary?.basin_average_wqi ?? (
    stations.length
      ? stations.reduce((sum, station) => sum + (station.wqi || 0), 0) / stations.length
      : null
  );

  const avgOxygen = stations.length
    ? stations.reduce((sum, station) => sum + Number(station.dissolved_oxygen || 0), 0) /
      stations.length
    : null;

  const avgPh = stations.length
    ? stations.reduce((sum, station) => sum + Number(station.ph || 0), 0) / stations.length
    : null;

  const population = stations.reduce(
    (sum, station) => sum + Number(station.population_served || 0),
    0
  );

  const corridorKm = stations.length
    ? Math.max(...stations.map((station) => Number(station.river_km) || 0))
    : 0;

  const peakAnomaly =
    summary?.peak_anomaly_score ??
    (stations.length
      ? Math.max(...stations.map((station) => station.anomaly_score || 0))
      : null);

  const sensorHealth = stations.length
    ? stations.reduce((sum, station) => sum + Number(station.sensor_health || 0), 0) /
      stations.length
    : null;

  const trend = historyRes.data?.history ?? [];
  const grade = wqiTheme(basinWqi).label;
  const scenarioMeta = scenarioById(scenario);

  const tableRows = useMemo(
    () =>
      [...stations].sort(
        (a, b) => (b.severity_score ?? 0) - (a.severity_score ?? 0)
      ),
    [stations]
  );

  return (
    <div className="space-y-6">
      <SectionHead
        eyebrow="Monitor · Predict · Protect"
        icon={Radio}
        title="Basin intelligence overview"
        description="A hybrid machine-learning control room for river telemetry: regulatory screening, isolation-forest anomaly detection, source attribution and downstream plume forecasting."
        right={
          <>
            <Chip tone="neutral">
              <Signal size={11} />
              {connection.label}
            </Chip>
            <Chip tone={scenario === "clean" ? "mint" : scenario === "baseline" ? "neutral" : "rose"}>
              {scenarioMeta.label}
            </Chip>
          </>
        }
      />

      {/* Hero ------------------------------------------------------- */}
      <Panel glow className="overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.35]" />
        <div className="pointer-events-none absolute -right-24 -top-28 h-64 w-64 rounded-full bg-aqua-400/10 blur-3xl animate-float" />

        <div className="relative grid gap-8 p-5 sm:p-6 lg:grid-cols-[1.55fr_auto] lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Chip tone="aqua">
                <BrainCircuit size={11} />
                Hybrid ML engine
              </Chip>
              <Chip tone="neutral">IsolationForest · RandomForest · Ridge</Chip>
            </div>

            <h2 className="mt-4 max-w-xl text-[1.45rem] font-semibold leading-tight tracking-tight text-white sm:text-[1.75rem]">
              {counts.HIGH > 0 ? (
                <>
                  <span className="text-rose-300">{counts.HIGH} station{counts.HIGH > 1 ? "s" : ""}</span>{" "}
                  breaching ecological thresholds
                </>
              ) : (
                <>
                  Corridor <span className="text-mint-300">within ecological limits</span>
                </>
              )}
            </h2>

            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
              {scenarioMeta.description}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
              <KeyValue label="Stations" value={int(stations.length)} />
              <KeyValue label="Corridor" value={`${num(corridorKm, 0)} km`} />
              <KeyValue label="Population served" value={compact(population)} />
              <KeyValue label="Avg dissolved O₂" value={`${num(avgOxygen, 2)} mg/L`} />
              <KeyValue label="Sensor health" value={`${num(sensorHealth, 0)}%`} />
              <KeyValue
                label="Last sync"
                value={connection.syncedAt ? relativeTime(new Date(connection.syncedAt).toISOString()) : "—"}
              />
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigate("predictions")}
                className="btn btn-primary"
              >
                <BrainCircuit size={15} />
                Run inference review
              </button>
              <button
                type="button"
                onClick={() => onNavigate("alerts")}
                className="btn btn-ghost"
              >
                <AlertTriangle size={15} />
                {alerts.length} active alert{alerts.length === 1 ? "" : "s"}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-6 lg:justify-end">
            <Gauge
              value={basinWqi ?? 0}
              label="Basin WQI"
              decimals={1}
              color={wqiTheme(basinWqi).hex}
              caption={
                basinWqi === null
                  ? "Awaiting telemetry"
                  : `${grade} · weighted NSF index`
              }
            />
            <div className="hidden space-y-3 sm:block">
              <div className="flex items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.025] px-3 py-2">
                <Users size={14} className="text-aqua-300/80" />
                <div>
                  <p className="label-xs">Exposure</p>
                  <p className="metric text-xs text-slate-200">{int(population)} people</p>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.025] px-3 py-2">
                <Waves size={14} className="text-mint-300/80" />
                <div>
                  <p className="label-xs">Peak anomaly</p>
                  <p className="metric text-xs text-slate-200">
                    {peakAnomaly === null ? "—" : `${num(peakAnomaly, 1)} / 100`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.025] px-3 py-2">
                <BrainCircuit size={14} className="text-aqua-300/80" />
                <div>
                  <p className="label-xs">Model</p>
                  <p className="text-[11px] font-medium text-slate-200">
                    {health?.ml_model_ready ? "Ready" : "Checking"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Panel>

      {/* KPI -------------------------------------------------------- */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Basin WQI"
          value={basinWqi}
          unit="/ 100"
          icon={Droplets}
          accent={wqiTheme(basinWqi).hex}
          hint={`${grade} · weighted quality index`}
          delay={0}
        />
        <StatCard
          label="Average pH"
          value={avgPh}
          decimals={2}
          unit="pH"
          icon={Wind}
          accent="#35d5f2"
          hint="Safe window 6.5 – 8.5"
          delay={60}
        />
        <StatCard
          label="Active alerts"
          value={alerts.length}
          decimals={0}
          unit="events"
          icon={AlertTriangle}
          accent="#fb7185"
          hint={counts.HIGH ? `${counts.HIGH} high-risk station` : "No critical breaches"}
          delay={120}
        />
        <StatCard
          label="Peak anomaly"
          value={peakAnomaly}
          decimals={1}
          unit="/ 100"
          icon={Activity}
          accent="#fbbf24"
          hint="IsolationForest consensus score"
          delay={180}
        />
      </div>

      {/* Trend + risk ----------------------------------------------- */}
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <TrendChart
            history={trend}
            loading={historyRes.isLoading}
            stationName={priority?.name}
          />
        </div>
        <RiskBreakdown
          counts={counts}
          total={stations.length}
          stations={stations}
          onNavigate={onNavigate}
        />
      </div>

      <RiverNetwork stations={stations} scenario={scenario} onNavigate={onNavigate} />

      {/* Station table ---------------------------------------------- */}
      <Panel className="p-5">
        <PanelHead
          icon={Waves}
          eyebrow="Telemetry grid"
          title="Station status"
          subtitle="Ranked by regulatory severity · screening values, not lab confirmations"
          right={
            <button
              type="button"
              onClick={() => onNavigate("monitoring")}
              className="btn btn-ghost"
            >
              Full monitoring
              <ArrowUpRight size={14} />
            </button>
          }
        />

        {loading ? (
          <div className="mt-4 space-y-2">
            {[0, 1, 2, 3, 4].map((row) => (
              <Skeleton key={row} className="h-11 w-full" />
            ))}
          </div>
        ) : stations.length === 0 ? (
          <EmptyState
            icon={Waves}
            className="mt-4"
            title="No stations reporting"
            description="The FastAPI telemetry service returned an empty station set. Check that the backend service is running."
          />
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="data-table min-w-[720px]">
              <thead>
                <tr>
                  <th>Station</th>
                  <th>WQI</th>
                  <th>DO</th>
                  <th>Turbidity</th>
                  <th>Anomaly</th>
                  {tableRows.some((row) => row.is_custom_override) ? <th>Mode</th> : null}
                  <th className="text-right">Risk</th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map((station) => {
                  const wqi = wqiTheme(station.wqi);
                  return (
                    <tr key={station.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <span
                            className="h-7 w-1 rounded-full"
                            style={{ background: riskTheme(station.risk).hex }}
                          />
                          <div>
                            <p className="font-medium text-white">{station.name}</p>
                            <p className="font-mono text-[10px] text-slate-500">
                              {station.id} · km {num(station.river_km, 1)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <span
                            className="metric w-10 text-xs font-semibold"
                            style={{ color: wqi.hex }}
                          >
                            {num(station.wqi, 1)}
                          </span>
                          <div className="w-16">
                            <Meter value={station.wqi} color={wqi.hex} height={4} />
                          </div>
                        </div>
                      </td>
                      <td className="metric text-xs">
                        {num(station.dissolved_oxygen, 2)}
                        <span className="ml-1 text-[9.5px] text-slate-600">mg/L</span>
                      </td>
                      <td className="metric text-xs">
                        {num(station.turbidity, 1)}
                        <span className="ml-1 text-[9.5px] text-slate-600">NTU</span>
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <span className="metric text-xs text-aqua-200">
                            {num(station.anomaly_score, 1)}
                          </span>
                          <div className="w-12">
                            <Meter
                              value={station.anomaly_score}
                              color={station.is_anomalous ? "#fb7185" : "#35d5f2"}
                              height={4}
                            />
                          </div>
                        </div>
                      </td>
                      {tableRows.some((row) => row.is_custom_override) ? (
                        <td>
                          {station.is_custom_override ? (
                            <Chip tone="amber">Override</Chip>
                          ) : (
                            <span className="font-mono text-[10px] text-slate-600">
                              scenario
                            </span>
                          )}
                        </td>
                      ) : null}
                      <td className="text-right">
                        <RiskBadge risk={station.risk} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {/* Compliance snapshot ---------------------------------------- */}
      {priority ? (
        <Panel className="p-5">
          <PanelHead
            icon={ShieldCheck}
            eyebrow="Parameter compliance"
            title={`${priority.name} · live screening`}
            subtitle="WHO / EPA / CPCB-aligned demonstration thresholds"
            right={
              <span
                className={cx(
                  "font-mono text-[10px] uppercase tracking-[0.14em]",
                  complianceTheme(priority.compliance?.some((item) => item.status === "BREACH") ? "BREACH" : "OPTIMAL").text
                )}
              >
                {priority.compliance?.filter((item) => item.status === "BREACH").length || 0} breaches
              </span>
            }
          />

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(priority.compliance || []).map((item) => {
              const theme = complianceTheme(item.status);
              return (
                <div
                  key={item.parameter}
                  className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 transition-colors hover:border-white/15"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[11px] text-slate-400">{item.label}</span>
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ background: theme.hex }}
                    />
                  </div>
                  <p className="metric mt-1.5 text-base font-semibold text-white">
                    {num(item.value, 2)}
                    <span className="ml-1 text-[9.5px] font-normal text-slate-500">
                      {item.unit}
                    </span>
                  </p>
                  <p className="mt-1 font-mono text-[9.5px] text-slate-600">
                    safe {item.safe_range}
                  </p>
                </div>
              );
            })}
          </div>
        </Panel>
      ) : null}
    </div>
  );
}
