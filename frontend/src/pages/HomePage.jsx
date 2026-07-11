import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../services/api.js";
import { TopNav } from "../components/TopNav.jsx";
import { ReportCard } from "../components/ReportCard.jsx";
import { EmptyState } from "../components/EmptyState.jsx";

const TABS = [
  { key: "home", label: "Home" },
  { key: "mine", label: "Mes rapports", fetcher: (token) => api.listMine(token) },
  { key: "shared", label: "Partagés avec moi", fetcher: (token) => api.listShared(token) },
  { key: "all", label: "Tous les rapports", fetcher: (token) => api.listAll(token), adminOnly: true },
];

const TYPE_META = {
  numeric: { label: "Numérique", className: "type-numeric" },
  text: { label: "Texte", className: "type-text" },
  date: { label: "Date", className: "type-date" },
  boolean: { label: "Booléen", className: "type-boolean" },
  mixed: { label: "Mixte", className: "type-mixed" },
  unknown: { label: "Inconnu", className: "type-unknown" },
};

function hashString(input = "") {
  return input.split("").reduce((accumulator, character) => {
    return (accumulator * 33 + character.charCodeAt(0)) >>> 0;
  }, 5381);
}

function splitCsvLine(line) {
  const cells = [];
  let current = "";
  let isQuoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    const nextCharacter = line[index + 1];

    if (character === '"' && isQuoted && nextCharacter === '"') {
      current += '"';
      index += 1;
      continue;
    }

    if (character === '"') {
      isQuoted = !isQuoted;
      continue;
    }

    if (character === "," && !isQuoted) {
      cells.push(current);
      current = "";
      continue;
    }

    current += character;
  }

  cells.push(current);
  return cells.map((cell) => cell.trim());
}

function detectCellType(value) {
  const normalized = String(value ?? "").trim();
  if (!normalized) return "missing";

  const lower = normalized.toLowerCase();
  if (["true", "false", "yes", "no", "0", "1"].includes(lower)) return "boolean";

  const numericValue = Number(normalized.replace(/,/g, "."));
  if (normalized !== "" && Number.isFinite(numericValue)) return "numeric";

  const dateValue = Date.parse(normalized);
  if (!Number.isNaN(dateValue)) return "date";

  return "text";
}

function chooseDominantType(typeCounts) {
  const entries = Object.entries(typeCounts).filter(([key]) => key !== "missing");
  if (entries.length === 0) return "unknown";
  entries.sort((left, right) => right[1] - left[1]);
  const [winner, score] = entries[0];
  const total = entries.reduce((sum, [, count]) => sum + count, 0);

  if (score / Math.max(total, 1) < 0.55) return "mixed";
  return winner;
}

function buildDistribution(column) {
  const values = column.sampleValues.length > 0 ? column.sampleValues : [0];
  const normalized = values.slice(0, 5);
  const base = normalized.map((value, index) => {
    const numeric = Number(String(value).replace(/,/g, "."));
    if (column.type === "numeric" && Number.isFinite(numeric)) {
      return Math.max(16, Math.min(100, Math.round(((numeric - column.numericMin) / Math.max(column.numericRange, 1)) * 84) + 16));
    }
    const seed = hashString(String(value));
    return 24 + ((seed >> (index * 3)) & 0x1f);
  });

  while (base.length < 5) {
    base.push(20 + (base.length * 12));
  }

  return base.slice(0, 5);
}

function buildPreviewNodes(columns) {
  const count = columns.length || 1;

  return columns.map((column, index) => {
    const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
    const radiusX = 16 + ((index % 3) * 7);
    const radiusY = 10 + ((index % 4) * 4);
    const x = 50 + Math.cos(angle) * radiusX;
    const y = 48 + Math.sin(angle) * radiusY;
    const z = (index % 5 - 2) * 24;

    return {
      ...column,
      x,
      y,
      z,
      pulseDelay: index * 0.12,
    };
  });
}

function buildLinks(nodes) {
  const links = [];

  for (let index = 0; index < nodes.length - 1; index += 1) {
    const source = nodes[index];
    const target = nodes[index + 1];
    const sameType = source.type === target.type && source.type !== "unknown";
    const closeNames = source.label.slice(0, 3).toLowerCase() === target.label.slice(0, 3).toLowerCase();
    const score = sameType ? 0.78 : closeNames ? 0.62 : 0.34;

    if (score >= 0.55) {
      links.push({ source, target, score });
    }
  }

  return links;
}

function parseDelimitedPreview(fileName, text) {
  const lines = text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => line.trim().length > 0);

  if (lines.length === 0) {
    return null;
  }

  const rows = lines.map(splitCsvLine);
  const headers = rows[0].map((header, index) => header || `Colonne ${index + 1}`);
  const dataRows = rows.slice(1);

  const columns = headers.map((label, columnIndex) => {
    const values = dataRows.map((row) => row[columnIndex] ?? "");
    const typeCounts = { missing: 0, numeric: 0, text: 0, date: 0, boolean: 0 };
    const nonEmptyValues = [];

    values.forEach((value) => {
      const detected = detectCellType(value);
      typeCounts[detected] = (typeCounts[detected] || 0) + 1;
      if (detected !== "missing") {
        nonEmptyValues.push(String(value).trim());
      }
    });

    const type = chooseDominantType(typeCounts);
    const uniqueCount = new Set(nonEmptyValues.map((value) => value.toLowerCase())).size;
    const missingCount = typeCounts.missing;
    const numericValues = nonEmptyValues
      .map((value) => Number(value.replace(/,/g, ".")))
      .filter((value) => Number.isFinite(value));
    const numericMin = numericValues.length ? Math.min(...numericValues) : 0;
    const numericMax = numericValues.length ? Math.max(...numericValues) : 1;
    const numericRange = Math.max(numericMax - numericMin, 1);
    const sampleValues = nonEmptyValues.slice(0, 5);

    return {
      id: `${columnIndex}-${label}`,
      label,
      type,
      typeMeta: TYPE_META[type] || TYPE_META.unknown,
      uniqueCount,
      missingCount,
      missingRate: dataRows.length ? missingCount / dataRows.length : 0,
      sampleValues,
      numericMin,
      numericMax,
      numericRange,
      distribution: buildDistribution({
        type,
        sampleValues,
        numericMin,
        numericRange,
      }),
      seed: hashString(`${fileName}-${label}`),
    };
  });

  const nodes = buildPreviewNodes(columns);

  return {
    fileName,
    kind: "csv",
    rowCount: dataRows.length,
    columnCount: columns.length,
    columns: nodes,
    links: buildLinks(nodes),
  };
}

function parseJsonPreview(fileName, text) {
  try {
    const parsed = JSON.parse(text);
    const source = Array.isArray(parsed) ? parsed : parsed ? [parsed] : [];
    const objects = source.filter((item) => item && typeof item === "object" && !Array.isArray(item));
    if (objects.length === 0) return null;

    const headers = Array.from(
      objects.reduce((keys, object) => {
        Object.keys(object).forEach((key) => keys.add(key));
        return keys;
      }, new Set())
    );

    const columns = headers.map((label, columnIndex) => {
      const values = objects.map((object) => object[label]);
      const typeCounts = { missing: 0, numeric: 0, text: 0, date: 0, boolean: 0 };
      const nonEmptyValues = [];

      values.forEach((value) => {
        const detected = detectCellType(value);
        typeCounts[detected] = (typeCounts[detected] || 0) + 1;
        if (detected !== "missing") {
          nonEmptyValues.push(String(value).trim());
        }
      });

      const type = chooseDominantType(typeCounts);
      const uniqueCount = new Set(nonEmptyValues.map((value) => value.toLowerCase())).size;
      const missingCount = typeCounts.missing;
      const numericValues = nonEmptyValues
        .map((value) => Number(value.replace(/,/g, ".")))
        .filter((value) => Number.isFinite(value));
      const numericMin = numericValues.length ? Math.min(...numericValues) : 0;
      const numericMax = numericValues.length ? Math.max(...numericValues) : 1;
      const numericRange = Math.max(numericMax - numericMin, 1);
      const sampleValues = nonEmptyValues.slice(0, 5);

      return {
        id: `${columnIndex}-${label}`,
        label,
        type,
        typeMeta: TYPE_META[type] || TYPE_META.unknown,
        uniqueCount,
        missingCount,
        missingRate: objects.length ? missingCount / objects.length : 0,
        sampleValues,
        numericMin,
        numericMax,
        numericRange,
        distribution: buildDistribution({
          type,
          sampleValues,
          numericMin,
          numericRange,
        }),
        seed: hashString(`${fileName}-${label}`),
      };
    });

    const nodes = buildPreviewNodes(columns);

    return {
      fileName,
      kind: "json",
      rowCount: objects.length,
      columnCount: columns.length,
      columns: nodes,
      links: buildLinks(nodes),
    };
  } catch {
    return null;
  }
}

function buildPreviewFromFile(file, text) {
  const extension = file.name.split(".").pop()?.toLowerCase();
  const trimmed = text.trim();

  if (extension === "json" || trimmed.startsWith("[") || trimmed.startsWith("{")) {
    return parseJsonPreview(file.name, text);
  }

  if (extension === "csv" || text.includes(",") || text.includes(";")) {
    return parseDelimitedPreview(file.name, text.replace(/;/g, ","));
  }

  return {
    fileName: file.name,
    kind: "unknown",
    rowCount: 0,
    columnCount: 1,
    columns: buildPreviewNodes([
      {
        id: "0-dataset",
        label: file.name,
        type: "unknown",
        typeMeta: TYPE_META.unknown,
        uniqueCount: 0,
        missingCount: 0,
        missingRate: 0,
        sampleValues: [],
        numericMin: 0,
        numericMax: 0,
        numericRange: 1,
        distribution: [36, 48, 60, 72, 84],
        seed: hashString(file.name),
      },
    ]),
    links: [],
  };
}

function formatCompactCount(count) {
  return count < 10 ? `0${count}` : String(count);
}

function buildTypeLabel(preview) {
  if (!preview) return "Aucun dataset chargé";
  return `${preview.columnCount} colonne${preview.columnCount > 1 ? "s" : ""} / ${preview.rowCount} ligne${preview.rowCount > 1 ? "s" : ""}`;
}

export function HomePage() {
  const { token, user } = useAuth();
  const [activeTab, setActiveTab] = useState("home");
  const [reports, setReports] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [preview, setPreview] = useState(null);
  const [selectedColumnId, setSelectedColumnId] = useState(null);
  const [cloudRotation, setCloudRotation] = useState({ x: -16, y: 18 });
  const uploadInputRef = useRef(null);
  const cloudDragRef = useRef(null);

  const visibleTabs = TABS.filter((tab) => !tab.adminOnly || user?.role === "ADMIN");
  const activeLibraryTab = useMemo(() => visibleTabs.find((tab) => tab.key === activeTab && tab.fetcher), [activeTab, visibleTabs]);

  const selectedColumn = preview?.columns.find((column) => column.id === selectedColumnId) || preview?.columns[0] || null;
  const selectedTypeMeta = selectedColumn?.typeMeta || TYPE_META.unknown;
  const reportStats = useMemo(() => ({ total: reports.length }), [reports]);
  const load = useCallback(
    async (tabKey) => {
      const tab = TABS.find((candidate) => candidate.key === tabKey);
      if (!tab || !tab.fetcher) {
        return;
      }

      setIsLoading(true);
      setLoadError(null);
      try {
        const data = await tab.fetcher(token);
        setReports(data || []);
      } catch (err) {
        setLoadError(err.message || "Impossible de charger les rapports.");
      } finally {
        setIsLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    if (activeLibraryTab) {
      load(activeTab);
    }
  }, [activeTab, activeLibraryTab, load]);

  const handleFile = useCallback(
    async (file) => {
      if (!file || isUploading) return;

      setIsUploading(true);
      setUploadError(null);

      try {
        const text = await file.text();
        const nextPreview = buildPreviewFromFile(file, text);
        setPreview(nextPreview);
        setSelectedColumnId(nextPreview?.columns?.[0]?.id || null);

        await api.uploadReport(file, token);
      } catch (err) {
        setUploadError(err.message || "L'import a échoué. Réessayez avec un autre fichier.");
      } finally {
        setIsUploading(false);
        setIsDragActive(false);
        if (uploadInputRef.current) {
          uploadInputRef.current.value = "";
        }
      }
    },
    [isUploading, token]
  );

  const openFilePicker = () => {
    uploadInputRef.current?.click();
  };

  const handlePickerChange = (event) => {
    handleFile(event.target.files?.[0]);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    if (!isUploading) setIsDragActive(true);
  };

  const handleDragLeave = () => {
    setIsDragActive(false);
  };

  const handleCloudPointerDown = useCallback(
    (event) => {
      if (!preview) return;

      cloudDragRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        baseX: cloudRotation.x,
        baseY: cloudRotation.y,
      };

      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [cloudRotation.x, cloudRotation.y, preview]
  );

  const handleCloudPointerMove = useCallback((event) => {
    const drag = cloudDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - drag.startX;
    const deltaY = event.clientY - drag.startY;

    setCloudRotation({
      x: drag.baseX + deltaX * 0.22,
      y: Math.max(-32, Math.min(28, drag.baseY - deltaY * 0.18)),
    });
  }, []);

  const handleCloudPointerUp = useCallback((event) => {
    const drag = cloudDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    cloudDragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }, []);

  const handleDrop = (event) => {
    event.preventDefault();
    if (isUploading) return;
    setIsDragActive(false);
    handleFile(event.dataTransfer.files?.[0]);
  };

  const emptyCopy = {
    mine: {
      title: "Aucun rapport pour l'instant",
      description: "Importez un premier dataset pour remplir votre bibliothèque.",
    },
    shared: {
      title: "Rien de partagé avec vous",
      description: "Quand quelqu'un partage un rapport avec votre email, il apparaît ici.",
    },
    all: {
      title: "Aucun rapport sur la plateforme",
      description: "Dès qu'un utilisateur importe un dataset, il apparaît ici pour l'administration.",
    },
  }[activeTab];

  const metaText = buildTypeLabel(preview);
  const stageTitle = preview ? preview.fileName : "Déposez un CSV pour voir la 3D du dataset";
  const stageHint = preview
    ? `${preview.columnCount} colonne${preview.columnCount > 1 ? "s" : ""} détectée${preview.columnCount > 1 ? "s" : ""}`
    : "HOME uniquement : le dropzone devient la scène du dataset.";
  const nodeCount = preview?.columns?.length || 0;

  return (
    <div className="dashboard-page">
      <TopNav />

      <main className={`container dashboard-main ${activeTab === "home" ? "is-home" : "is-library"}`}>
        <section className="dashboard-hero-nav" aria-label="Navigation du dashboard">
          <button
            type="button"
            className={`dashboard-hero-nav-item ${activeTab === "home" ? "is-active" : ""}`}
            onClick={() => setActiveTab("home")}
          >
            <span className="dashboard-nav-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
                <path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1v-7.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
              </svg>
            </span>
            Home
          </button>
          <button
            type="button"
            className={`dashboard-hero-nav-item ${activeTab === "mine" ? "is-active" : ""}`}
            onClick={() => setActiveTab("mine")}
          >
            <span className="dashboard-nav-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
                <path d="M4 8.5h16M4 12h16M4 15.5h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </span>
            Mes Rapports
          </button>
          <button
            type="button"
            className={`dashboard-hero-nav-item ${activeTab === "shared" ? "is-active" : ""}`}
            onClick={() => setActiveTab("shared")}
          >
            <span className="dashboard-nav-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
                <path d="M15 7a3 3 0 1 1 0 6m-6-3a3 3 0 1 1 0-6m0 12a3 3 0 1 1 0-6m6 3a3 3 0 1 1 0 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            Partagés avec moi
          </button>
        </section>

        {activeTab === "home" ? (
          <section className="dashboard-home-shell">
            <section
              className={`dashboard-dropzone card ${isDragActive ? "is-dragging" : ""} ${preview ? "has-preview" : ""}`}
              role={preview ? undefined : "button"}
              tabIndex={preview ? undefined : 0}
              onClick={preview ? undefined : openFilePicker}
              onKeyDown={
                preview
                  ? undefined
                  : (event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        openFilePicker();
                      }
                    }
              }
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <input
                ref={uploadInputRef}
                type="file"
                accept=".csv,.xlsx,.xls,.json"
                className="visually-hidden"
                onChange={handlePickerChange}
                disabled={isUploading}
              />

              <div className="dashboard-dropzone-head">
                <div>
                  <p className="eyebrow dashboard-kicker">Drop zone</p>
                  <h1 className="dashboard-title">
                    {preview ? preview.fileName : ""}
                  </h1>
                </div>
                <div className="dashboard-dropzone-mini">
                  {preview ? (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={(event) => {
                        event.stopPropagation();
                        openFilePicker();
                      }}
                    >
                      + Dataset
                    </button>
                  ) : (
                    <strong></strong>
                  )}
                </div>
              </div>

              {preview ? (
                <div className="dashboard-preview-layout">
                  <div
                    className="dashboard-cloud-stage has-preview"
                    onPointerDown={handleCloudPointerDown}
                    onPointerMove={handleCloudPointerMove}
                    onPointerUp={handleCloudPointerUp}
                    onPointerCancel={handleCloudPointerUp}
                    onPointerLeave={handleCloudPointerUp}
                  >

                    <div
                      className="dashboard-cloud-orbit"
                      aria-hidden="true"
                      style={{
                        ["--cloud-rot-x"]: `${cloudRotation.y}deg`,
                        ["--cloud-rot-y"]: `${cloudRotation.x}deg`,
                      }}
                    >
                      <div className="dashboard-cloud-mist dashboard-cloud-mist-a" />
                      <div className="dashboard-cloud-mist dashboard-cloud-mist-b" />
                      {preview.columns.map((column, index) => (
                        <button
                          key={column.id}
                          type="button"
                          className={`dashboard-cloud-star ${column.typeMeta.className} ${selectedColumnId === column.id ? "is-active" : ""}`}
                          style={{
                            left: `${column.x}%`,
                            top: `${column.y}%`,
                            transform: `translate(-50%, -50%) translateZ(${column.z}px)`,
                            ["--star-delay"]: `${column.pulseDelay}s`,
                            ["--star-size"]: `${30 + (index % 5) * 6}px`,
                          }}
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedColumnId(column.id);
                          }}
                          onFocus={() => setSelectedColumnId(column.id)}
                          aria-label={column.label}
                        >
                          <span className="dashboard-cloud-star-core" aria-hidden="true" />
                          <span className="dashboard-cloud-star-glow" aria-hidden="true" />
                          <span className="dashboard-cloud-star-tag" aria-hidden="true">
                            {column.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <aside className="dashboard-preview-panel">
                    <div className="dashboard-inspector">
                      <div>
                        <span className="eyebrow">Dataset</span>
                        <strong>{stageTitle}</strong>
                      </div>
                      <div>
                        <span className="eyebrow">Lecture</span>
                        <strong>{metaText}</strong>
                      </div>
                      <div>
                        <span className="eyebrow">Nœuds</span>
                        <strong>{formatCompactCount(nodeCount)}</strong>
                      </div>
                      <div className="dashboard-inspector-panel">
                        {selectedColumn ? (
                          <>
                            <div className="dashboard-inspector-head">
                              <div>
                                <span className="eyebrow">Colonne sélectionnée</span>
                                <h2>{selectedColumn.label}</h2>
                              </div>
                              <span className={`dashboard-inspector-pill ${selectedColumn.typeMeta.className}`}>
                                {selectedColumn.typeMeta.label}
                              </span>
                            </div>
                            <div className="dashboard-inspector-grid">
                              <article>
                                <strong>{selectedColumn.uniqueCount}</strong>
                                <span>valeurs uniques</span>
                              </article>
                              <article>
                                <strong>{Math.round(selectedColumn.missingRate * 100)}%</strong>
                                <span>manquantes</span>
                              </article>
                              <article>
                                <strong>{selectedColumn.sampleValues[0] || "—"}</strong>
                                <span>aperçu</span>
                              </article>
                            </div>
                            <div className="dashboard-inspector-bars" aria-hidden="true">
                              {selectedColumn.distribution.map((bar, index) => (
                                <span key={`${selectedColumn.id}-${index}`} style={{ height: `${bar}%` }} />
                              ))}
                            </div>
                            <div className="dashboard-inspector-samples">
                              {selectedColumn.sampleValues.slice(0, 4).map((value) => (
                                <span key={value}>{value}</span>
                              ))}
                            </div>
                          </>
                        ) : (
                          <p className="dashboard-inspector-empty">
                            Clique une bulle pour ouvrir la colonne et voir les détails ici.
                          </p>
                        )}
                      </div>
                    </div>
                  </aside>
                </div>
              ) : (
                <div className="dashboard-cloud-stage is-empty">
                  <div className="dashboard-dropzone-empty">
                    <div className="dashboard-dropzone-copy">
                      <p>Glisse un CSV, JSON ou Excel.</p>
                      <span>{isUploading ? "Analyse du fichier en cours..." : ""}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="dashboard-dropzone-footer">
                <span>{isUploading ? "Import en cours" : uploadError || ""}</span>
              </div>
            </section>
          </section>
        ) : (
          <section className={`dashboard-library card accent-${activeTab}`}>
            <div className="dashboard-library-head">
              <div>
                <p className="eyebrow">Bibliothèque</p>
                <h1 className="dashboard-library-title">{activeTab === "mine" ? "Mes rapports" : activeTab === "shared" ? "Partagés avec moi" : "Tous les rapports"}</h1>
              </div>
              <div className="dashboard-library-count">
                <strong>{formatCompactCount(reportStats.total)}</strong>
              </div>
            </div>

            {isLoading && (
              <div className="dashboard-grid dashboard-grid-loading">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="skeleton" style={{ height: 112 }} />
                ))}
              </div>
            )}

            {!isLoading && loadError && (
              <div className="dashboard-empty dashboard-library-empty">
                <EmptyState title="Erreur de chargement" description={loadError} />
              </div>
            )}

            {!isLoading && !loadError && reports.length === 0 && (
              <div className="dashboard-empty dashboard-library-empty">
                <EmptyState
                  title={emptyCopy.title}
                  description={emptyCopy.description}
                  action={
                    activeTab === "mine" ? (
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setActiveTab("home")}>
                        Retour au dropzone
                      </button>
                    ) : null
                  }
                />
              </div>
            )}

            {!isLoading && !loadError && reports.length > 0 && (
              <div className="dashboard-grid dashboard-grid-scroll">
                {reports.map((report) => (
                  <ReportCard key={report.id} report={report} sharedBadge={activeTab === "shared"} />
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}