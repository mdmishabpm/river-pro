import { useMemo, useState } from "react";
import {
  ArrowRight,
  Crosshair,
  Droplets,
  Factory,
  Gauge as GaugeIcon,
  GitBranch,
  Loader2,
  ShieldCheck,
  Sparkles,
  Users,
  Waves,
  Wind,
} from "lucide-react";

import {
  Chip,
  ErrorState,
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
import { cx, int, num, riskTheme } from "../lib/format";

const ACTIONS = [
  {
    id: "industrial_halt",
    label: "Halt industrial outfall",
    detail: "Cuts plume intensity by 45%",
    icon: Factory,
  },
  {
    id: "lime_neutralization",
    label: "Lime neutralisation",
    detail: "Buffers acidic plume, −22% intensity",
    icon: Sparkles,
  },
  {
    id: "emergency_aeration",
    label: "Emergency aeration",
    detail: "+1.45 mg/L dissolved oxygen",
    icon: Wind,
  },
  {
    id: "intake_shutoff",
    label: "Close municipal intake",
    detail: "Isolates City Bridge drinking water",
    icon: ShieldCheck,
  },
];

function PlumeTrack({ impact, stations }) {
  const maxKm = Math.max(
    ...(stations || []).map((station) => Number(station.river_km) || 0),
    Number(impact?.source_km) || 0,
    1
  );
  const pct = (km) => `${(Math.min(Number(km) || 0, maxKm) / maxKm) * 100}%`;

  return (
    <div className="relative mt-4 overflow-hidden rounded-2xl border border-white/[0.07] bg-abyss-950 px-4 pb-10 pt-8">
      <div className="absolute inset-0 bg-grid-dense opacity-30" />

      <div className="relative h-24">
        <div className="absolute inset-x-0 top-1/2 h-[42px] -translate-y-1/2 rounded-full border border-aqua-400/15 bg-gradient-to-r from-abyss-700 via-[#12506a] to-abyss-700" />
        <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-gradient-to-r from-transparent via-aqua-300/50 to-transparent" />

        {/* plume front positions */}
        {(impact?.plume_timeline || []).map((point, index) => (
          <div
            key={point.hour}
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-[left] duration-1000 ease-out"
            style={{ left: pct(point.plume_km), transitionDelay: `${index * 60}ms` }}
          >
            <div
              className="h-11 w-11 rounded-full blur-md"
              style={{
                background: `radial-gradient(circle, rgba(251,113,133,${0.08 + point.peak_intensity_pct / 260}), transparent 70%)`,
              }}
            />
          </div>
        ))}

        {/* station nodes */}
        {(impact?.reaches || []).map((reach) => {
          const theme = riskTheme(reach.arrival_risk);
          return (
            <div
              key={reach.station_id}
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
              style={{ left: pct(reach.river_km) }}
            >
              <span
                className="grid h-7 w-7 place-items-center rounded-full border-2 bg-abyss-950 font-mono text-[8.5px] font-bold"
                style={{ borderColor: theme.hex, color: theme.hex }}
              >
                {reach.station_id.replace("RG-", "")}
              </span>
            </div>
          );
        })}

        {impact ? (
          <div className="absolute inset-y-0" style={{ left: pct(impact.source_km) }}>
            <div className="absolute bottom-2 left-0 top-[19px] w-px bg-gradient-to-b from-rose-400/70 via-rose-400/30 to-transparent" />
            <span className="absolute left-0 top-0 -translate-x-1/2 whitespace-nowrap rounded-md border border-rose-400/40 bg-rose-500/15 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-rose-200">
              Source
            </span>
            <span className="absolute left-0 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-400 shadow-[0_0_0_4px_rgba(251,113,133,0.16)]" />
          </div>
        ) : null}

        {/* timeline ticks */}
        {(impact?.plume_timeline || []).map((point) => (
          <div
            key={`tick-${point.hour}`}
            className="absolute bottom-0 -translate-x-1/2 font-mono text-[9px] text-slate-600"
            style={{ left: pct(point.plume_km) }}
          >
            {point.hour}
          </div>
        ))}
      </div>

      <div className="relative mt-3 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.16em] text-slate-600">
        <span>0 km</span>
        <span>Plume front propagation · 1-D advection</span>
        <span>{num(maxKm, 0)} km</span>
      </div>
    </div>
  );
}

export default function Downstream({ stations, scenario }) {
  const defaultSource = useMemo(() => {
    if (!stations.length) return null;
    return [...stations].sort((a, b) => (b.severity_score ?? 0) - (a.severity_score ?? 0))[0].id;
  }, [stations]);

  const [sourceId, setSourceId] = useState(null);
  const [actions, setActions] = useState([]);

  const source = sourceId || defaultSource;

  const impactRes = useResource(
    `impact:${source ?? "none"}:${scenario}`,
    () =>
      source
        ? api.downstream(scenario, source)
        : Promise.resolve(null),
    { cache: true }
  );

  const remediationRes = useResource(
    `remediate:${source ?? "none"}:${scenario}:${actions.join("|")}`,
    () =>
      source && actions.length
        ? api.remediate({ source_station_id: source, scenario, actions })
        : Promise.resolve(null),
    {}
  );

  const impact = impactRes.data;
  const remediation = remediationRes.data;

  const toggleAction = (id) => {
    setActions((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  };

  const reaches = impact?.reaches || [];
  const highReaches = reaches.filter((reach) => reach.arrival_risk === "HIGH").length;
  const maxKm = stations.length
    ? Math.max(...stations.map((station) => Number(station.river_km) || 0))
    : 0;

  const baselineRisk = remediation?.baseline?.total_population_at_risk;
  const mitigatedRisk = remediation?.mitigated?.total_population_at_risk;

  return (
    <div className="space-y-6">
      <SectionHead
        eyebrow="Contaminant transport"
        icon={GitBranch}
        title="Downstream impact modelling"
        description="Trace a contamination plume from its origin along the corridor with advection–dispersion decay, Streeter–Phelps oxygen sag and ETA per reach."
        right={
          <>
            <Chip tone="neutral">{num(maxKm, 0)} km corridor</Chip>
            <Chip tone={highReaches ? "rose" : "mint"}>{highReaches} high reaches</Chip>
          </>
        }
      />

      {/* Controls --------------------------------------------------- */}
      <Panel className="p-5">
        <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="label-xs">Origin station</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {stations.map((station) => (
                <button
                  key={station.id}
                  type="button"
                  onClick={() => setSourceId(station.id)}
                  className={cx(
                    "flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] transition-colors",
                    source === station.id
                      ? "border-rose-400/40 bg-rose-400/10 text-rose-100"
                      : "border-white/[0.07] text-slate-400 hover:border-white/20 hover:text-white"
                  )}
                >
                  <Crosshair size={11} />
                  {station.id}
                  <span className="hidden text-slate-500 sm:inline">{station.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="label-xs">Remediation simulator</p>
            <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {ACTIONS.map((action) => {
                const active = actions.includes(action.id);
                return (
                  <button
                    key={action.id}
                    type="button"
                    onClick={() => toggleAction(action.id)}
                    aria-pressed={active}
                    className={cx(
                      "flex items-start gap-2 rounded-lg border p-2 text-left transition-all",
                      active
                        ? "border-mint-400/40 bg-mint-400/10"
                        : "border-white/[0.07] bg-white/[0.015] hover:border-white/20"
                    )}
                  >
                    <action.icon
                      size={13}
                      className={cx("mt-0.5 shrink-0", active ? "text-mint-300" : "text-slate-500")}
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-[11px] font-medium text-slate-200">
                        {action.label}
                      </span>
                      <span className="mt-0.5 block truncate text-[9.5px] text-slate-500">
                        {action.detail}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Panel>

      {impactRes.error && !impact ? (
        <ErrorState
          message={impactRes.error.message}
          onRetry={impactRes.refresh}
          hint="uvicorn app.main:app --reload  ·  http://127.0.0.1:8000"
        />
      ) : null}

      {/* Impact summary --------------------------------------------- */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Population at risk",
            value: int(impact?.total_population_at_risk ?? 0),
            hint: "unprotected exposure",
            color: "#fb7185",
            icon: Users,
          },
          {
            label: "Reaches affected",
            value: `${reaches.length}`,
            hint: `${highReaches} high-risk arrivals`,
            color: "#fbbf24",
            icon: Waves,
          },
          {
            label: "Peak plume",
            value: `${num(reaches[0]?.plume_concentration_pct, 1)}%`,
            hint: "at origin station",
            color: "#35d5f2",
            icon: Droplets,
          },
          {
            label: "Intake protected",
            value: reaches.some((reach) => reach.intake_protected) ? "YES" : "NO",
            hint: "municipal intake #2",
            color: "#3ee0a8",
            icon: ShieldCheck,
          },
        ].map((card, index) => {
          const Icon = card.icon;
          return (
            <Panel
              key={card.label}
              className="p-4"
              style={{ animation: `fade-up .55s cubic-bezier(.22,1,.36,1) ${index * 60}ms both` }}
            >
              <div className="flex items-center justify-between">
                <p className="label-xs">{card.label}</p>
                <Icon size={14} style={{ color: card.color }} />
              </div>
              <p
                className="metric mt-2.5 text-2xl font-semibold"
                style={{ color: card.color }}
              >
                {impactRes.isLoading && !impact ? "—" : card.value}
              </p>
              <p className="mt-1 text-[10px] text-slate-500">{card.hint}</p>
            </Panel>
          );
        })}
      </div>

      {/* Plume ------------------------------------------------------ */}
      <Panel className="p-5">
        <PanelHead
          icon={GitBranch}
          eyebrow="Propagation"
          title={`${impact?.source_station_name ?? "Origin"} plume front`}
          subtitle="Position of the advected plume over the next 14 hours"
          right={<Chip tone="neutral">{impact?.remediation_applied?.length || 0} measures</Chip>}
        />

        {impactRes.isLoading && !impact ? (
          <Skeleton className="mt-4 h-40 w-full rounded-2xl" />
        ) : (
          <PlumeTrack impact={impact} stations={stations} />
        )}
      </Panel>

      {/* Reaches + remediation -------------------------------------- */}
      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Panel className="p-5">
          <PanelHead
            icon={Waves}
            eyebrow="Arrival forecast"
            title="Reach-by-reach impact"
            subtitle="Projected conditions when the plume arrives"
          />

          <div className="mt-4 space-y-2.5">
            {reaches.map((reach) => {
              const theme = riskTheme(reach.arrival_risk);
              return (
                <div
                  key={reach.station_id}
                  className="group rounded-xl border border-white/[0.07] bg-white/[0.015] p-3 transition-colors hover:border-white/15 hover:bg-white/[0.03]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-7 w-[3px] shrink-0 rounded-full"
                        style={{ background: theme.hex }}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-medium text-slate-100">
                          {reach.station_name}
                        </p>
                        <p className="font-mono text-[9.5px] text-slate-600">
                          {reach.station_id} · km {num(reach.river_km, 1)} · +
                          {num(reach.distance_from_source_km, 1)} km
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9.5px] text-slate-300">
                        {reach.eta_label}
                      </span>
                      <RiskBadge risk={reach.arrival_risk} dot={false} />
                    </div>
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-4">
                    <KeyValue label="Plume" value={`${num(reach.plume_concentration_pct, 1)}%`} />
                    <KeyValue label="DO" value={`${num(reach.projected_do, 2)} mg/L`} />
                    <KeyValue label="pH" value={num(reach.projected_ph, 2)} />
                    <KeyValue label="Turbidity" value={`${num(reach.projected_turbidity, 0)} NTU`} />
                  </div>

                  <div className="mt-2 flex items-start gap-2">
                    <ArrowRight size={11} className="mt-1 shrink-0 text-aqua-300/70" />
                    <p className="text-[10.5px] leading-relaxed text-slate-500">{reach.advisory}</p>
                  </div>
                </div>
              );
            })}

            {!reaches.length && !impactRes.isLoading ? (
              <p className="py-8 text-center text-xs text-slate-500">
                Select an origin station to compute downstream impact.
              </p>
            ) : null}
          </div>
        </Panel>

        <Panel className="p-5">
          <PanelHead
            icon={GaugeIcon}
            eyebrow="Mitigation"
            title="Remediation delta"
            subtitle="Compare baseline exposure against the selected measures"
            right={
              remediationRes.isLoading ? (
                <Loader2 size={14} className="animate-spin text-aqua-300" />
              ) : null
            }
          />

          {actions.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-white/12 p-5 text-center">
              <ShieldCheck size={22} className="mx-auto text-slate-600" />
              <p className="mt-2 text-[11.5px] text-slate-400">
                Toggle one or more response measures to simulate mitigation.
              </p>
            </div>
          ) : remediationRes.error ? (
            <p className="mt-4 text-[11.5px] text-rose-300">
              {remediationRes.error.message}
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              <div className="rounded-xl border border-mint-400/20 bg-mint-400/[0.06] p-3">
                <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-mint-300/80">
                  Population protected
                </p>
                <p className="metric mt-1 text-2xl font-semibold text-mint-200">
                  {int(remediation?.population_protected ?? 0)}
                </p>
                <p className="mt-1 text-[10px] text-slate-400">
                  delta versus unprotected baseline
                </p>
              </div>

              <div>
                <div className="flex items-baseline justify-between text-[11px]">
                  <span className="text-slate-400">Baseline exposure</span>
                  <span className="metric text-rose-300">{int(baselineRisk ?? 0)}</span>
                </div>
                <div className="mt-1.5">
                  <Meter
                    value={baselineRisk ?? 0}
                    max={Math.max(baselineRisk ?? 1, 1)}
                    color="#fb7185"
                    height={6}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between text-[11px]">
                  <span className="text-slate-400">Mitigated exposure</span>
                  <span className="metric text-mint-300">{int(mitigatedRisk ?? 0)}</span>
                </div>
                <div className="mt-1.5">
                  <Meter
                    value={mitigatedRisk ?? 0}
                    max={Math.max(baselineRisk ?? 1, 1)}
                    color="#3ee0a8"
                    height={6}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2">
                <span className="text-[11px] text-slate-400">Reduction</span>
                <span className="metric text-[11px] text-aqua-200">
                  {baselineRisk
                    ? `${num(((baselineRisk - (mitigatedRisk ?? 0)) / baselineRisk) * 100, 1)}%`
                    : "—"}
                </span>
              </div>

              <div className="flex flex-wrap gap-1">
                {(remediation?.actions_applied || []).map((action) => (
                  <Chip key={action} tone="mint">
                    {action.replaceAll("_", " ")}
                  </Chip>
                ))}
              </div>
            </div>
          )}

          <div className="mt-5 border-t border-white/[0.07] pt-3">
            <p className="label-xs">Reaches cleared</p>
            <div className="mt-2 flex flex-wrap gap-1">
              {reaches
                .filter((reach) => reach.arrival_risk === "LOW")
                .map((reach) => (
                  <span
                    key={reach.station_id}
                    className="rounded-md border border-mint-400/25 bg-mint-400/10 px-1.5 py-0.5 font-mono text-[9.5px] text-mint-200"
                  >
                    {reach.station_id}
                  </span>
                ))}
              {!reaches.some((reach) => reach.arrival_risk === "LOW") ? (
                <span className="text-[10.5px] text-slate-600">No reach currently clear.</span>
              ) : null}
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}
