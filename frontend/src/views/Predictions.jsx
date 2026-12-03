import { useMemo, useState } from "react";
import {
  Activity,
  BrainCircuit,
  ChevronRight,
  Clock,
  Cpu,
  FlaskConical,
  Info,
  Layers,
  Loader2,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ChartShell, ChartTooltip } from "../components/charts";
import { AXIS_PROPS, CHART } from "../lib/chartTheme";
import {
  Chip,
  ErrorState,
  Gauge,
  Meter,
  Panel,
  PanelHead,
  RiskBadge,
  SectionHead,
  Skeleton,
} from "../components/ui";
import { api } from "../services/api";
import { useResource } from "../lib/hooks";
import { cx, num, riskTheme, wqiTheme } from "../lib/format";

const METRICS = [
  { id: "ph", label: "pH", unit: "pH", color: CHART.ph },
  { id: "oxygen", label: "Dissolved O₂", unit: "mg/L", color: CHART.oxygen },
  { id: "turbidity", label: "Turbidity", unit: "NTU", color: CHART.turbidity },
];

const HORIZONS = [6, 12, 18, 24];

function AttributionRow({ item }) {
  const positive = item.deviation_pct >= 0;
  const color = positive ? "#fb7185" : "#3ee0a8";
  const width = Math.min(Math.abs(item.deviation_pct) * 2.2, 100);

  return (
    <div className="group">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[11.5px] text-slate-300">{item.label}</span>
        <span className="metric text-[10.5px] text-slate-400">
          {num(item.value, 2)}
          <span className="ml-1 text-[9px] text-slate-600">{item.unit}</span>
          <span
            className="ml-2 font-medium"
            style={{ color }}
          >
            {positive ? "+" : ""}
            {num(item.deviation_pct, 1)}%
          </span>
        </span>
      </div>
      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className="h-full rounded-full transition-[width] duration-700"
          style={{
            width: `${width}%`,
            background: `linear-gradient(90deg, ${color}55, ${color})`,
          }}
        />
      </div>
      <div className="mt-1 flex items-center justify-between font-mono text-[9px] text-slate-600">
        <span>weight {num(item.impact_weight, 1)}%</span>
        <span>baseline {num(item.baseline, 2)}</span>
      </div>
    </div>
  );
}

export default function Predictions({ stations, scenario }) {
  const [selectedId, setSelectedId] = useState(null);
  const [horizon, setHorizon] = useState(12);
  const [metric, setMetric] = useState("ph");

  const selected =
    stations.find((station) => station.id === selectedId) || stations[0] || null;

  const predictionRes = useResource(
    `prediction:${selected?.id ?? "none"}:${scenario}:${horizon}`,
    () =>
      selected
        ? api.prediction(selected.id, scenario, horizon)
        : Promise.resolve(null),
    { pollMs: 120000, cache: true }
  );

  const prediction = predictionRes.data;
  const forecast = prediction?.forecast ?? [];
  const anomaly = prediction?.current_anomaly;
  const signature = prediction?.pollution_signature;
  const activeMetric = METRICS.find((item) => item.id === metric) || METRICS[0];

  const signatureRows = useMemo(() => {
    if (!signature?.probabilities) return [];
    return Object.entries(signature.probabilities)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value);
  }, [signature]);

  const first = forecast[0];
  const last = forecast[forecast.length - 1];
  const delta = first && last ? last[activeMetric.id] - first[activeMetric.id] : null;

  return (
    <div className="space-y-6">
      <SectionHead
        eyebrow="Inference · explainable ML"
        icon={BrainCircuit}
        title="AI prediction studio"
        description="Isolation-forest anomaly consensus, random-forest source attribution and ridge-calibrated hydrological forecasts with uncertainty envelopes."
        right={
          <Chip tone="aqua">
            <Sparkles size={11} />
            Live inference
          </Chip>
        }
      />

      {/* Controls --------------------------------------------------- */}
      <Panel className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <p className="label-xs">Inference target</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {stations.map((station) => (
                <button
                  key={station.id}
                  type="button"
                  onClick={() => setSelectedId(station.id)}
                  className={cx(
                    "flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] transition-colors",
                    selected?.id === station.id
                      ? "border-aqua-400/45 bg-aqua-400/12 text-aqua-100"
                      : "border-white/[0.07] text-slate-400 hover:border-white/20 hover:text-white"
                  )}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: riskTheme(station.risk).hex }}
                  />
                  {station.id}
                  <span className="hidden text-slate-500 sm:inline">{station.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div>
              <p className="label-xs">Horizon</p>
              <div className="mt-2 flex items-center gap-1 rounded-xl border border-white/[0.07] bg-white/[0.02] p-1">
                {HORIZONS.map((hours) => (
                  <button
                    key={hours}
                    type="button"
                    onClick={() => setHorizon(hours)}
                    className={cx(
                      "rounded-md px-2.5 py-1 font-mono text-[10.5px] transition-colors",
                      horizon === hours
                        ? "bg-aqua-400/15 text-aqua-100"
                        : "text-slate-500 hover:text-slate-200"
                    )}
                  >
                    +{hours}h
                  </button>
                ))}
              </div>
            </div>

            <span className="hidden font-mono text-[10px] text-slate-600 md:block">
              GET /api/predictions/{selected?.id ?? "—"}
            </span>
          </div>
        </div>
      </Panel>

      {predictionRes.error && !prediction ? (
        <ErrorState
          message={predictionRes.error.message}
          onRetry={predictionRes.refresh}
          hint="uvicorn app.main:app --reload  ·  http://127.0.0.1:8000"
        />
      ) : null}

      {/* Inference summary ----------------------------------------- */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Panel glow className="relative overflow-hidden p-5">
          <PanelHead
            icon={Activity}
            eyebrow="Anomaly scoring"
            title="Multivariate outlier"
            subtitle="IsolationForest · 120 estimators"
          />

          {predictionRes.isLoading && !anomaly ? (
            <div className="mt-6 flex justify-center">
              <Skeleton className="h-28 w-52" />
            </div>
          ) : (
            <>
              <div className="mt-2 flex justify-center">
                <Gauge
                  value={anomaly?.anomaly_score ?? 0}
                  decimals={1}
                  color={anomaly?.is_anomalous ? "#fb7185" : "#35d5f2"}
                  label="Anomaly score"
                  size={196}
                />
              </div>
              <div className="mt-2 flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2">
                <span className="text-[11px] text-slate-400">Classification</span>
                <Chip tone={anomaly?.is_anomalous ? "rose" : "mint"}>
                  {anomaly?.is_anomalous ? "Anomalous" : "In envelope"}
                </Chip>
              </div>
              <div className="mt-2 flex items-center justify-between px-1">
                <span className="text-[11px] text-slate-500">Model confidence</span>
                <span className="metric text-[11px] text-slate-200">
                  {num((anomaly?.model_confidence ?? 0) * 100, 1)}%
                </span>
              </div>
              <div className="mt-1.5">
                <Meter value={(anomaly?.model_confidence ?? 0) * 100} color="#35d5f2" height={4} />
              </div>
            </>
          )}
        </Panel>

        <Panel className="p-5">
          <PanelHead
            icon={FlaskConical}
            eyebrow="Source attribution"
            title="Pollution signature"
            subtitle="RandomForest · 90 estimators"
          />

          <div className="mt-4 rounded-xl border border-aqua-400/20 bg-aqua-400/[0.06] p-3">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-aqua-300/80">
              Primary hypothesis
            </p>
            <p className="mt-1 text-[13px] font-semibold text-aqua-100">
              {signature?.primary_source || "Awaiting inference"}
            </p>
            <p className="mt-1 font-mono text-[10px] text-slate-400">
              confidence {num(signature?.confidence, 1)}%
            </p>
          </div>

          <div className="mt-4 space-y-2.5">
            {signatureRows.length ? (
              signatureRows.map((row) => (
                <div key={row.label}>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[11px] text-slate-300">{row.label}</span>
                    <span className="metric text-[10px] text-slate-500">
                      {num(row.value, 1)}%
                    </span>
                  </div>
                  <div className="mt-1">
                    <Meter
                      value={row.value}
                      color={row.label === signature?.primary_source ? "#35d5f2" : "#3f6480"}
                      height={4}
                    />
                  </div>
                </div>
              ))
            ) : (
              <Skeleton className="h-24 w-full" />
            )}
          </div>
        </Panel>

        <Panel className="p-5">
          <PanelHead
            icon={Cpu}
            eyebrow="Model registry"
            title="Inference stack"
            subtitle="Deterministic demo training set"
          />

          <div className="mt-4 space-y-2">
            {[
              ["Anomaly detector", prediction?.model_metadata?.anomaly_detector || "IsolationForest"],
              ["Source classifier", prediction?.model_metadata?.source_classifier || "RandomForest"],
              ["Forecast engine", prediction?.model_metadata?.forecast_engine || "Ridge + advection"],
              ["Training samples", prediction?.model_metadata?.training_samples ?? "—"],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2"
              >
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-slate-600">
                  {label}
                </p>
                <p className="mt-0.5 text-[11px] font-medium leading-snug text-slate-200">
                  {value}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-400/20 bg-amber-400/[0.06] p-2.5">
            <Info size={13} className="mt-0.5 shrink-0 text-amber-300" />
            <p className="text-[10px] leading-relaxed text-amber-100/80">
              Models are trained on synthetic regime samples — research prototype only.
            </p>
          </div>
        </Panel>
      </div>

      {/* Forecast --------------------------------------------------- */}
      <Panel className="p-5">
        <PanelHead
          icon={TrendingUp}
          eyebrow={`${horizon} h forecast`}
          title={`${selected?.name ?? "Station"} · projection`}
          subtitle="Point forecast with 90 % uncertainty envelope"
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

        <div className="mt-4 flex flex-wrap items-center gap-4">
          <div className="flex items-baseline gap-2">
            <span className="metric text-2xl font-semibold" style={{ color: activeMetric.color }}>
              {num(last?.[metric], 2)}
            </span>
            <span className="text-[10px] text-slate-500">{activeMetric.unit} at +{horizon}h</span>
          </div>
          {delta !== null ? (
            <span
              className={cx(
                "flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[10px]",
                delta >= 0 ? "bg-mint-400/10 text-mint-300" : "bg-rose-400/10 text-rose-300"
              )}
            >
              {delta >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
              {delta >= 0 ? "+" : ""}
              {num(delta, 2)}
            </span>
          ) : null}
          <span className="ml-auto flex items-center gap-3 font-mono text-[9.5px] text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-4 rounded-full" style={{ background: activeMetric.color }} />
              forecast
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-4 border-t border-dashed" style={{ borderColor: activeMetric.color }} />
              90% band
            </span>
          </span>
        </div>

        <ChartShell
          height={280}
          className="mt-3"
          empty={!predictionRes.isLoading && forecast.length === 0}
          emptyLabel="Waiting for inference results"
        >
          {predictionRes.isLoading && forecast.length === 0 ? (
            <Skeleton className="h-full w-full" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={forecast} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke={CHART.grid} strokeDasharray="3 5" vertical={false} />
                <XAxis dataKey="time" {...AXIS_PROPS} />
                <YAxis {...AXIS_PROPS} width={44} domain={["auto", "auto"]} />
                <Tooltip
                  content={<ChartTooltip units={{ [metric]: activeMetric.unit }} />}
                  cursor={{ stroke: "rgba(150,197,226,0.18)" }}
                />
                <Line
                  type="monotone"
                  dataKey={`${metric}_high`}
                  name="Upper 90%"
                  stroke={activeMetric.color}
                  strokeOpacity={0.35}
                  strokeDasharray="4 4"
                  strokeWidth={1.4}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey={metric}
                  name={activeMetric.label}
                  stroke={activeMetric.color}
                  strokeWidth={2.4}
                  dot={{ r: 2.4, strokeWidth: 0, fill: activeMetric.color }}
                  activeDot={{ r: 4, strokeWidth: 0 }}
                />
                <Line
                  type="monotone"
                  dataKey={`${metric}_low`}
                  name="Lower 90%"
                  stroke={activeMetric.color}
                  strokeOpacity={0.35}
                  strokeDasharray="4 4"
                  strokeWidth={1.4}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </ChartShell>
      </Panel>

      {/* XAI + timeline --------------------------------------------- */}
      <div className="grid gap-5 xl:grid-cols-[1fr_1.15fr]">
        <Panel className="p-5">
          <PanelHead
            icon={Layers}
            eyebrow="Explainability"
            title="Feature attribution"
            subtitle="Z-score weighted contribution to the anomaly decision"
          />

          <div className="mt-4 space-y-3.5">
            {(anomaly?.feature_attributions || []).slice(0, 8).map((item) => (
              <AttributionRow key={item.feature} item={item} />
            ))}
            {!anomaly?.feature_attributions?.length ? (
              <Skeleton className="h-40 w-full" />
            ) : null}
          </div>
        </Panel>

        <Panel className="p-5">
          <PanelHead
            icon={Clock}
            eyebrow="Forecast ledger"
            title="Timeline"
            subtitle="Projected WQI, anomaly and risk per step"
          />

          <div className="mt-3 overflow-x-auto">
            <table className="data-table min-w-[420px]">
              <thead>
                <tr>
                  <th>Step</th>
                  <th>WQI</th>
                  <th>Anomaly</th>
                  <th className="text-right">Risk</th>
                </tr>
              </thead>
              <tbody>
                {forecast.map((point) => (
                  <tr key={point.time}>
                    <td>
                      <span className="metric text-[11px] text-slate-200">{point.time}</span>
                      <span className="ml-2 font-mono text-[9px] text-slate-600">
                        +{point.hours_ahead}h
                      </span>
                    </td>
                    <td>
                      <span
                        className="metric text-[11px]"
                        style={{ color: wqiTheme(point.wqi).hex }}
                      >
                        {num(point.wqi, 1)}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <span className="metric text-[11px] text-slate-300">
                          {num(point.anomaly_score, 1)}
                        </span>
                        <div className="w-10">
                          <Meter value={point.anomaly_score} color="#35d5f2" height={3} />
                        </div>
                      </div>
                    </td>
                    <td className="text-right">
                      <RiskBadge risk={point.risk} dot={false} />
                    </td>
                  </tr>
                ))}
                {!forecast.length ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-xs text-slate-500">
                      No forecast steps returned.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            className="btn btn-ghost mt-4 w-full justify-between"
            onClick={predictionRes.refresh}
            disabled={predictionRes.isLoading}
          >
            <span className="flex items-center gap-2">
              {predictionRes.isLoading ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Cpu size={13} />
              )}
              Re-run inference
            </span>
            <ChevronRight size={14} />
          </button>
        </Panel>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-3 text-[11px] text-slate-500">
        <Info size={13} className="text-aqua-300/70" />
        <span>
          Forecasts blend a ridge-calibrated trend surface with an advection/diurnal model. Treat
          outputs as decision support, never as regulatory evidence.
        </span>
        <span className="ml-auto font-mono text-[9.5px] uppercase tracking-[0.12em] text-slate-600">
          {prediction?.station_id} · {prediction?.scenario}
        </span>
      </div>
    </div>
  );
}
