import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

// Palette catégorielle validée (ordre fixe, lisible en daltonisme) pour les
// graphiques à plusieurs séries (donut). Les graphiques à série unique
// (bar/line) reprennent les couleurs de marque déjà utilisées ailleurs dans
// l'app (--structure / --signal) pour rester cohérents visuellement.
const CATEGORICAL = [
  "#3987e5",
  "#199e70",
  "#c98500",
  "#008300",
  "#9085e9",
  "#e66767",
  "#d55181",
  "#d95926",
];
const BAR_COLOR = "#14b8a6";
const LINE_COLOR = "#ff5a36";

const AXIS_TICK = { fill: "rgba(255,255,255,0.5)", fontSize: 11 };
const GRID_STROKE = "rgba(255,255,255,0.08)";

function toSeries(chart) {
  const values = chart.datasets?.[0]?.data || [];
  return chart.labels.map((label, index) => ({ name: label, value: values[index] }));
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="chart-tooltip">
      {label && <p className="chart-tooltip-label">{label}</p>}
      {payload.map((entry) => (
        <p key={entry.name} className="chart-tooltip-value">
          {entry.name} : <strong>{entry.value}</strong>
        </p>
      ))}
    </div>
  );
}

function BarChartCard({ chart }) {
  const data = toSeries(chart);
  const isDense = data.length > 6;

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: isDense ? 24 : 8 }}>
        <CartesianGrid vertical={false} stroke={GRID_STROKE} />
        <XAxis
          dataKey="name"
          tick={AXIS_TICK}
          axisLine={{ stroke: "rgba(255,255,255,0.16)" }}
          tickLine={false}
          interval={0}
          angle={isDense ? -30 : 0}
          textAnchor={isDense ? "end" : "middle"}
        />
        <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={36} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.05)" }} />
        <Bar dataKey="value" fill={BAR_COLOR} radius={[4, 4, 0, 0]} maxBarSize={40} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function LineChartCard({ chart }) {
  const data = toSeries(chart);

  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 8 }}>
        <CartesianGrid vertical={false} stroke={GRID_STROKE} />
        <XAxis dataKey="name" tick={AXIS_TICK} axisLine={{ stroke: "rgba(255,255,255,0.16)" }} tickLine={false} />
        <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={36} />
        <Tooltip content={<ChartTooltip />} cursor={{ stroke: "rgba(255,255,255,0.16)" }} />
        <Line
          type="monotone"
          dataKey="value"
          stroke={LINE_COLOR}
          strokeWidth={2}
          dot={{ r: 3, fill: LINE_COLOR, strokeWidth: 0 }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

function DonutChartCard({ chart }) {
  const data = toSeries(chart);

  return (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Tooltip content={<ChartTooltip />} />
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={52} outerRadius={80} paddingAngle={2} stroke="none">
          {data.map((entry, index) => (
            <Cell key={entry.name} fill={CATEGORICAL[index % CATEGORICAL.length]} />
          ))}
        </Pie>
        <Legend
          verticalAlign="bottom"
          height={36}
          formatter={(value) => <span className="chart-legend-label">{value}</span>}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

function TableChartCard({ chart }) {
  const rows = chart.rows || [];

  if (rows.length === 0) {
    return <p className="report-panel-pending">Aucune donnée.</p>;
  }

  const columns = Object.keys(rows[0]);

  return (
    <div className="chart-table-wrap">
      <table className="chart-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column}>{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {columns.map((column) => (
                <td key={column}>{String(row[column])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const RENDERERS = {
  bar: BarChartCard,
  donut: DonutChartCard,
  line: LineChartCard,
  table: TableChartCard,
};

export function ChartGrid({ charts }) {
  if (!charts || charts.length === 0) {
    return (
      <p className="report-panel-pending">
        Les graphiques apparaîtront ici une fois l'analyse terminée.
      </p>
    );
  }

  return (
    <div className="chart-grid">
      {charts.map((chart, index) => {
        const Renderer = RENDERERS[chart.type];
        if (!Renderer) return null;

        const cardClassName = chart.type === "table" ? "chart-card chart-card-table" : "chart-card";

        return (
          <div key={`${chart.title}-${index}`} className={cardClassName}>
            <h3 className="chart-card-title">{chart.title}</h3>
            <Renderer chart={chart} />
          </div>
        );
      })}
    </div>
  );
}
