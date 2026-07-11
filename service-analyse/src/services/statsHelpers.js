/** Détecte les lignes strictement dupliquées (mêmes valeurs sur toutes les colonnes). */
export function detectDuplicateRows(rows, columns) {
  const seen = new Map();

  rows.forEach((row, index) => {
    const key = JSON.stringify(columns.map((col) => row[col] ?? null));
    if (!seen.has(key)) {
      seen.set(key, []);
    }
    seen.get(key).push(index);
  });

  const duplicateGroups = [...seen.values()].filter((indices) => indices.length > 1);
  const duplicateRowCount = duplicateGroups.reduce((sum, group) => sum + (group.length - 1), 0);

  return {
    duplicateRowCount,
    duplicateGroupCount: duplicateGroups.length,
    percent: rows.length === 0 ? 0 : Number(((duplicateRowCount / rows.length) * 100).toFixed(2)),
    sampleGroups: duplicateGroups.slice(0, 10).map((indices) => indices),
  };
}

function pearson(x, y) {
  const n = x.length;
  const meanX = x.reduce((s, v) => s + v, 0) / n;
  const meanY = y.reduce((s, v) => s + v, 0) / n;

  let numerator = 0;
  let denomX = 0;
  let denomY = 0;

  for (let i = 0; i < n; i += 1) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    numerator += dx * dy;
    denomX += dx * dx;
    denomY += dy * dy;
  }

  const denominator = Math.sqrt(denomX * denomY);
  if (denominator === 0) return 0;
  return Number((numerator / denominator).toFixed(4));
}

export function computeCorrelationMatrix(numericColumnValues) {
  const columnNames = Object.keys(numericColumnValues);

  if (columnNames.length < 2) {
    return { columns: columnNames, matrix: [] };
  }

  const matrix = columnNames.map((colA) =>
    columnNames.map((colB) => {
      if (colA === colB) return 1;
      return pearson(numericColumnValues[colA], numericColumnValues[colB]);
    })
  );

  return { columns: columnNames, matrix };
}

export function buildAlignedNumericValues(rows, numericColumns) {
  const result = {};

  numericColumns.forEach((col) => {
    result[col] = [];
  });

  rows.forEach((row) => {
    const values = numericColumns.map((col) => row[col]);
    const allPresent = values.every(
      (v) => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(String(v).replace(",", ".")))
    );
    if (allPresent) {
      numericColumns.forEach((col, i) => {
        result[col].push(Number(String(values[i]).replace(",", ".")));
      });
    }
  });

  return result;
}