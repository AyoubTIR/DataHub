// Dérive une liste de graphiques directement depuis les stats (aucun appel IA,
// donc généré même si Gemini échoue — voir resolvers.js).

export function buildChartConfig(stats) {
  const charts = [];

  if (stats.missingValues) {
    charts.push({
      type: "bar",
      title: "Valeurs manquantes par colonne",
      labels: Object.keys(stats.missingValues),
      datasets: [{ label: "% manquant", data: Object.values(stats.missingValues) }],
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
          data: [stats.rowCount - stats.duplicates.count, stats.duplicates.count],
        },
      ],
    });
  }

  if (stats.distributions) {
    for (const [column, dist] of Object.entries(stats.distributions)) {
      charts.push({
        type: "bar",
        title: `Distribution — ${column}`,
        labels: ["min", "median", "mean", "max"],
        datasets: [
          { label: column, data: [dist.min, dist.median, dist.mean, dist.max] },
        ],
      });
    }
  }

  if (stats.correlations) {
    charts.push({
      type: "bar",
      title: "Corrélations",
      labels: Object.keys(stats.correlations),
      datasets: [{ label: "Coefficient", data: Object.values(stats.correlations) }],
    });
  }

  if (stats.anomalies) {
    charts.push({
      type: "table",
      title: "Anomalies détectées",
      rows: stats.anomalies,
    });
  }

  return { charts };
}
