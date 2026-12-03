/** Shared chart palette + axis defaults for every Recharts surface. */

export const CHART = {
  grid: "rgba(150,197,226,0.10)",
  axis: "#7b93a8",
  ph: "#35d5f2",
  oxygen: "#3ee0a8",
  turbidity: "#fbbf24",
  conductivity: "#a78bfa",
  anomaly: "#fb7185",
};

export const AXIS_PROPS = {
  stroke: CHART.axis,
  tick: { fontSize: 10, fill: CHART.axis },
  tickLine: false,
  axisLine: { stroke: "rgba(150,197,226,0.14)" },
};
