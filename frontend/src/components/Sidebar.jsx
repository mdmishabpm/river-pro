import {
  Bell,
  BrainCircuit,
  ChevronRight,
  GitBranch,
  LayoutDashboard,
  Waves,
  X,
} from "lucide-react";

import { NAV_GROUPS } from "../lib/scenarios";
import { cx } from "../lib/format";
import { StatusDot } from "./ui";

const NAV_ICONS = {
  overview: LayoutDashboard,
  monitoring: Waves,
  predictions: BrainCircuit,
  downstream: GitBranch,
  alerts: Bell,
};

function BrandMark() {
  return (
    <div className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-aqua-400/25 bg-gradient-to-br from-aqua-500/25 to-abyss-800">
      <span className="absolute inset-0 bg-aqua-400/10 blur-md" />
      <svg viewBox="0 0 24 24" className="relative h-5 w-5" aria-hidden="true">
        <defs>
          <linearGradient id="brand-wave" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6fe3ff" />
            <stop offset="100%" stopColor="#3ee0a8" />
          </linearGradient>
        </defs>
        <path
          d="M2 8.5c2.2-2.6 4.1-2.6 6.3 0s4.1 2.6 6.3 0 4.1-2.6 6.3 0"
          fill="none"
          stroke="url(#brand-wave)"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <path
          d="M2 14c2.2-2.6 4.1-2.6 6.3 0s4.1 2.6 6.3 0 4.1-2.6 6.3 0"
          fill="none"
          stroke="#35d5f2"
          strokeOpacity="0.55"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

const MODEL_STACK = [
  { label: "IsolationForest", detail: "120 trees · anomaly" },
  { label: "RandomForest", detail: "90 trees · signature" },
  { label: "Ridge + advection", detail: "forecast surface" },
];

export default function Sidebar({
  active,
  onNavigate,
  alertCount = 0,
  connection,
  open,
  onClose,
}) {
  return (
    <>
      <div
        onClick={onClose}
        aria-hidden="true"
        className={cx(
          "fixed inset-0 z-30 bg-abyss-950/70 backdrop-blur-sm transition-opacity duration-300 lg:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      />

      <aside
        className={cx(
          "fixed inset-y-0 left-0 z-40 flex w-[266px] flex-col border-r border-white/[0.07] bg-gradient-to-b from-abyss-850 via-abyss-900 to-abyss-950 transition-transform duration-300 ease-out lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
        aria-label="Primary navigation"
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(120%_90%_at_10%_0%,rgba(53,213,242,0.14),transparent_65%)]" />

        <div className="relative flex items-center gap-3 px-5 pb-5 pt-5">
          <BrandMark />
          <div className="min-w-0">
            <p className="text-[15px] font-semibold leading-tight tracking-tight text-white">
              RiverGuard<span className="text-aqua-300"> AI</span>
            </p>
            <p className="font-mono text-[9.5px] uppercase tracking-[0.22em] text-slate-500">
              Basin Intelligence
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="icon-btn ml-auto lg:hidden"
            aria-label="Close navigation"
          >
            <X size={16} />
          </button>
        </div>

        <div className="relative mx-4 mb-4 flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2">
          <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
            <StatusDot tone={connection.tone} />
            {connection.label}
          </span>
          <span className="font-mono text-[10px] text-slate-500">{connection.detail}</span>
        </div>

        <nav className="relative flex-1 space-y-6 overflow-y-auto px-3 pb-4 scrollbar-none">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-3 pb-2 font-mono text-[9.5px] uppercase tracking-[0.22em] text-slate-600">
                {group.label}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = NAV_ICONS[item.id] || LayoutDashboard;
                  const isActive = active === item.id;
                  const badge = item.id === "alerts" && alertCount > 0 ? alertCount : null;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onNavigate(item.id);
                        onClose();
                      }}
                      aria-current={isActive ? "page" : undefined}
                      className={cx(
                        "group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition-all duration-200",
                        isActive
                          ? "bg-aqua-400/[0.13] text-aqua-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                          : "text-slate-400 hover:bg-white/[0.045] hover:text-white"
                      )}
                    >
                      <span
                        className={cx(
                          "absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-r-full bg-aqua-400 transition-all duration-300",
                          isActive ? "opacity-100" : "opacity-0"
                        )}
                      />
                      <Icon
                        size={17}
                        strokeWidth={2}
                        className={cx(
                          "shrink-0 transition-colors",
                          isActive
                            ? "text-aqua-300"
                            : "text-slate-500 group-hover:text-aqua-300"
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                      {badge ? (
                        <span className="ml-auto rounded-full bg-rose-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-200">
                          {badge}
                        </span>
                      ) : isActive ? (
                        <ChevronRight size={14} className="ml-auto text-aqua-300/70" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="relative border-t border-white/[0.07] p-3">
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-slate-500">
              Inference stack
            </p>
            <div className="mt-2.5 space-y-2">
              {MODEL_STACK.map((model) => (
                <div key={model.label} className="flex items-center gap-2">
                  <span className="h-1 w-1 shrink-0 rounded-full bg-mint-400" />
                  <span className="truncate text-[11px] font-medium text-slate-300">
                    {model.label}
                  </span>
                  <span className="ml-auto hidden truncate font-mono text-[9.5px] text-slate-600 sm:block">
                    {model.detail}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <p className="mt-3 px-1 font-mono text-[9.5px] leading-relaxed tracking-wide text-slate-600">
            SIMULATED DATA · v2.0 · NOT FOR REGULATORY USE
          </p>
        </div>
      </aside>
    </>
  );
}
