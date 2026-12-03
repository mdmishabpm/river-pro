import { ChevronRight, Loader2, LogOut, Menu, Radio, RefreshCw } from "lucide-react";

import { SCENARIOS, scenarioById } from "../lib/scenarios";
import { clock, cx, relativeTime } from "../lib/format";
import { useNow } from "../lib/hooks";
import { StatusDot } from "./ui";

function ConnectionPill({ connection }) {
  const tones = {
    live: "border-mint-400/30 bg-mint-400/[0.08] text-mint-200",
    cached: "border-amber-400/30 bg-amber-400/[0.08] text-amber-200",
    offline: "border-rose-400/30 bg-rose-400/[0.08] text-rose-200",
  };

  return (
    <div
      className={cx(
        "hidden items-center gap-2 rounded-lg border px-2.5 py-1.5 sm:flex",
        tones[connection.tone] || tones.cached
      )}
      title={connection.detail}
    >
      <StatusDot tone={connection.tone} />
      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em]">
        {connection.label}
      </span>
      <span className="hidden font-mono text-[10px] opacity-60 md:inline">
        {connection.detail}
      </span>
    </div>
  );
}

export default function Topbar({
  view,
  scenario,
  onScenarioChange,
  scenarioPending,
  connection,
  onRefresh,
  refreshing,
  onOpenMenu,
  onSignOut,
  syncedAt,
}) {
  const now = useNow(1000);
  const active = scenarioById(scenario);

  return (
    <header className="sticky top-0 z-20 border-b border-white/[0.07] bg-abyss-950/85 backdrop-blur-xl">
      <div className="flex items-center gap-3 px-4 py-3 md:px-7">
        <button
          type="button"
          onClick={onOpenMenu}
          className="icon-btn lg:hidden"
          aria-label="Open navigation"
        >
          <Menu size={17} />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.2em] text-slate-500">
            <span className="hidden sm:inline">RiverGuard</span>
            <ChevronRight size={10} className="hidden sm:inline" />
            <span className="text-aqua-300/80">{view.group}</span>
          </div>
          <h1 className="truncate text-[13.5px] font-semibold tracking-tight text-white">
            {view.label}
          </h1>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <div className="hidden items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.025] px-2.5 py-1.5 lg:flex">
            <Radio size={12} className="text-aqua-300/80" />
            <span className="metric text-[11px] text-slate-300">{clock(new Date(now))}</span>
            <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-slate-600">
              UTC
            </span>
          </div>

          <ConnectionPill connection={connection} />

          <button
            type="button"
            onClick={onRefresh}
            className="icon-btn"
            aria-label="Refresh telemetry"
            title={
              syncedAt
                ? `Last sync ${relativeTime(new Date(syncedAt).toISOString())}`
                : "Refresh telemetry"
            }
          >
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="group hidden items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.025] py-1 pl-1 pr-2 transition-colors hover:border-white/20 hover:bg-white/[0.05] md:flex"
            title="Lock console"
          >
            <span className="grid h-6 w-6 place-items-center rounded-md bg-aqua-400/15 font-mono text-[10px] font-semibold text-aqua-200">
              OP
            </span>
            <span className="text-[11px] font-medium text-slate-300">Operator</span>
            <LogOut size={12} className="text-slate-500 transition-colors group-hover:text-rose-300" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto border-t border-white/[0.05] px-4 py-2 scrollbar-none md:px-7">
        <span className="mr-1 hidden shrink-0 font-mono text-[9.5px] uppercase tracking-[0.18em] text-slate-600 sm:inline">
          Scenario
        </span>

        <div className="flex shrink-0 items-center gap-1 rounded-xl border border-white/[0.07] bg-white/[0.02] p-1">
          {SCENARIOS.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === scenario;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onScenarioChange(item.id)}
                data-active={isActive}
                aria-pressed={isActive}
                title={item.description}
                className="seg-btn"
                style={isActive ? { color: item.tone } : undefined}
              >
                {scenarioPending && isActive ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Icon size={13} strokeWidth={2.2} />
                )}
                <span className="hidden xl:inline">{item.label}</span>
                <span className="xl:hidden">{item.short}</span>
              </button>
            );
          })}
        </div>

        <span className="ml-auto hidden shrink-0 items-center gap-2 font-mono text-[10px] text-slate-500 xl:flex">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: active.tone }}
          />
          {active.label.toUpperCase()} STATE ACTIVE
        </span>
      </div>
    </header>
  );
}
