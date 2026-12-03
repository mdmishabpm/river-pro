import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, Loader2, RefreshCw, X } from "lucide-react";

import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import LoginScreen from "./components/LoginScreen";
import Landing from "./components/Landing";
import PhotoBackdrop from "./components/PhotoBackdrop";
import Overview from "./views/Overview";
import Monitoring from "./views/Monitoring";
import Alerts from "./views/Alerts";
import { ErrorState, Skeleton } from "./components/ui";
import { api } from "./services/api";
import { useResource } from "./lib/hooks";
import { readSession, sessionTimeLeft, signOut } from "./lib/auth";
import { cx, relativeTime } from "./lib/format";
import { scenarioById } from "./lib/scenarios";

const Predictions = lazy(() => import("./views/Predictions"));
const Downstream = lazy(() => import("./views/Downstream"));

const VIEW_META = {
  overview: { label: "Basin overview", group: "Operations" },
  monitoring: { label: "Monitoring network", group: "Operations" },
  predictions: { label: "AI prediction studio", group: "Intelligence" },
  downstream: { label: "Downstream impact", group: "Intelligence" },
  alerts: { label: "Alert centre", group: "Response" },
};

function ViewSkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-8 w-64" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} className="h-28 w-full rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-3">
        <Skeleton className="h-72 w-full rounded-2xl xl:col-span-2" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    </div>
  );
}

function Toast({ toast, onDismiss }) {
  if (!toast) return null;

  const tones = {
    success: { text: "text-mint-200", border: "border-mint-400/30", bg: "bg-mint-500/10", Icon: CheckCircle2 },
    error: { text: "text-rose-200", border: "border-rose-400/30", bg: "bg-rose-500/10", Icon: AlertTriangle },
    info: { text: "text-aqua-200", border: "border-aqua-400/30", bg: "bg-aqua-500/10", Icon: Info },
  };
  const tone = tones[toast.tone] || tones.info;
  const Icon = tone.Icon;

  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 sm:left-auto sm:right-6 sm:translate-x-0">
      <div
        role="status"
        className={cx(
          "pointer-events-auto flex items-start gap-3 rounded-xl border px-3.5 py-3 shadow-2xl backdrop-blur-md animate-fade-up",
          tone.border,
          tone.bg
        )}
      >
        <Icon size={16} className={cx("mt-0.5 shrink-0", tone.text)} />
        <div className="min-w-0 flex-1">
          <p className={cx("text-[12px] font-semibold", tone.text)}>{toast.title}</p>
          {toast.message ? (
            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">{toast.message}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="rounded-md p-1 text-slate-500 transition-colors hover:bg-white/5 hover:text-slate-200"
        >
          <X size={13} />
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState(() => readSession());
  const [showLogin, setShowLogin] = useState(false);
  const [view, setView] = useState("overview");
  const [scenario, setScenario] = useState("baseline");
  const [scenarioPending, setScenarioPending] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pendingAlertId, setPendingAlertId] = useState(null);
  const [toast, setToast] = useState(null);

  const healthRes = useResource("health", () => api.health(), { pollMs: 30000 });

  const stationsRes = useResource(`stations:${scenario}`, () => api.stations(scenario), {
    pollMs: 60000,
    cache: true,
  });

  const alertsRes = useResource(`alerts:${scenario}`, () => api.alerts(scenario), {
    pollMs: 45000,
    cache: true,
  });

  const summaryRes = useResource(`summary:${scenario}`, () => api.summary(scenario), {
    pollMs: 60000,
    cache: true,
  });

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4600);
    return () => clearTimeout(timer);
  }, [toast]);

  const notify = useCallback((tone, title, message) => {
    setToast({ tone, title, message, id: Date.now() });
  }, []);

  const stations = stationsRes.data?.stations ?? [];
  const alerts = alertsRes.data?.alerts ?? [];
  const summary = summaryRes.data ?? null;

  const online = healthRes.status === "ready";
  const syncedAt = stationsRes.syncedAt;
  const hasStations = stations.length > 0;

  const connection = {
    tone: online ? "live" : hasStations ? "cached" : "offline",
    label: online ? "Live" : hasStations ? "Cached" : "Offline",
    detail: online
      ? `v${healthRes.data?.version || "2.0"}`
      : syncedAt
        ? relativeTime(new Date(syncedAt).toISOString())
        : "no link",
    syncedAt,
  };

  const refreshAll = useCallback(() => {
    healthRes.refresh();
    stationsRes.refresh();
    alertsRes.refresh();
    summaryRes.refresh();
  }, [healthRes, stationsRes, alertsRes, summaryRes]);

  const applyScenario = useCallback(
    async (next) => {
      if (next === scenario || scenarioPending) return;

      const previous = scenario;
      setScenario(next);
      setScenarioPending(true);

      try {
        await api.setScenario(next);
        notify(
          "success",
          "Scenario applied",
          `${scenarioById(next).label} telemetry is now active across the basin.`
        );
        refreshAll();
      } catch (error) {
        setScenario(previous);
        notify(
          "error",
          "Scenario change rejected",
          error?.message || "The telemetry service did not accept the scenario."
        );
      } finally {
        setScenarioPending(false);
      }
    },
    [scenario, scenarioPending, notify, refreshAll]
  );

  const advanceAlert = useCallback(
    async (alert, nextStatus) => {
      setPendingAlertId(alert.alert_id);
      try {
        await api.updateAlert(alert.alert_id, {
          status: nextStatus,
          operator_note: alert.operator_note || "",
          assigned_team:
            nextStatus === "DISPATCHED"
              ? "Rapid Hydro Response Unit B"
              : alert.assigned_team || "",
        });
        notify(
          "success",
          "Response workflow updated",
          `${alert.station_name} marked ${nextStatus.toLowerCase()}.`
        );
        alertsRes.refresh();
      } catch (error) {
        notify("error", "Workflow update failed", error?.message);
      } finally {
        setPendingAlertId(null);
      }
    },
    [alertsRes, notify]
  );

  const handleSignOut = useCallback(() => {
    signOut();
    setSession(null);
    setMenuOpen(false);
    setView("overview");
  }, []);

  if (!session && !showLogin) {
    return <Landing onEnter={() => setShowLogin(true)} />;
  }

  if (!session) {
    return (
      <LoginScreen
        onAuthenticated={setSession}
        backendOnline={healthRes.status === "ready" ? true : healthRes.status === "error" ? false : null}
      />
    );
  }

  const renderView = () => {
    switch (view) {
      case "monitoring":
        return (
          <Monitoring
            stations={stations}
            scenario={scenario}
            loading={stationsRes.isLoading}
          />
        );
      case "predictions":
        return <Predictions stations={stations} scenario={scenario} />;
      case "downstream":
        return <Downstream stations={stations} scenario={scenario} />;
      case "alerts":
        return (
          <Alerts
            alerts={alerts}
            loading={alertsRes.isLoading}
            error={alertsRes.error?.message}
            onRefresh={alertsRes.refresh}
            onAdvance={advanceAlert}
            pendingId={pendingAlertId}
            scenario={scenario}
          />
        );
      default:
        return (
          <Overview
            stations={stations}
            alerts={alerts}
            summary={summary}
            health={healthRes.data}
            scenario={scenario}
            connection={connection}
            onNavigate={setView}
            loading={stationsRes.isLoading}
          />
        );
    }
  };

  return (
    <div className="isolate min-h-screen bg-abyss-950 text-slate-100">
      <PhotoBackdrop />
      {/* Ambient backdrop */}
      <div className="pointer-events-none fixed inset-0 -z-[5] overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-aqua-500/[0.07] blur-[130px]" />
        <div className="absolute -right-40 top-1/3 h-[460px] w-[460px] rounded-full bg-mint-500/[0.05] blur-[130px]" />
        <div className="absolute inset-0 bg-grid opacity-[0.18]" />
      </div>

      <Sidebar
        active={view}
        onNavigate={setView}
        alertCount={alerts.length}
        connection={connection}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
      />

      <div className="lg:pl-[266px]">
        <Topbar
          view={VIEW_META[view] || VIEW_META.overview}
          scenario={scenario}
          onScenarioChange={applyScenario}
          scenarioPending={scenarioPending}
          connection={connection}
          onRefresh={refreshAll}
          refreshing={stationsRes.isLoading || healthRes.isLoading}
          onOpenMenu={() => setMenuOpen(true)}
          onSignOut={handleSignOut}
          syncedAt={syncedAt}
        />

        <main className="relative mx-auto max-w-[1680px] px-4 py-6 md:px-7 md:py-7">
          {!online && !hasStations ? (
            <div className="mb-5">
              <ErrorState
                message={
                  stationsRes.error?.message ||
                  "The telemetry service is not responding."
                }
                onRetry={refreshAll}
                hint="Running locally? Start the backend with: cd backend && uvicorn app.main:app --reload"
              />
            </div>
          ) : null}

          {!online && hasStations ? (
            <div className="mb-5 flex flex-wrap items-center gap-2 rounded-xl border border-amber-400/25 bg-amber-400/[0.07] px-4 py-2.5">
              <AlertTriangle size={14} className="text-amber-300" />
              <p className="text-[11px] text-amber-100/90">
                Telemetry link lost — showing cached readings
                {syncedAt ? ` from ${relativeTime(new Date(syncedAt).toISOString())}` : ""}.
              </p>
              <button
                type="button"
                onClick={refreshAll}
                className="ml-auto flex items-center gap-1.5 font-mono text-[10px] text-amber-200 transition-colors hover:text-amber-100"
              >
                <RefreshCw size={11} className={stationsRes.isLoading ? "animate-spin" : ""} />
                Reconnect
              </button>
            </div>
          ) : null}

          <div key={`${view}:${scenario}`} className="animate-fade-up">
            <Suspense fallback={<ViewSkeleton />}>{renderView()}</Suspense>
          </div>

          <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-slate-600">
              RiverGuard AI · v2.0 · simulated telemetry · decision support only
            </p>
            <p className="flex items-center gap-3 font-mono text-[9.5px] uppercase tracking-[0.16em] text-slate-600">
              <span className="flex items-center gap-1.5">
                {scenarioPending ? (
                  <Loader2 size={10} className="animate-spin" />
                ) : (
                  <span className="h-1 w-1 rounded-full bg-mint-400" />
                )}
                {scenarioById(scenario).label}
              </span>
              <span>session {sessionTimeLeft(session)}</span>
              <span>{session.email}</span>
            </p>
          </footer>
        </main>
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
