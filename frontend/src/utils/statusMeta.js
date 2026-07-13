export const STATUS_META = {
  PENDING: { label: "En attente", badgeClass: "badge-pending" },
  ANALYZING: { label: "En analyse", badgeClass: "badge-analyzing" },
  READY: { label: "Prêt", badgeClass: "badge-ready" },
  FAILED: { label: "Échec", badgeClass: "badge-failed" },
};

export function getStatusMeta(status) {
  return STATUS_META[status] || { label: status || "Inconnu", badgeClass: "badge-pending" };
}
