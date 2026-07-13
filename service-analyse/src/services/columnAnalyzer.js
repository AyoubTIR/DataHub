const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?)?$/;
const SLASH_DATE_RE = /^\d{1,2}\/\d{1,2}\/\d{2,4}$/;

function isEmptyValue(value) {
  return value === null || value === undefined || (typeof value === "string" && value.trim() === "");
}

function isNumericLike(value) {
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value !== "string") return false;
  const trimmed = value.trim().replace(",", ".");
  if (trimmed === "") return false;
  return Number.isFinite(Number(trimmed));
}

function toNumber(value) {
  if (typeof value === "number") return value;
  return Number(String(value).trim().replace(",", "."));
}

function isDateLike(value) {
  if (value instanceof Date) return !Number.isNaN(value.getTime());
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!ISO_DATE_RE.test(trimmed) && !SLASH_DATE_RE.test(trimmed)) return false;
  return !Number.isNaN(new Date(trimmed).getTime());
}

function toDate(value) {
  if (value instanceof Date) return value;
  return new Date(String(value).trim());
}

function mean(values) {
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function stddev(values, avg) {
  if (values.length < 2) return 0;
  const variance = values.reduce((sum, v) => sum + (v - avg) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

function skewness(values, avg, sd) {
  if (sd === 0 || values.length < 3) return 0;
  const n = values.length;
  const cubedSum = values.reduce((sum, v) => sum + ((v - avg) / sd) ** 3, 0);
  return (n / ((n - 1) * (n - 2))) * cubedSum;
}

function quantile(sortedValues, q) {
  const pos = (sortedValues.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sortedValues[base + 1] !== undefined) {
    return sortedValues[base] + rest * (sortedValues[base + 1] - sortedValues[base]);
  }
  return sortedValues[base];
}

/** Détecte le type dominant d'une colonne à partir de ses valeurs non manquantes. */
function detectColumnType(nonEmptyValues) {
  if (nonEmptyValues.length === 0) return "text";

  const numericRatio = nonEmptyValues.filter(isNumericLike).length / nonEmptyValues.length;
  if (numericRatio >= 0.9) return "numeric";

  const dateRatio = nonEmptyValues.filter(isDateLike).length / nonEmptyValues.length;
  if (dateRatio >= 0.9) return "date";

  const uniqueCount = new Set(nonEmptyValues.map(String)).size;
  const cardinalityRatio = uniqueCount / nonEmptyValues.length;
  if (uniqueCount <= 20 || cardinalityRatio <= 0.5) return "categorical";

  return "text";
}

/** Histogramme à largeur de bin fixe pour une colonne numérique. */
function buildHistogram(values, binCount = 10) {
  const min = Math.min(...values);
  const max = Math.max(...values);

  if (min === max) {
    return [{ rangeStart: min, rangeEnd: max, count: values.length }];
  }

  const binWidth = (max - min) / binCount;
  const bins = Array.from({ length: binCount }, (_, i) => ({
    rangeStart: min + i * binWidth,
    rangeEnd: min + (i + 1) * binWidth,
    count: 0,
  }));

  values.forEach((v) => {
    const idx = Math.min(binCount - 1, Math.floor((v - min) / binWidth));
    bins[idx].count += 1;
  });

  return bins;
}

/** Détection d'anomalies : z-score si distribution ~symétrique, sinon bornes IQR. */
function detectNumericAnomalies(values, avg, sd) {
  const skew = skewness(values, avg, sd);
  const useZScore = Math.abs(skew) < 1 && sd > 0;

  if (useZScore) {
    const threshold = 2.5;
    const anomalies = values
      .map((v, index) => ({ index, value: v, zScore: (v - avg) / sd }))
      .filter((entry) => Math.abs(entry.zScore) > threshold);

    return {
      method: "z-score",
      threshold,
      count: anomalies.length,
      samples: anomalies.slice(0, 20),
    };
  }

  const sorted = [...values].sort((a, b) => a - b);
  const q1 = quantile(sorted, 0.25);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1;
  const lowerBound = q1 - 1.5 * iqr;
  const upperBound = q3 + 1.5 * iqr;

  const anomalies = values
    .map((v, index) => ({ index, value: v }))
    .filter((entry) => entry.value < lowerBound || entry.value > upperBound);

  return {
    method: "iqr",
    lowerBound,
    upperBound,
    count: anomalies.length,
    samples: anomalies.slice(0, 20),
  };
}

function analyzeNumericColumn(values) {
  const numbers = values.map(toNumber);
  const avg = mean(numbers);
  const sd = stddev(numbers, avg);

  return {
    min: Math.min(...numbers),
    max: Math.max(...numbers),
    mean: avg,
    median: median(numbers),
    stddev: sd,
    distribution: { method: "histogram", bins: buildHistogram(numbers) },
    anomalies: detectNumericAnomalies(numbers, avg, sd),
  };
}

function analyzeCategoricalColumn(values, maxCategories = 20) {
  const counts = new Map();
  values.forEach((v) => {
    const key = String(v);
    counts.set(key, (counts.get(key) || 0) + 1);
  });

  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, maxCategories);
  const others = sorted.slice(maxCategories);
  const othersCount = others.reduce((sum, [, count]) => sum + count, 0);

  const frequencies = top.map(([value, count]) => ({ value, count }));
  if (othersCount > 0) {
    frequencies.push({ value: "Autres", count: othersCount });
  }

  return {
    uniqueCount: counts.size,
    distribution: { method: "frequency", frequencies },
  };
}

function analyzeDateColumn(values) {
  const dates = values.map(toDate);
  const timestamps = dates.map((d) => d.getTime());

  const counts = new Map();
  dates.forEach((d) => {
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    counts.set(key, (counts.get(key) || 0) + 1);
  });

  const frequencies = [...counts.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([period, count]) => ({ period, count }));

  return {
    min: new Date(Math.min(...timestamps)).toISOString(),
    max: new Date(Math.max(...timestamps)).toISOString(),
    distribution: { method: "monthly-frequency", frequencies },
  };
}

function analyzeTextColumn(values) {
  const lengths = values.map((v) => String(v).length);
  return {
    uniqueCount: new Set(values.map(String)).size,
    avgLength: mean(lengths),
    minLength: Math.min(...lengths),
    maxLength: Math.max(...lengths),
    samples: [...new Set(values.map(String))].slice(0, 5),
  };
}

/** Analyse une colonne : type, valeurs manquantes, et stats spécifiques au type détecté. */
export function analyzeColumn(name, rawValues) {
  const totalCount = rawValues.length;
  const nonEmptyValues = rawValues.filter((v) => !isEmptyValue(v));
  const missingCount = totalCount - nonEmptyValues.length;
  const type = detectColumnType(nonEmptyValues);

  const base = {
    name,
    type,
    missingCount,
    missingPercent: totalCount === 0 ? 0 : Number(((missingCount / totalCount) * 100).toFixed(2)),
  };

  if (nonEmptyValues.length === 0) {
    return base;
  }

  if (type === "numeric") return { ...base, ...analyzeNumericColumn(nonEmptyValues) };
  if (type === "date") return { ...base, ...analyzeDateColumn(nonEmptyValues) };
  if (type === "categorical") return { ...base, ...analyzeCategoricalColumn(nonEmptyValues) };
  return { ...base, ...analyzeTextColumn(nonEmptyValues) };
}

export const _internal = { isEmptyValue, isNumericLike, isDateLike, mean, median, stddev };