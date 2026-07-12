// Dérive une liste de graphiques directement depuis les stats renvoyées par
// service-analyse (aucun appel IA, donc généré même si Gemini échoue — voir
// resolvers.js). Contrat réel de service-analyse (POST /analyze) :
//
// { rowCount, columnCount,
//   columns: [{ name, type: "numeric"|"categorical"|"date"|"text", missingPercent,
//               // numeric : min/max/mean/median, distribution.bins[], anomalies.samples[]
//               // categorical : uniqueCount, distribution.frequencies[]
//               // date : min/max, distribution.frequencies[{period, count}]
//               // text : pas de distribution exploitable → pas de graphique }],
//   duplicates: { duplicateRowCount, percent },
//   correlations: { columns: [...], matrix: [[...]] } }

export function buildChartConfig(stats) {
  const charts = [];
  const columns = stats.columns || [];

  if (columns.length > 0) {
    charts.push({
      type: "bar",
      title: "Valeurs manquantes par colonne",
      labels: columns.map((c) => c.name),
      datasets: [{ label: "% manquant", data: columns.map((c) => c.missingPercent) }],
    });
  }

  if (stats.duplicates && typeof stats.rowCount === "number") {
    charts.push({
      type: "donut",
      title: "Doublons",
      labels: ["Uniques", "Doublons"],
      datasets: [
        {
          label: "Lignes",
          data: [
            stats.rowCount - stats.duplicates.duplicateRowCount,
            stats.duplicates.duplicateRowCount,
          ],
        },
      ],
    });
  }

  for (const column of columns) {
    if (column.type === "numeric" && column.distribution?.method === "histogram") {
      charts.push({
        type: "bar",
        title: `Distribution — ${column.name}`,
        labels: column.distribution.bins.map((b) => `${b.rangeStart}–${b.rangeEnd}`),
        datasets: [{ label: column.name, data: column.distribution.bins.map((b) => b.count) }],
      });
    }

    if (column.type === "categorical" && column.distribution?.method === "frequency") {
      charts.push({
        type: "donut",
        title: `Répartition — ${column.name}`,
        labels: column.distribution.frequencies.map((f) => f.value),
        datasets: [
          { label: column.name, data: column.distribution.frequencies.map((f) => f.count) },
        ],
      });
    }

    if (column.type === "date" && column.distribution?.method === "monthly-frequency") {
      charts.push({
        type: "line",
        title: `Évolution — ${column.name}`,
        labels: column.distribution.frequencies.map((f) => f.period),
        datasets: [
          { label: column.name, data: column.distribution.frequencies.map((f) => f.count) },
        ],
      });
    }
  }

  if (stats.correlations?.matrix?.length > 0) {
    const { columns: corrColumns, matrix } = stats.correlations;
    const labels = [];
    const data = [];

    for (let i = 0; i < corrColumns.length; i++) {
      for (let j = i + 1; j < corrColumns.length; j++) {
        labels.push(`${corrColumns[i]} / ${corrColumns[j]}`);
        data.push(matrix[i][j]);
      }
    }

    if (labels.length > 0) {
      charts.push({
        type: "bar",
        title: "Corrélations",
        labels,
        datasets: [{ label: "Coefficient", data }],
      });
    }
  }

  const anomalyRows = columns.flatMap((column) =>
    (column.anomalies?.samples || []).map((sample) => ({
      column: column.name,
      row: sample.index,
      value: sample.value,
      method: column.anomalies.method,
    }))
  );

  if (anomalyRows.length > 0) {
    charts.push({
      type: "table",
      title: "Anomalies détectées",
      rows: anomalyRows,
    });
  }

  return { charts };
}
