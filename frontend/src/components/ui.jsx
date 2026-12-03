import { useId } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

import { cx, num, riskTheme, toNumber } from "../lib/format";
import { useCountUp } from "../lib/hooks";

/* ------------------------------------------------------------------ */
/* Surfaces                                                            */
/* ------------------------------------------------------------------ */

export function Panel({ children, className, interactive = false, glow = false, ...rest }) {
  return (
    <div
      className={cx(
        "panel",
        interactive && "panel-interactive",
        glow && "edge-light",
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function PanelHead({ icon: Icon, eyebrow, title, subtitle, right, className }) {
  return (
    <div className={cx("flex flex-wrap items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        {(eyebrow || Icon) && (
          <div className="flex items-center gap-2 text-aqua-300/90">
            {Icon ? <Icon size={15} strokeWidth={2.2} /> : null}
            {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
          </div>
        )}
        {title ? (
          <h2 className="mt-1.5 text-[0.95rem] font-semibold tracking-tight text-white">
            {title}
          </h2>
        ) : null}
        {subtitle ? (
          <p className="mt-1 text-xs leading-relaxed text-slate-400">{subtitle}</p>
        ) : null}
      </div>
      {right ? <div className="flex shrink-0 items-center gap-2">{right}</div> : null}
    </div>
  );
}

export function SectionHead({ eyebrow, title, description, icon: Icon, right }) {
  return (
    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
      <div>
        <div className="eyebrow">
          {Icon ? <Icon size={13} strokeWidth={2.4} /> : null}
          {eyebrow}
        </div>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-[1.7rem]">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-400">
            {description}
          </p>
        ) : null}
      </div>
      {right ? <div className="flex flex-wrap items-center gap-2">{right}</div> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Badges, chips                                                       */
/* ------------------------------------------------------------------ */

export function RiskBadge({ risk, dot = true, className }) {
  const theme = riskTheme(risk);
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-[3px] font-mono text-[10.5px] font-semibold uppercase tracking-[0.09em]",
        theme.text,
        theme.bg,
        theme.border,
        className
      )}
    >
      {dot ? (
        <span className={cx("h-1.5 w-1.5 rounded-full", theme.dot)} />
      ) : null}
      {theme.label}
    </span>
  );
}

export function Chip({ children, className, tone = "neutral" }) {
  const tones = {
    neutral: "text-slate-300",
    aqua: "text-aqua-300 border-aqua-400/30 bg-aqua-400/10",
    mint: "text-mint-300 border-mint-400/30 bg-mint-400/10",
    amber: "text-amber-300 border-amber-400/30 bg-amber-400/10",
    rose: "text-rose-300 border-rose-400/30 bg-rose-400/10",
  };
  return <span className={cx("chip", tones[tone], className)}>{children}</span>;
}

export function StatusDot({ tone = "live" }) {
  const tones = {
    live: "bg-mint-400 text-mint-400",
    warn: "bg-amber-400 text-amber-400",
    down: "bg-rose-400 text-rose-400",
    idle: "bg-slate-500 text-slate-500",
  };
  return (
    <span className="relative flex h-2 w-2">
      <span className={cx("live-dot absolute inline-flex h-full w-full rounded-full opacity-70", tones[tone])} />
      <span className={cx("relative inline-flex h-2 w-2 rounded-full", tones[tone])} />
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Metrics                                                             */
/* ------------------------------------------------------------------ */

export function StatCard({
  label,
  value,
  unit,
  decimals = 1,
  icon: Icon,
  hint,
  accent = "#35d5f2",
  trend,
  delay = 0,
  animate = true,
}) {
  const numeric = toNumber(value);
  const animated = useCountUp(numeric ?? 0, {
    enabled: animate && numeric !== null,
  });
  const display =
    numeric === null
      ? value ?? "—"
      : (animate ? animated : numeric).toFixed(decimals);

  return (
    <div
      className="panel panel-interactive group overflow-hidden p-4 sm:p-5"
      style={{ animation: `fade-up .6s cubic-bezier(.22,1,.36,1) ${delay}ms both` }}
    >
      <div
        className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full opacity-[0.16] blur-2xl transition-opacity duration-500 group-hover:opacity-30"
        style={{ background: accent }}
      />
      <div className="flex items-start justify-between gap-3">
        <p className="label-xs">{label}</p>
        {Icon ? (
          <span
            className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] border border-white/10 bg-white/[0.03] transition-colors duration-300 group-hover:border-white/20"
            style={{ color: accent }}
          >
            <Icon size={15} strokeWidth={2.2} />
          </span>
        ) : null}
      </div>

      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="metric text-[1.65rem] font-semibold leading-none text-white">
          {display}
        </span>
        {unit ? (
          <span className="text-[11px] font-medium text-slate-500">{unit}</span>
        ) : null}
      </div>

      {hint ? (
        <p className="mt-2.5 flex items-center gap-1.5 text-[11px] leading-snug text-slate-500">
          {trend === "up" ? <span className="text-rose-300">▲</span> : null}
          {trend === "down" ? <span className="text-mint-300">▼</span> : null}
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function Meter({
  value,
  max = 100,
  color = "#35d5f2",
  height = 6,
  trackClassName,
  delay = 0,
}) {
  const n = toNumber(value) ?? 0;
  const ratio = Math.min(Math.max(n / (max || 1), 0), 1);

  return (
    <div
      className={cx("w-full overflow-hidden rounded-full bg-white/[0.07]", trackClassName)}
      style={{ height }}
    >
      <div
        className="h-full rounded-full"
        style={{
          width: `${ratio * 100}%`,
          background: `linear-gradient(90deg, ${color}66, ${color})`,
          boxShadow: `0 0 12px -2px ${color}99`,
          transition: "width 900ms cubic-bezier(.22,1,.36,1)",
          transitionDelay: `${delay}ms`,
        }}
      />
    </div>
  );
}

export function Gauge({
  value,
  max = 100,
  size = 210,
  color = "#35d5f2",
  label,
  caption,
  decimals = 0,
  suffix = "",
}) {
  const numeric = toNumber(value) ?? 0;
  const animated = useCountUp(numeric, { duration: 1100 });
  const ratio = Math.min(Math.max(animated / (max || 1), 0), 1);

  const radius = 76;
  const arc = Math.PI * radius;

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size * 0.62 }}>
        <svg viewBox="0 0 200 118" className="h-full w-full overflow-visible">
          <defs>
            <linearGradient id="gauge-fade" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={color} stopOpacity="0.25" />
              <stop offset="100%" stopColor={color} stopOpacity="1" />
            </linearGradient>
          </defs>
          <path
            d="M 24 104 A 76 76 0 0 1 176 104"
            fill="none"
            stroke="rgba(150,197,226,0.14)"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d="M 24 104 A 76 76 0 0 1 176 104"
            fill="none"
            stroke="url(#gauge-fade)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={arc}
            strokeDashoffset={arc * (1 - ratio)}
            style={{ filter: `drop-shadow(0 0 8px ${color}66)` }}
          />
          {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
            const angle = Math.PI - tick * Math.PI;
            const x1 = 100 + Math.cos(angle) * 62;
            const y1 = 104 - Math.sin(angle) * 62;
            const x2 = 100 + Math.cos(angle) * 67;
            const y2 = 104 - Math.sin(angle) * 67;
            return (
              <line
                key={tick}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="rgba(150,197,226,0.28)"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            );
          })}
        </svg>

        <div className="absolute inset-x-0 bottom-1 flex flex-col items-center">
          <span className="metric text-[2.15rem] font-semibold leading-none text-white">
            {animated.toFixed(decimals)}
            <span className="ml-0.5 text-sm text-slate-400">{suffix}</span>
          </span>
          {label ? (
            <span className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400">
              {label}
            </span>
          ) : null}
        </div>
      </div>
      {caption ? (
        <p className="mt-1 text-center text-[11px] leading-snug text-slate-500">{caption}</p>
      ) : null}
    </div>
  );
}

export function Sparkline({ values = [], color = "#35d5f2", height = 34, className }) {
  const gradientId = useId();
  const points = values.map((value) => Number(value)).filter(Number.isFinite);

  if (points.length < 2) {
    return <div className={cx("h-full w-full rounded-md bg-white/[0.03]", className)} />;
  }

  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const width = 100;

  const coords = points.map((point, index) => {
    const x = (index / (points.length - 1)) * width;
    const y = 30 - ((point - min) / span) * 26 - 2;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });

  return (
    <svg
      viewBox="0 0 100 34"
      preserveAspectRatio="none"
      className={cx("w-full", className)}
      style={{ height }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.4" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon
        points={`0,34 ${coords.join(" ")} 100,34`}
        fill={`url(#${gradientId})`}
      />
      <polyline
        points={coords.join(" ")}
        fill="none"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function KeyValue({ label, value, mono = true, className, valueClassName }) {
  return (
    <div className={cx("flex items-baseline justify-between gap-3", className)}>
      <span className="text-[11px] text-slate-500">{label}</span>
      <span
        className={cx(
          "text-xs font-medium text-slate-200",
          mono && "metric",
          valueClassName
        )}
      >
        {value}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Loading / empty / error states                                      */
/* ------------------------------------------------------------------ */

export function Skeleton({ className }) {
  return <div className={cx("skeleton", className)} />;
}

export function PanelSkeleton({ rows = 3, className }) {
  return (
    <div className={cx("panel space-y-3 p-5", className)}>
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-7 w-40" />
      {Array.from({ length: rows }).map((_, index) => (
        <Skeleton key={index} className="h-3 w-full" />
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div
      className={cx(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/12 bg-white/[0.015] px-6 py-12 text-center",
        className
      )}
    >
      {Icon ? (
        <div className="relative grid h-14 w-14 place-items-center rounded-2xl border border-aqua-400/25 bg-aqua-400/10 text-aqua-300">
          <span className="absolute inset-0 rounded-2xl bg-aqua-400/10 blur-md" />
          <Icon size={24} className="relative" strokeWidth={1.8} />
        </div>
      ) : null}
      <h3 className="mt-4 text-sm font-semibold text-white">{title}</h3>
      {description ? (
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-400">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ message, onRetry, hint, className }) {
  return (
    <div
      className={cx(
        "rounded-2xl border border-rose-400/25 bg-rose-500/[0.07] p-5",
        className
      )}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-rose-400/15 text-rose-300">
          <AlertTriangle size={16} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-rose-100">
            Telemetry link unavailable
          </p>
          <p className="mt-1 text-xs leading-relaxed text-rose-200/80">
            {message || "The API did not respond."}
          </p>
          {hint ? (
            <p className="mt-2 font-mono text-[11px] leading-relaxed text-rose-200/60">
              {hint}
            </p>
          ) : null}
          {onRetry ? (
            <button type="button" onClick={onRetry} className="btn btn-ghost mt-3">
              <RefreshCw size={14} />
              Retry connection
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function Num({ value, digits = 1, unit }) {
  return (
    <span className="metric">
      {num(value, digits)}
      {unit ? <span className="ml-1 text-[10px] text-slate-500">{unit}</span> : null}
    </span>
  );
}
