import { getStatusMeta } from "../utils/statusMeta.js";

export function StatusBadge({ status }) {
  const meta = getStatusMeta(status);
  return (
    <span className={`badge ${meta.badgeClass}`}>
      <span className="badge-dot" />
      {meta.label}
    </span>
  );
}
