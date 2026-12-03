import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  Radio,
  RefreshCw,
  Send,
  ShieldCheck,
  Siren,
} from "lucide-react";

import {
  EmptyState,
  ErrorState,
  RiskBadge,
  SectionHead,
  Skeleton,
} from "../components/ui";
import { api } from "../services/api";
import {
  alertStatusTheme,
  cx,
  num,
  relativeTime,
  riskTheme,
  stamp,
} from "../lib/format";

const STATUS_FILTERS = ["ALL", "OPEN", "ACKNOWLEDGED", "DISPATCHED", "RESOLVED"];

const WORKFLOW = {
  OPEN: { next: "ACKNOWLEDGED", label: "Acknowledge", icon: CheckCircle2 },
  ACKNOWLEDGED: { next: "DISPATCHED", label: "Dispatch crew", icon: Send },
  DISPATCHED: { next: "RESOLVED", label: "Mark resolved", icon: ShieldCheck },
  RESOLVED: null,
};

function AlertCard({ alert, onAdvance, pending, index }) {
  const theme = riskTheme(alert.risk);
  const status = String(alert.status || "OPEN").toUpperCase();
  const action = WORKFLOW[status];

  return (
    <div
      className="panel edge-light overflow-hidden p-4 sm:p-5"
      style={{ animation: `fade-up .55s cubic-bezier(.22,1,.36,1) ${index * 55}ms both` }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl border"
            style={{
              color: theme.hex,
              borderColor: `${theme.hex}55`,
              background: `${theme.hex}18`,
            }}
          >
            <AlertTriangle size={17} />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-white">{alert.station_name}</p>
              <span className="font-mono text-[10px] text-slate-500">{alert.station_id}</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">{alert.title}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cx(
              "rounded-full border px-2.5 py-[3px] font-mono text-[10px] font-semibold uppercase tracking-[0.09em]",
              alertStatusTheme(status)
            )}
          >
            {status}
          </span>
          <RiskBadge risk={alert.risk} />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 border-y border-white/[0.06] py-2.5 text-[10.5px] text-slate-500">
        <span className="metric">
          WQI <span className="text-slate-200">{num(alert.wqi, 1)}</span>
        </span>
        <span className="metric">
          Anomaly <span className="text-slate-200">{num(alert.anomaly_score, 1)}</span>
        </span>
        <span className="flex items-center gap-1.5">
          <Radio size={11} className="text-aqua-300/70" />
          {alert.primary_source}
        </span>
        <span className="flex items-center gap-1.5">
          <Clock size={11} />
          {stamp(alert.timestamp)}
          <span className="text-slate-600">· {relativeTime(alert.timestamp)}</span>
        </span>
        {alert.assigned_team ? (
          <span className="font-mono text-[10px] text-aqua-200/80">{alert.assigned_team}</span>
        ) : null}
      </div>

      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div>
          <p className="label-xs">Detection reasons</p>
          <ul className="mt-2 space-y-1.5">
            {(alert.reasons || []).slice(0, 4).map((reason) => (
              <li key={reason} className="flex gap-2 text-[11.5px] leading-relaxed text-slate-300">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full" style={{ background: theme.hex }} />
                {reason}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-aqua-400/15 bg-aqua-400/[0.05] p-3">
          <p className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-aqua-300/90">
            <ShieldCheck size={12} />
            Response protocol
          </p>
          <ul className="mt-2 space-y-1.5">
            {(alert.recommended_actions || []).slice(0, 4).map((item) => (
              <li key={item} className="flex gap-2 text-[11.5px] leading-relaxed text-slate-300">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-aqua-400/70" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-slate-600">
          Alert {alert.alert_id} · {alert.data_mode || "SIMULATED"}
        </span>

        {action ? (
          <button
            type="button"
            className="btn btn-primary"
            disabled={pending}
            onClick={() => onAdvance(alert, action.next)}
          >
            {pending ? <Loader2 size={14} className="animate-spin" /> : <action.icon size={14} />}
            {action.label}
          </button>
        ) : (
          <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-mint-300">
            <CheckCircle2 size={13} /> Closed
          </span>
        )}
      </div>
    </div>
  );
}

export default function Alerts({
  alerts,
  loading,
  error,
  onRefresh,
  onAdvance,
  pendingId,
  scenario,
}) {
  const [filter, setFilter] = useState("ALL");

  const counts = useMemo(() => {
    const base = { ALL: alerts.length };
    STATUS_FILTERS.slice(1).forEach((status) => {
      base[status] = alerts.filter(
        (alert) => String(alert.status || "OPEN").toUpperCase() === status
      ).length;
    });
    return base;
  }, [alerts]);

  const visible = useMemo(() => {
    if (filter === "ALL") return alerts;
    return alerts.filter(
      (alert) => String(alert.status || "OPEN").toUpperCase() === filter
    );
  }, [alerts, filter]);

  return (
    <div className="space-y-6">
      <SectionHead
        eyebrow="Early warning"
        icon={Siren}
        title="Alert & response center"
        description="Screening alerts raised by the hybrid detection engine. Advance the operator workflow to keep an auditable response trail."
        right={
          <>
            <a
              href={api.reportUrl("csv", scenario)}
              target="_blank"
              rel="noreferrer"
              className="btn btn-ghost"
            >
              <Download size={14} />
              Export CSV
            </a>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="btn btn-primary"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {STATUS_FILTERS.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setFilter(status)}
            className={cx(
              "flex items-center gap-2 rounded-xl border px-3 py-1.5 text-[11px] font-medium transition-colors",
              filter === status
                ? "border-aqua-400/40 bg-aqua-400/12 text-aqua-100"
                : "border-white/[0.07] text-slate-400 hover:border-white/20 hover:text-white"
            )}
          >
            {status === "ALL" ? "All alerts" : status.charAt(0) + status.slice(1).toLowerCase()}
            <span className="metric rounded-md bg-white/[0.07] px-1.5 py-0.5 text-[10px] text-slate-300">
              {counts[status] ?? 0}
            </span>
          </button>
        ))}
      </div>

      {error ? (
        <ErrorState
          message={error}
          onRetry={onRefresh}
          hint="uvicorn app.main:app --reload  ·  http://127.0.0.1:8000"
        />
      ) : null}

      {loading && alerts.length === 0 ? (
        <div className="space-y-3">
          {[0, 1, 2].map((row) => (
            <Skeleton key={row} className="h-48 w-full rounded-2xl" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title={filter === "ALL" ? "No active alerts" : `No ${filter.toLowerCase()} alerts`}
          description={
            filter === "ALL"
              ? "Every station is currently inside its configured screening thresholds for this scenario."
              : "Switch the filter to review other workflow states."
          }
          action={
            filter !== "ALL" ? (
              <button type="button" className="btn btn-ghost" onClick={() => setFilter("ALL")}>
                Show all alerts
              </button>
            ) : null
          }
        />
      ) : (
        <div className="space-y-3">
          {visible.map((alert, index) => (
            <AlertCard
              key={alert.alert_id}
              alert={alert}
              index={index}
              pending={pendingId === alert.alert_id}
              onAdvance={onAdvance}
            />
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-4 py-3">
        <AlertTriangle size={14} className="text-amber-300" />
        <p className="text-[11px] leading-relaxed text-amber-100/90">
          Demonstration build — alerts are produced from simulated telemetry and screening rules.
          They are not confirmed pollution events or laboratory findings.
        </p>
      </div>
    </div>
  );
}
