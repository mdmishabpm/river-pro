import { cx, num } from "../lib/format";

export function ChartTooltip({ active, payload, label, units = {}, labelSuffix = "" }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-xl border border-white/12 bg-abyss-950/95 px-3 py-2.5 shadow-2xl backdrop-blur-md">
      <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-slate-500">
        {label}
        {labelSuffix}
      </p>
      <div className="mt-1.5 space-y-1">
        {payload.map((item) => (
          <div key={item.dataKey} className="flex items-center gap-2">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: item.color || item.stroke }}
            />
            <span className="text-[11px] text-slate-400">{item.name}</span>
            <span className="metric ml-auto text-[11px] font-medium text-white">
              {num(item.value, 2)}
              {units[item.dataKey] ? (
                <span className="ml-1 text-[9.5px] text-slate-500">
                  {units[item.dataKey]}
                </span>
              ) : null}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ChartShell({ height = 260, children, className, empty, emptyLabel }) {
  return (
    <div className={cx("relative w-full", className)} style={{ height }}>
      {empty ? (
        <div className="grid h-full place-items-center rounded-xl border border-dashed border-white/10 text-xs text-slate-500">
          {emptyLabel || "No samples available"}
        </div>
      ) : (
        children
      )}
    </div>
  );
}
