import { parseFile } from "./fileParser.js";
import { analyzeColumn } from "./columnAnalyzer.js";
import {
  detectDuplicateRows,
  computeCorrelationMatrix,
  buildAlignedNumericValues,
} from "./statsHelpers.js";

export function computeStats({ reportId, filename, mimetype, buffer }) {
  const { format, rows, columns } = parseFile({ filename, mimetype, buffer });

  const columnStats = columns.map((name) => {
    const values = rows.map((row) => row[name]);
    return analyzeColumn(name, values);
  });

  const numericColumns = columnStats.filter((c) => c.type === "numeric").map((c) => c.name);
  const alignedNumericValues = buildAlignedNumericValues(rows, numericColumns);
  const correlations = computeCorrelationMatrix(alignedNumericValues);

  const duplicates = detectDuplicateRows(rows, columns);

  return {
    reportId: reportId || null,
    format,
    rowCount: rows.length,
    columnCount: columns.length,
    columns: columnStats,
    duplicates,
    correlations,
    generatedAt: new Date().toISOString(),
  };
}