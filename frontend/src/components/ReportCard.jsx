import { Link } from "react-router-dom";
import { StatusBadge } from "./StatusBadge.jsx";
import { formatDate } from "../utils/formatDate.js";

const EXT_ICONS = {
  csv: "CSV",
  xlsx: "XLS",
  xls: "XLS",
  json: "JSON",
};

function extensionOf(filename = "") {
  const parts = filename.split(".");
  return parts.length > 1 ? parts.at(-1).toLowerCase() : "";
}

export function ReportCard({ report, onHover, sharedBadge = false }) {
  const ext = extensionOf(report.filename);
  const tag = EXT_ICONS[ext] || "FILE";

  return (
    <Link
      to={`/reports/${report.id}`}
      className="report-card card"
      onMouseEnter={onHover}
      onFocus={onHover}
    >
      <div className="report-card-top">
        <div className="report-card-tags">
          <span className="report-card-ext">{tag}</span>
          {sharedBadge && <span className="report-card-shared">Partagé</span>}
        </div>
        <StatusBadge status={report.status} />
      </div>
      <div className="report-card-visual" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
      <p className="report-card-name" title={report.filename}>
        {report.filename}
      </p>
      <div className="report-card-footer">
        <p className="report-card-date eyebrow">Importé le {formatDate(report.createdAt)}</p>
        <span className="report-card-link">Ouvrir</span>
      </div>
    </Link>
  );
}
