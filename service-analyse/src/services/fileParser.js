import Papa from "papaparse";
import * as XLSX from "xlsx";

export class UnsupportedFileError extends Error {
  constructor(message) {
    super(message);
    this.name = "UnsupportedFileError";
  }
}

export class EmptyFileError extends Error {
  constructor(message) {
    super(message);
    this.name = "EmptyFileError";
  }
}

function detectFormat(filename, mimetype) {
  const ext = (filename?.split(".").pop() || "").toLowerCase();

  if (ext === "csv" || mimetype === "text/csv") return "csv";
  if (["xlsx", "xls"].includes(ext) || mimetype?.includes("spreadsheet") || mimetype?.includes("excel"))
    return "xlsx";
  if (ext === "json" || mimetype === "application/json") return "json";

  throw new UnsupportedFileError(
    `Format de fichier non supporté : "${filename}". Formats acceptés : CSV, Excel (.xlsx/.xls), JSON.`
  );
}

function parseCsv(buffer) {
  const text = buffer.toString("utf-8");
  const { data, meta, errors } = Papa.parse(text, {
    header: true,
    dynamicTyping: false,
    skipEmptyLines: "greedy",
  });

  const fatalErrors = errors.filter((e) => e.type !== "FieldMismatch");
  if (fatalErrors.length && data.length === 0) {
    throw new UnsupportedFileError(`Erreur de parsing CSV : ${fatalErrors[0].message}`);
  }

  return { rows: data, columns: meta.fields || [] };
}

function parseXlsx(buffer) {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const firstSheetName = workbook.SheetNames[0];

  if (!firstSheetName) {
    throw new EmptyFileError("Le classeur Excel ne contient aucune feuille.");
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: null, raw: true });
  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

  return { rows, columns };
}

function parseJson(buffer) {
  let parsed;
  try {
    parsed = JSON.parse(buffer.toString("utf-8"));
  } catch (err) {
    throw new UnsupportedFileError(`JSON invalide : ${err.message}`);
  }

  const rows = Array.isArray(parsed) ? parsed : parsed?.data;

  if (!Array.isArray(rows)) {
    throw new UnsupportedFileError(
      "Le JSON doit être un tableau d'objets, ou un objet avec une clé 'data' contenant un tableau."
    );
  }

  const columnSet = new Set();
  rows.forEach((row) => {
    if (row && typeof row === "object") {
      Object.keys(row).forEach((key) => columnSet.add(key));
    }
  });

  return { rows, columns: [...columnSet] };
}

export function parseFile({ filename, mimetype, buffer }) {
  if (!buffer || buffer.length === 0) {
    throw new EmptyFileError("Le fichier reçu est vide.");
  }

  const format = detectFormat(filename, mimetype);

  let result;
  if (format === "csv") result = parseCsv(buffer);
  else if (format === "xlsx") result = parseXlsx(buffer);
  else result = parseJson(buffer);

  if (result.rows.length === 0) {
    throw new EmptyFileError("Le fichier ne contient aucune ligne de données exploitable.");
  }

  return { format, ...result };
}