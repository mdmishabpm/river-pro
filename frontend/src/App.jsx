
import { useEffect, useState } from "react";
import {
  Activity, Waves, Droplets, Wind, AlertTriangle,
  LayoutDashboard, Map, BrainCircuit, Bell, Search,
  ChevronDown, ArrowUpRight, ShieldCheck, Menu,
  RefreshCw, CheckCircle2, Clock
} from "lucide-react";

import {
  ResponsiveContainer, AreaChart, Area, XAxis,
  YAxis, Tooltip, CartesianGrid
} from "recharts";

import RiverNetwork from "./RiverNetwork";
import { getStations } from "./services/api";

const initialReadings = [
  { time: "08:00", ph: 7.1, oxygen: 8.2 },
  { time: "09:00", ph: 7.2, oxygen: 8.0 },
  { time: "10:00", ph: 7.0, oxygen: 7.8 },
  { time: "11:00", ph: 7.3, oxygen: 7.5 },
  { time: "12:00", ph: 7.2, oxygen: 7.7 },
  { time: "13:00", ph: 7.4, oxygen: 7.3 },
  { time: "14:00", ph: 7.2, oxygen: 7.6 },
];

const navItems = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Monitoring", icon: Waves },
  { label: "AI Predictions", icon: BrainCircuit },
  { label: "Downstream Impact", icon: Map },
  { label: "Alerts & Warnings", icon: Bell },
];

function StatCard({ title, value, unit, icon: Icon, change }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#10283A] p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-400">{title}</span>
        <div className="rounded-xl bg-cyan-400/10 p-2 text-cyan-300">
          <Icon size={19} />
        </div>
      </div>
      <div className="mt-5 flex items-end gap-2">
        <span className="text-3xl font-semibold text-white">{value}</span>
        <span className="mb-1 text-sm text-slate-400">{unit}</span>
      </div>
      <div className="mt-3 text-xs text-slate-400">{change}</div>
    </div>
  );
}

function RiskBadge({ risk }) {
  const styles = {
    LOW: "bg-emerald-400/10 text-emerald-300",
    MEDIUM: "bg-amber-400/10 text-amber-300",
    HIGH: "bg-red-400/10 text-red-300",
  };

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${styles[risk] || "bg-slate-400/10 text-slate-300"}`}>
      {risk || "UNKNOWN"}
    </span>
  );
}

function AlertCard({ alert }) {
  return (
    <div className="rounded-2xl border border-red-400/20 bg-[#10283A] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-red-400/10 p-3 text-red-300">
            <AlertTriangle size={22} />
          </div>
          <div>
            <h3 className="font-semibold text-white">{alert.title}</h3>
            <p className="mt-1 text-xs text-slate-400">
              {alert.station_id} · {alert.station_name}
            </p>
          </div>
        </div>
        <RiskBadge risk={alert.risk} />
      </div>

      <div className="mt-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Detection reasons
        </p>
        <ul className="mt-3 space-y-2">
          {(alert.reasons || []).map((reason, index) => (
            <li key={index} className="flex gap-2 text-sm text-slate-300">
              <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-300" />
              {reason}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-5 rounded-xl border border-cyan-300/10 bg-cyan-300/5 p-4">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
          <ShieldCheck size={15} />
          Recommended actions
        </p>
        <ul className="mt-3 space-y-2">
          {(alert.recommended_actions || []).map((action, index) => (
            <li key={index} className="text-sm leading-6 text-slate-300">
              • {action}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span className="flex items-center gap-1">
          <Clock size={13} />
          {alert.timestamp
            ? new Date(alert.timestamp).toLocaleString()
            : "Time unavailable"}
        </span>
        <span className="rounded-md bg-amber-300/10 px-2 py-1 text-amber-200">
          SIMULATED ALERT
        </span>
      </div>
    </div>
  );
}

export default function App() {
  const [active, setActive] = useState("Overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [scenario, setScenario] = useState("clean");

  const [stations, setStations] = useState([]);
  const [backendAlerts, setBackendAlerts] = useState([]);

  const [apiStatus, setApiStatus] = useState("Connecting...");
  const [apiError, setApiError] = useState("");
  const [alertError, setAlertError] = useState("");
  const [alertsLoading, setAlertsLoading] = useState(true);

  const [readings, setReadings] = useState(initialReadings);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  // Load station data
  useEffect(() => {
    getStations()
      .then((data) => {
        setStations(data.stations || []);
        setApiStatus("Connected");
        setApiError("");
      })
      .catch((error) => {
        console.error("Station API error:", error);
        setApiStatus("Connection failed");
        setApiError(error.message);
      });
  }, []);

  // Load pollution alerts from FastAPI
  const loadAlerts = async () => {
    setAlertsLoading(true);
    setAlertError("");

    try {
      const response = await fetch("http://127.0.0.1:8000/api/alerts");

      if (!response.ok) {
        throw new Error("Unable to load pollution alerts");
      }

      const data = await response.json();
      setBackendAlerts(data.alerts || []);
    } catch (error) {
      console.error("Alert API error:", error);
      setAlertError(error.message);
    } finally {
      setAlertsLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  // Update demonstration chart
  useEffect(() => {
    const timer = setInterval(() => {
      setReadings((old) => [
        ...old.slice(1),
        {
          time: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          ph: +(7 + Math.random() * 0.5).toFixed(1),
          oxygen: +(7 + Math.random() * 1.2).toFixed(1),
        },
      ]);

      setLastUpdated(new Date());
    }, 10000);

    return () => clearInterval(timer);
  }, []);

  const averagePh = stations.length
    ? (
        stations.reduce((sum, station) => sum + station.ph, 0) /
        stations.length
      ).toFixed(1)
    : "--";

  const averageOxygen = stations.length
    ? (
        stations.reduce(
          (sum, station) => sum + station.dissolved_oxygen,
          0
        ) / stations.length
      ).toFixed(1)
    : "--";

  const scenarioDefinitions = {
  industrial: {
    stationId: "RG-002",
    risk: "HIGH",
    title: "SIMULATED INDUSTRIAL DISCHARGE WARNING",
    reasons: [
      "A fictional industrial discharge scenario has been activated.",
      "Demonstration pollution indicators have increased.",
      "Downstream water quality requires investigation.",
    ],
    recommended_actions: [
      "Inspect the simulated industrial discharge location.",
      "Collect confirmatory water samples in a real deployment.",
      "Notify the relevant environmental response team.",
    ],
  },
  rainfall: {
    stationId: "RG-001",
    risk: "MEDIUM",
    title: "SIMULATED HEAVY RAINFALL AND RUNOFF WARNING",
    reasons: [
      "A fictional heavy rainfall scenario has been activated.",
      "Illustrative turbidity levels have increased.",
      "Surface runoff may affect downstream water quality.",
    ],
    recommended_actions: [
      "Monitor turbidity at downstream stations.",
      "Inspect runoff entry points.",
      "Continue monitoring after the simulated rainfall event.",
    ],
  },
  spike: {
    stationId: "RG-003",
    risk: "HIGH",
    title: "SIMULATED SUDDEN POLLUTION SPIKE",
    reasons: [
      "A fictional sudden pollution spike has been activated.",
      "Demonstration pollution indicators show an abrupt change.",
      "A possible downstream warning has been generated.",
    ],
    recommended_actions: [
      "Investigate the simulated pollution source.",
      "Check downstream demonstration stations.",
      "Arrange confirmatory testing in a real-world deployment.",
    ],
  },
};

const selectedScenario = scenarioDefinitions[scenario];

const scenarioStation = selectedScenario
  ? stations.find((station) => station.id === selectedScenario.stationId)
  : null;

const scenarioAlert =
  selectedScenario && scenarioStation
    ? {
        alert_id: `SCENARIO-${scenario}-${scenarioStation.id}`,
        station_id: scenarioStation.id,
        station_name: scenarioStation.name,
        risk: selectedScenario.risk,
        title: selectedScenario.title,
        reasons: selectedScenario.reasons,
        recommended_actions: selectedScenario.recommended_actions,
        timestamp: new Date().toISOString(),
        data_mode: "SIMULATED",
      }
    : null;

const alerts = scenarioAlert
  ? [
      scenarioAlert,
      ...backendAlerts.filter(
        (alert) => alert.station_id !== scenarioStation.id
      ),
    ]
  : backendAlerts;

const highAlerts = alerts.filter(
  (alert) => alert.risk === "HIGH"
).length;

const mediumAlerts = alerts.filter(
  (alert) => alert.risk === "MEDIUM"
).length;
  return (
    <div className="min-h-screen bg-[#071827] text-slate-100">

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-white/10 bg-[#091D2D] p-5 transition-transform lg:translate-x-0 ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300">
            <Waves size={25} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-wide">RIVERGUARD</h1>
            <p className="text-xs tracking-[3px] text-cyan-300">
              ARTIFICIAL INTELLIGENCE
            </p>
          </div>
        </div>

        <div className="mt-12 text-xs font-semibold uppercase tracking-widest text-slate-500">
          Main menu
        </div>

        <nav className="mt-4 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.label}
                onClick={() => {
                  setActive(item.label);
                  setMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm transition ${
                  active === item.label
                    ? "bg-cyan-400/10 text-cyan-300"
                    : "text-slate-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon size={19} />
                {item.label}
                {item.label === "Alerts & Warnings" && alerts.length > 0 && (
                  <span className="ml-auto rounded-full bg-red-400/15 px-2 py-1 text-xs text-red-300">
                    {alerts.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto rounded-2xl border border-cyan-300/20 bg-cyan-300/5 p-4">
          <div className="flex items-center gap-2 text-cyan-300">
            <ShieldCheck size={18} />
            <span className="text-sm font-semibold">System status</span>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Software demonstration mode
          </p>
          <div className="mt-3 flex items-center gap-2 text-xs text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Simulation active
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="min-h-screen lg:ml-64">

        {/* Header */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/10 bg-[#071827]/90 px-5 py-5 backdrop-blur-xl md:px-8">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <Menu size={23} />
            </button>
            <div>
              <p className="text-sm text-slate-400">
                Environmental intelligence platform
              </p>
              <h2 className="text-xl font-semibold">{active}</h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-400 sm:flex">
              <Search size={15} />
              Search stations...
            </div>

            <button
              onClick={() => {
                loadAlerts();
              }}
              className="relative rounded-xl border border-white/10 p-2.5 text-slate-300 hover:bg-white/5"
              title="Refresh alerts"
            >
              <Bell size={19} />
              {alerts.length > 0 && (
                <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-red-400 px-1 text-[10px] text-white">
                  {alerts.length}
                </span>
              )}
            </button>

            <div className="hidden items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-sm sm:flex">
              <div className="grid h-8 w-8 place-items-center rounded-full bg-cyan-400/20 text-cyan-300">
                RG
              </div>
              Admin
              <ChevronDown size={15} />
            </div>
          </div>
        </header>

        <div className="space-y-7 p-5 md:p-8">

          {/* Alerts page */}
          {active === "Alerts & Warnings" ? (
            <>
              <section>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-sm text-cyan-300">
                      <Activity size={16} />
                      AUTOMATED POLLUTION SCREENING
                    </div>
                    <h2 className="mt-2 text-3xl font-bold">
                      Early Warning Center
                    </h2>
                    <p className="mt-2 text-sm text-slate-400">
                      Alerts generated from the backend demonstration screening rules.
                    </p>
                  </div>

                  <button
                    onClick={loadAlerts}
                    disabled={alertsLoading}
                    className="flex items-center gap-2 rounded-xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-3 text-sm text-cyan-300 hover:bg-cyan-300/20 disabled:opacity-50"
                  >
                    <RefreshCw size={16} className={alertsLoading ? "animate-spin" : ""} />
                    Refresh alerts
                  </button>
                </div>
              </section>

              <div className="rounded-xl border border-amber-300/20 bg-amber-300/5 p-4 text-xs leading-6 text-amber-200">
                DEMONSTRATION MODE: All readings and alerts are simulated.
                These screening results are not confirmed pollution events or laboratory findings.
              </div>

              <section className="grid gap-4 sm:grid-cols-3">
                <StatCard
                  title="Total alerts"
                  value={alerts.length}
                  unit="alerts"
                  icon={Bell}
                  change="Retrieved from alert API"
                />
                <StatCard
                  title="High risk"
                  value={highAlerts}
                  unit="stations"
                  icon={AlertTriangle}
                  change="Requires investigation in the demo"
                />
                <StatCard
                  title="Medium risk"
                  value={mediumAlerts}
                  unit="stations"
                  icon={Activity}
                  change="Requires closer monitoring"
                />
              </section>

              {alertError && (
                <div className="rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">
                  {alertError}. Check that your backend is running.
                </div>
              )}

              {alertsLoading ? (
                <div className="rounded-2xl border border-white/10 bg-[#10283A] p-8 text-center text-slate-400">
                  Loading pollution alerts...
                </div>
              ) : alerts.length === 0 && !alertError ? (
                <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/5 p-8 text-center">
                  <CheckCircle2 className="mx-auto text-emerald-300" size={35} />
                  <h3 className="mt-3 font-semibold text-white">
                    No active demonstration alerts
                  </h3>
                  <p className="mt-2 text-sm text-slate-400">
                    No stations currently meet the configured alert rules.
                  </p>
                </div>
              ) : (
                <section className="space-y-4">
                  <h3 className="font-semibold text-white">
                    Detected station warnings
                  </h3>
                  {alerts.map((alert) => (
                    <AlertCard key={alert.alert_id} alert={alert} />
                  ))}
                </section>
              )}
            </>
          ) : (
            <>
              {/* Welcome section */}
              <section className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div>
                  <div className="flex items-center gap-2 text-sm text-cyan-300">
                    <Activity size={16} />
                    MONITOR. PREDICT. PROTECT.
                  </div>
                  <h2 className="mt-2 text-3xl font-bold">
                    River Intelligence Overview
                  </h2>
                  <p className="mt-2 text-sm text-slate-400">
                    Monitor simulated river conditions and environmental risk.
                  </p>
                </div>
                <div className="rounded-xl border border-amber-300/20 bg-amber-300/5 px-4 py-3 text-xs text-amber-200">
                  DEMO MODE · ALL READINGS ARE SIMULATED
                </div>
              </section>

              {/* Statistics */}
              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  title="Average pH"
                  value={averagePh}
                  unit="pH"
                  icon={Droplets}
                  change="Calculated from backend stations"
                />
                <StatCard
                  title="Dissolved Oxygen"
                  value={averageOxygen}
                  unit="mg/L"
                  icon={Wind}
                  change="Calculated from backend stations"
                />
                <StatCard
                  title="Active Alerts"
                  value={alerts.length}
                  unit="alerts"
                  icon={AlertTriangle}
                  change="Retrieved from alert API"
                />
                <StatCard
                  title="Active Stations"
                  value={stations.length.toString().padStart(2, "0")}
                  unit="stations"
                  icon={Waves}
                  change="Retrieved from FastAPI"
                />
              </section>

              {/* Charts and risk */}
              <section className="grid gap-6 xl:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-[#10283A] p-5 xl:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">Water Quality Trends</h3>
                      <p className="mt-1 text-xs text-slate-400">
                        Simulated pH and dissolved oxygen · demo data
                      </p>
                    </div>
                    <span className="rounded-lg bg-cyan-300/10 px-3 py-2 text-xs text-cyan-300">
                      Live simulation
                    </span>
                  </div>

                  <div className="mt-6 h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={readings}>
                        <defs>
                          <linearGradient id="phFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#35D5F2" stopOpacity={0.3} />
                            <stop offset="100%" stopColor="#35D5F2" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="oxygenFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#31D6A0" stopOpacity={0.3} />
                            <stop offset="100%" stopColor="#31D6A0" stopOpacity={0} />
                          </linearGradient>
                        </defs>

                        <CartesianGrid stroke="#ffffff12" strokeDasharray="4 4" />
                        <XAxis dataKey="time" stroke="#718096" tick={{ fontSize: 11 }} />
                        <YAxis stroke="#718096" tick={{ fontSize: 11 }} />
                        <Tooltip
                          contentStyle={{
                            background: "#091D2D",
                            border: "1px solid #ffffff20",
                            borderRadius: 12,
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="ph"
                          name="pH"
                          stroke="#35D5F2"
                          fill="url(#phFill)"
                          strokeWidth={2}
                        />
                        <Area
                          type="monotone"
                          dataKey="oxygen"
                          name="Oxygen"
                          stroke="#31D6A0"
                          fill="url(#oxygenFill)"
                          strokeWidth={2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="mt-3 text-xs text-slate-500">
                    Last simulation update: {lastUpdated.toLocaleTimeString()}
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#10283A] p-5">
                  <h3 className="font-semibold">Pollution Risk Assessment</h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Rule-based demonstration screening
                  </p>

                  <div className="mt-7 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-400">High risk</span>
                      <span className="text-xl font-bold text-red-300">
                        {stations.filter((s) => s.risk === "HIGH").length}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/5">
                      <div
                        className="h-full rounded-full bg-red-400"
                        style={{
                          width: `${stations.length ? stations.filter((s) => s.risk === "HIGH").length / stations.length * 100 : 0}%`
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-400">Medium risk</span>
                      <span className="text-xl font-bold text-amber-300">
                        {stations.filter((s) => s.risk === "MEDIUM").length}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/5">
                      <div
                        className="h-full rounded-full bg-amber-400"
                        style={{
                          width: `${stations.length ? stations.filter((s) => s.risk === "MEDIUM").length / stations.length * 100 : 0}%`
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-400">Low risk</span>
                      <span className="text-xl font-bold text-emerald-300">
                        {stations.filter((s) => s.risk === "LOW").length}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/5">
                      <div
                        className="h-full rounded-full bg-emerald-400"
                        style={{
                          width: `${stations.length ? stations.filter((s) => s.risk === "LOW").length / stations.length * 100 : 0}%`
                        }}
                      />
                    </div>
                  </div>

                  <p className="mt-6 text-xs leading-6 text-slate-400">
                    Risk categories are generated by illustrative screening
                    rules. They are not a laboratory diagnosis.
                  </p>

                  <button
                    onClick={() => setActive("Alerts & Warnings")}
                    className="mt-4 flex items-center gap-2 text-sm text-cyan-300 hover:underline"
                  >
                    View all alerts <ArrowUpRight size={15} />
                  </button>
                </div>
              </section>

              {/* Monitoring table */}
              <section className="rounded-2xl border border-white/10 bg-[#10283A] p-5">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">River Monitoring Network</h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Station readings retrieved directly from the backend
                    </p>
                    <p className={`mt-2 text-xs ${
                      apiStatus === "Connected"
                        ? "text-emerald-300"
                        : "text-amber-300"
                    }`}>
                      Backend API: {apiStatus}
                    </p>
                  </div>
                  <button
                    onClick={() => setActive("Monitoring")}
                    className="text-xs text-cyan-300 hover:underline"
                  >
                    View monitoring <ArrowUpRight size={14} className="inline" />
                  </button>
                </div>

                {apiError && (
                  <p className="mb-4 rounded-lg bg-red-400/10 p-3 text-sm text-red-300">
                    {apiError}. Check that your backend is running.
                  </p>
                )}

                {stations.length === 0 && (
                  <p className="py-6 text-center text-sm text-slate-400">
                    Loading river stations...
                  </p>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[650px] text-left text-sm">
                    <thead className="border-b border-white/10 text-xs text-slate-500">
                      <tr>
                        <th className="pb-4 font-medium">Station</th>
                        <th className="pb-4 font-medium">pH</th>
                        <th className="pb-4 font-medium">Dissolved oxygen</th>
                        <th className="pb-4 font-medium">Turbidity</th>
                        <th className="pb-4 font-medium">Risk</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stations.map((station) => (
                        <tr key={station.id} className="border-b border-white/5 last:border-0">
                          <td className="py-4">
                            <div className="font-medium text-white">{station.name}</div>
                            <div className="mt-1 text-xs text-slate-500">{station.id}</div>
                          </td>
                          <td className="py-4">{Number(station.ph).toFixed(1)}</td>
                          <td className="py-4">
                            {Number(station.dissolved_oxygen).toFixed(1)} mg/L
                          </td>
                          <td className="py-4">{station.turbidity} NTU</td>
                          <td className="py-4"><RiskBadge risk={station.risk} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Interactive river network */}
              <RiverNetwork
                stations={stations}
                scenario={scenario}
                onScenarioChange={setScenario}
              />

              {/* Alert preview */}
              <section className="rounded-2xl border border-red-400/20 bg-red-400/5 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-red-300">
                    <AlertTriangle size={21} />
                    <h3 className="font-semibold">Early Warning Preview</h3>
                  </div>
                  <button
                    onClick={() => setActive("Alerts & Warnings")}
                    className="text-xs text-cyan-300 hover:underline"
                  >
                    Open alert center <ArrowUpRight size={14} className="inline" />
                  </button>
                </div>

                {alerts.length > 0 ? (
                  <div className="mt-4 space-y-3">
                    {alerts.slice(0, 2).map((alert) => (
                      <div key={alert.alert_id} className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-medium text-white">{alert.station_name}</p>
                          <p className="mt-1 text-xs text-slate-400">{alert.title}</p>
                        </div>
                        <RiskBadge risk={alert.risk} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-slate-400">
                    {alertsLoading ? "Loading alerts..." : "No active demonstration alerts."}
                  </p>
                )}
              </section>
            </>
          )}

          <footer className="border-t border-white/10 pt-5 text-center text-xs text-slate-500">
            RIVERGUARD AI · Monitor. Predict. Protect. · Software demonstration · Simulated data only
          </footer>
        </div>
      </main>
    </div>
  );
}
