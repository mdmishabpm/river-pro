
import { useMemo, useState } from "react";
import {
  Waves, MapPin, Factory, CloudRain, AlertTriangle,
  CheckCircle2, Zap, RotateCcw
} from "lucide-react";

const scenarios = [
  { id: "clean", label: "Clean River", icon: CheckCircle2 },
  { id: "industrial", label: "Industrial Discharge", icon: Factory },
  { id: "rainfall", label: "Heavy Rainfall", icon: CloudRain },
  { id: "spike", label: "Sudden Pollution Spike", icon: Zap },
];

const positions = [
  { left: "12%", top: "20%" },
  { left: "39%", top: "49%" },
  { left: "65%", top: "27%" },
  { left: "87%", top: "65%" },
];

function getScenarioReading(station, scenario) {
  const base = {
    ph: Number(station.ph),
    oxygen: Number(station.dissolved_oxygen),
    turbidity: Number(station.turbidity),
    risk: station.risk,
  };

  if (scenario === "clean") {
    return {
      ph: 7.2,
      oxygen: 8.0,
      turbidity: 10,
      risk: "LOW",
    };
  }

  if (scenario === "industrial") {
    if (station.id === "RG-002") {
      return { ph: 5.8, oxygen: 3.1, turbidity: 72, risk: "HIGH" };
    }
    if (station.id === "RG-003") {
      return { ph: 6.5, oxygen: 5.0, turbidity: 39, risk: "HIGH" };
    }
    if (station.id === "RG-004") {
      return { ph: 6.9, oxygen: 6.2, turbidity: 26, risk: "MEDIUM" };
    }
    return base;
  }

  if (scenario === "rainfall") {
    if (station.id === "RG-001") {
      return { ph: 7.0, oxygen: 7.4, turbidity: 28, risk: "MEDIUM" };
    }
    if (station.id === "RG-002") {
      return { ph: 6.8, oxygen: 6.2, turbidity: 58, risk: "HIGH" };
    }
    if (station.id === "RG-003") {
      return { ph: 6.9, oxygen: 6.0, turbidity: 51, risk: "HIGH" };
    }
    return { ph: 7.1, oxygen: 6.8, turbidity: 35, risk: "MEDIUM" };
  }

  if (scenario === "spike") {
    if (station.id === "RG-003") {
      return { ph: 5.5, oxygen: 2.8, turbidity: 85, risk: "HIGH" };
    }
    if (station.id === "RG-004") {
      return { ph: 6.2, oxygen: 4.7, turbidity: 49, risk: "HIGH" };
    }
    return base;
  }

  return base;
}

function RiskLabel({ risk }) {
  const color =
    risk === "HIGH"
      ? "#fb7185"
      : risk === "MEDIUM"
      ? "#fbbf24"
      : "#34d399";

  return (
    <span
      style={{
        color,
        background: `${color}18`,
        border: `1px solid ${color}45`,
        padding: "4px 9px",
        borderRadius: 20,
        fontSize: 11,
        fontWeight: 800,
      }}
    >
      {risk}
    </span>
  );
}

export default function RiverNetwork({
  stations = [],
  scenario,
  onScenarioChange,
}) {
  const [selectedId, setSelectedId] = useState(null);

  const displayedStations = useMemo(
    () =>
      stations.map((station) => ({
        ...station,
        ...getScenarioReading(station, scenario),
      })),
    [stations, scenario]
  );

  const selected =
    displayedStations.find((station) => station.id === selectedId) ||
    displayedStations[0];

  const highRiskCount = displayedStations.filter(
    (station) => station.risk === "HIGH"
  ).length;

  const scenarioDescription = {
    clean: "Clean-water demonstration conditions are active. All stations display illustrative low-risk readings.",
    industrial:
      "A fictional industrial discharge is simulated near RG-002. Downstream stations show illustrative changes.",
    rainfall:
      "A fictional heavy-rainfall event is simulated, increasing turbidity across the demonstration network.",
    spike:
      "A fictional sudden pollution spike is simulated near RG-003, with a possible downstream warning.",
  };

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-white/10 bg-[#10283A] p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-cyan-300">
              <Waves size={19} />
              <span className="text-xs font-bold tracking-widest">
                RIVER NETWORK
              </span>
            </div>
            <h2 className="mt-2 text-xl font-bold text-white">
              Interactive Monitoring Network
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Select a station to inspect its demonstration readings.
            </p>
          </div>

          <span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-2 text-xs font-bold text-amber-200">
            SCHEMATIC · SIMULATED
          </span>
        </div>

        <div
          className="relative mt-6 h-[360px] overflow-hidden rounded-2xl border border-cyan-300/10"
          style={{
            background:
              "radial-gradient(ellipse at 50% 50%, #123b50 0%, #0a2638 65%, #081e2e 100%)",
          }}
        >
          <div className="absolute left-4 top-4 text-xs text-slate-500">
            UPSTREAM
          </div>
          <div className="absolute bottom-4 right-4 text-xs text-slate-500">
            DOWNSTREAM
          </div>

          <svg
            viewBox="0 0 1000 360"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
          >
            <path
              d="M -20 90 C 130 30, 180 260, 330 185 S 500 60, 640 160 S 820 300, 1020 220"
              fill="none"
              stroke="#164e63"
              strokeWidth="78"
              strokeLinecap="round"
            />
            <path
              d="M -20 90 C 130 30, 180 260, 330 185 S 500 60, 640 160 S 820 300, 1020 220"
              fill="none"
              stroke="#22b8d2"
              strokeWidth="35"
              strokeLinecap="round"
              opacity=".72"
            />
            <path
              d="M -20 90 C 130 30, 180 260, 330 185 S 500 60, 640 160 S 820 300, 1020 220"
              fill="none"
              stroke="#a5f3fc"
              strokeWidth="2"
              strokeDasharray="12 15"
              opacity=".65"
            />
          </svg>

          {displayedStations.map((station, index) => {
            const position = positions[index] || positions[0];
            const color =
              station.risk === "HIGH"
                ? "#fb7185"
                : station.risk === "MEDIUM"
                ? "#fbbf24"
                : "#34d399";
            const isSelected = selected?.id === station.id;

            return (
              <button
                key={station.id}
                onClick={() => setSelectedId(station.id)}
                className="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2 rounded-xl px-2 py-2 transition hover:scale-110"
                style={{
                  left: position.left,
                  top: position.top,
                  background: isSelected ? "#ffffff18" : "#071827b8",
                  border: `1px solid ${isSelected ? color : "#ffffff20"}`,
                  boxShadow: isSelected ? `0 0 22px ${color}55` : "none",
                }}
              >
                <span
                  className="grid h-9 w-9 place-items-center rounded-full"
                  style={{
                    color,
                    background: `${color}20`,
                    border: `2px solid ${color}`,
                  }}
                >
                  <MapPin size={18} />
                </span>
                <span className="whitespace-nowrap text-[11px] font-bold text-white">
                  {station.id}
                </span>
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: color }}
                />
              </button>
            );
          })}

          {scenario !== "clean" && (
            <div className="absolute bottom-12 left-1/2 -translate-x-1/2 rounded-full border border-rose-300/30 bg-rose-400/10 px-4 py-2 text-xs font-semibold text-rose-200">
              <AlertTriangle size={13} className="mr-2 inline" />
              Simulated event active
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-400">
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            Low risk
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            Medium risk
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
            High risk
          </span>
        </div>

        <p className="mt-3 text-xs leading-5 text-slate-500">
          This is a conceptual river-network diagram, not a geographic map.
          Station positions and scenario effects are illustrative.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-[#10283A] p-5">
          <div className="flex items-center gap-2 text-cyan-300">
            <Zap size={19} />
            <h3 className="font-bold text-white">Scenario Lab</h3>
          </div>
          <p className="mt-2 text-sm text-slate-400">
            Trigger a fictional event to see how the demonstration readings
            change.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {scenarios.map((item) => {
              const Icon = item.icon;
              const active = scenario === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => onScenarioChange(item.id)}
                  className={`flex min-h-14 items-center gap-3 rounded-xl border p-3 text-left text-sm transition ${
                    active
                      ? "border-cyan-300/50 bg-cyan-300/10 text-cyan-200"
                      : "border-white/10 bg-white/[0.02] text-slate-300 hover:bg-white/5"
                  }`}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 rounded-xl border border-amber-300/20 bg-amber-300/5 p-3 text-xs leading-5 text-amber-100">
            {scenarioDescription[scenario]}
          </div>

          <button
            onClick={() => onScenarioChange("clean")}
            className="mt-4 flex items-center gap-2 text-xs text-slate-400 hover:text-white"
          >
            <RotateCcw size={14} />
            Reset to clean scenario
          </button>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#10283A] p-5">
          <h3 className="font-bold text-white">Selected Station</h3>
          {selected ? (
            <>
              <div className="mt-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-lg font-bold text-cyan-200">
                    {selected.name}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {selected.id} · Simulated station
                  </p>
                </div>
                <RiskLabel risk={selected.risk} />
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2">
                {[
                  ["pH", Number(selected.ph).toFixed(1)],
                  ["Oxygen", `${Number(selected.oxygen).toFixed(1)} mg/L`],
                  ["Turbidity", `${selected.turbidity} NTU`],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-xl border border-white/10 bg-white/[0.03] p-3"
                  >
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className="mt-2 text-lg font-bold text-white">
                      {value}
                    </p>
                  </div>
                ))}
              </div>

              <p className="mt-4 text-xs leading-5 text-slate-400">
                Values shown here are illustrative scenario readings.
                They do not represent measurements from physical sensors.
              </p>
            </>
          ) : (
            <p className="mt-4 text-sm text-slate-400">
              Waiting for station data from the backend...
            </p>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#10283A] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-white">Network Risk Summary</h3>
            <p className="mt-1 text-xs text-slate-400">
              Based on the selected demonstration scenario
            </p>
          </div>
          <span className="text-sm font-semibold text-rose-300">
            {highRiskCount} high-risk stations
          </span>
        </div>

        <div className="mt-4 space-y-3">
          {displayedStations.map((station) => (
            <div
              key={station.id}
              className="flex items-center justify-between gap-3 border-b border-white/5 pb-3 last:border-0 last:pb-0"
            >
              <div>
                <p className="text-sm font-medium text-white">
                  {station.name}
                </p>
                <p className="mt-1 text-xs text-slate-500">{station.id}</p>
              </div>
              <RiskLabel risk={station.risk} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
