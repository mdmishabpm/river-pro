
import { useMemo, useState } from "react";
import {
  BrainCircuit,
  TrendingUp,
  Droplets,
  Wind,
  Activity,
  AlertTriangle,
  Clock,
} from "lucide-react";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

function getScenarioChanges(scenario) {
  const changes = {
    clean: { ph: 0, oxygen: 0, turbidity: 0 },
    industrial: { ph: -0.35, oxygen: -1.4, turbidity: 12 },
    rainfall: { ph: -0.1, oxygen: -0.5, turbidity: 20 },
    spike: { ph: -0.5, oxygen: -1.8, turbidity: 25 },
  };

  return changes[scenario] || changes.clean;
}

function getRisk(ph, oxygen, turbidity) {
  if (ph < 6.5 || ph > 8.5 || oxygen < 5 || turbidity > 40) {
    return "HIGH";
  }

  if (ph < 6.8 || ph > 8.2 || oxygen < 6 || turbidity > 25) {
    return "MEDIUM";
  }

  return "LOW";
}

function RiskBadge({ risk }) {
  const styles = {
    LOW: "bg-emerald-400/10 text-emerald-300",
    MEDIUM: "bg-amber-400/10 text-amber-300",
    HIGH: "bg-red-400/10 text-red-300",
  };

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-bold ${styles[risk]}`}>
      {risk}
    </span>
  );
}

export default function AIPredictions({
  stations = [],
  scenario = "clean",
}) {
  const [selectedId, setSelectedId] = useState("");

  const selectedStation =
    stations.find((station) => station.id === selectedId) ||
    stations[0];

  const forecast = useMemo(() => {
    if (!selectedStation) return [];

    const changes = getScenarioChanges(scenario);

    const basePh = Number(selectedStation.ph) || 7;
    const baseOxygen =
      Number(selectedStation.dissolved_oxygen) || 7;
    const baseTurbidity =
      Number(selectedStation.turbidity) || 10;

    const steps = [
      { hour: "Now", progress: 0 },
      { hour: "+2h", progress: 0.25 },
      { hour: "+4h", progress: 0.5 },
      { hour: "+6h", progress: 0.75 },
      { hour: "+8h", progress: 1 },
    ];

    return steps.map((step) => {
      const ph = Number(
        (basePh + changes.ph * step.progress).toFixed(2)
      );

      const oxygen = Number(
        (baseOxygen + changes.oxygen * step.progress).toFixed(2)
      );

      const turbidity = Number(
        (baseTurbidity + changes.turbidity * step.progress).toFixed(1)
      );

      return {
        time: step.hour,
        ph,
        oxygen,
        turbidity,
        risk: getRisk(ph, oxygen, turbidity),
      };
    });
  }, [selectedStation, scenario]);

  if (!stations.length) {
    return (
      <section className="rounded-2xl border border-white/10 bg-[#10283A] p-8 text-center">
        <BrainCircuit className="mx-auto text-cyan-300" size={35} />
        <h2 className="mt-4 text-xl font-bold text-white">
          AI Predictions
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Waiting for station data from the backend...
        </p>
      </section>
    );
  }

  const finalReading = forecast[forecast.length - 1];
  const scenarioNames = {
    clean: "Clean River",
    industrial: "Industrial Discharge",
    rainfall: "Heavy Rainfall",
    spike: "Sudden Pollution Spike",
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-cyan-300">
            <BrainCircuit size={18} />
            ENVIRONMENTAL FORECASTING PROTOTYPE
          </div>

          <h2 className="mt-2 text-3xl font-bold text-white">
            AI Predictions
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Explore illustrative future water-quality trends.
          </p>
        </div>

        <span className="rounded-xl border border-amber-300/20 bg-amber-300/5 px-4 py-3 text-xs text-amber-200">
          PROTOTYPE · SIMULATED FORECAST
        </span>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#10283A] p-5">
        <label className="text-sm font-medium text-slate-300">
          Select monitoring station
        </label>

        <select
          value={selectedStation?.id || ""}
          onChange={(event) => setSelectedId(event.target.value)}
          className="mt-3 w-full rounded-xl border border-white/10 bg-[#091D2D] p-3 text-sm text-white outline-none focus:border-cyan-300"
        >
          {stations.map((station) => (
            <option key={station.id} value={station.id}>
              {station.id} — {station.name}
            </option>
          ))}
        </select>

        <p className="mt-3 text-xs text-slate-400">
          Active scenario: {scenarioNames[scenario] || "Clean River"}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-[#10283A] p-5">
          <div className="flex items-center gap-2 text-cyan-300">
            <Droplets size={19} />
            <span className="text-sm">Projected pH</span>
          </div>
          <p className="mt-4 text-3xl font-bold text-white">
            {finalReading.ph.toFixed(2)}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            Illustrative value at +8 hours
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#10283A] p-5">
          <div className="flex items-center gap-2 text-emerald-300">
            <Wind size={19} />
            <span className="text-sm">Projected oxygen</span>
          </div>
          <p className="mt-4 text-3xl font-bold text-white">
            {finalReading.oxygen.toFixed(2)}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            mg/L · at +8 hours
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#10283A] p-5">
          <div className="flex items-center gap-2 text-amber-300">
            <Activity size={19} />
            <span className="text-sm">Projected risk</span>
          </div>
          <div className="mt-5">
            <RiskBadge risk={finalReading.risk} />
          </div>
          <p className="mt-4 text-xs text-slate-400">
            Based on illustrative screening rules
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#10283A] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-white">
              Water Quality Forecast
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Illustrative changes over the next 8 hours
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-cyan-300">
            <TrendingUp size={16} />
            Forecast simulation
          </div>
        </div>

        <div className="mt-6 h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={forecast}>
              <CartesianGrid
                stroke="#ffffff15"
                strokeDasharray="4 4"
              />
              <XAxis
                dataKey="time"
                stroke="#718096"
                tick={{ fontSize: 12 }}
              />
              <YAxis
                stroke="#718096"
                tick={{ fontSize: 12 }}
              />
              <Tooltip
                contentStyle={{
                  background: "#091D2D",
                  border: "1px solid #ffffff20",
                  borderRadius: 12,
                }}
              />
              <Legend />

              <Line
                type="monotone"
                dataKey="ph"
                name="pH"
                stroke="#35D5F2"
                strokeWidth={3}
                dot={{ r: 4 }}
              />

              <Line
                type="monotone"
                dataKey="oxygen"
                name="Oxygen (mg/L)"
                stroke="#31D6A0"
                strokeWidth={3}
                dot={{ r: 4 }}
              />

              <Line
                type="monotone"
                dataKey="turbidity"
                name="Turbidity (NTU)"
                stroke="#FBBF24"
                strokeWidth={3}
                dot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-cyan-300/20 bg-cyan-300/5 p-5">
        <div className="flex items-center gap-2 text-cyan-300">
          <BrainCircuit size={20} />
          <h3 className="font-semibold">Forecast Explanation</h3>
        </div>

        <p className="mt-3 text-sm leading-7 text-slate-300">
          This prototype starts with the selected station's
          demonstration readings and applies scenario-specific
          changes over time. The displayed forecast is generated
          using transparent illustrative rules. It is not produced
          by a trained machine-learning model and is not a real-world
          prediction.
        </p>

        <div className="mt-4 flex items-center gap-2 text-xs text-amber-200">
          <AlertTriangle size={15} />
          Do not use this prototype for real water-safety decisions.
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#10283A] p-5">
        <h3 className="font-semibold text-white">
          Forecast Timeline
        </h3>

        <div className="mt-4 space-y-3">
          {forecast.map((item) => (
            <div
              key={item.time}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 pb-3 last:border-0 last:pb-0"
            >
              <div className="flex items-center gap-3">
                <Clock size={16} className="text-cyan-300" />
                <span className="text-sm text-white">
                  {item.time}
                </span>
              </div>

              <div className="flex items-center gap-4 text-xs text-slate-400">
                <span>pH {item.ph.toFixed(1)}</span>
                <span>O₂ {item.oxygen.toFixed(1)}</span>
                <RiskBadge risk={item.risk} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
