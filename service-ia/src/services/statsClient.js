// TODO: remplacer par un vrai appel HTTP (RPC) vers service-analyse une fois la Phase 3 prête.
// Contrat attendu (voir brief) : missingValues, duplicates, distributions, correlations (Pearson), anomalies (z-score/IQR).

export async function fetchStats(reportId) {
  // Simule la latence réseau d'un vrai appel RPC vers service-analyse.
  await new Promise((resolve) => setTimeout(resolve, 50));

  return {
    reportId,
    rowCount: 500,
    columnCount: 4,
    missingValues: {
      age: 0.02,
      revenu: 0.05,
      ville: 0,
      email: 0.01,
    },
    duplicates: {
      count: 7,
      percentage: 0.014,
    },
    distributions: {
      age: { min: 18, max: 82, mean: 41.3, median: 39 },
      revenu: { min: 12000, max: 98000, mean: 34500, median: 31000 },
    },
    correlations: {
      age_revenu: 0.42,
    },
    anomalies: [
      { column: "revenu", row: 128, value: 980000, method: "z-score" },
      { column: "age", row: 342, value: 150, method: "IQR" },
    ],
  };
}
