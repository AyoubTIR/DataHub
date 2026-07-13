import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { api, ApiError } from "../services/api.js";
import { TopNav } from "../components/TopNav.jsx";
import { StatusBadge } from "../components/StatusBadge.jsx";
import { ShareModal } from "../components/ShareModal.jsx";
import { EmptyState } from "../components/EmptyState.jsx";
import { ChartGrid } from "../components/ChartGrid.jsx";
import { formatDateTime } from "../utils/formatDate.js";

export function ReportDetailPage() {
  const { id } = useParams();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [report, setReport] = useState(null);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setNotFound(false);
    try {
      const data = await api.getReport(id, token);
      setReport(data);

      api
        .getReportStats(id, token)
        .then(setStats)
        .catch(() => setStats(null));
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        navigate("/access-denied", { replace: true });
        return;
      }
      if (err instanceof ApiError && err.status === 404) {
        setNotFound(true);
      }
    } finally {
      setIsLoading(false);
    }
  }, [id, token, navigate]);

  useEffect(() => {
    load();
  }, [load]);

  const canManage = report?.accessRole === "owner" || report?.accessRole === "admin";

  const handleDelete = async () => {
    if (!window.confirm(`Supprimer définitivement "${report.filename}" ?`)) return;
    setIsDeleting(true);
    try {
      await api.deleteReport(id, token);
      navigate("/home", { replace: true });
    } catch {
      setIsDeleting(false);
    }
  };

  return (
    <div className="report-detail-page">
      <TopNav />

      <main className="container report-detail-main">
        <Link to="/home" className="back-link">
          ← Retour aux rapports
        </Link>

        {isLoading && <div className="skeleton" style={{ height: 200, marginTop: 20 }} />}

        {!isLoading && notFound && (
          <EmptyState title="Rapport introuvable" description="Il a peut-être été supprimé par son propriétaire." />
        )}

        {!isLoading && report && (
          <>
            <div className="report-detail-header">
              <div>
                <p className="eyebrow">
                  {report.accessRole === "owner" && "Vous êtes le propriétaire"}
                  {report.accessRole === "viewer" && "Partagé avec vous"}
                  {report.accessRole === "admin" && "Vue administrateur"}
                </p>
                <h1>{report.filename}</h1>
                <div className="report-detail-meta">
                  <StatusBadge status={report.status} />
                  <span className="eyebrow">Importé le {formatDateTime(report.createdAt)}</span>
                </div>
              </div>

              {canManage && (
                <div className="report-detail-actions">
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setIsShareOpen(true)}>
                    Partager
                  </button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={handleDelete} disabled={isDeleting}>
                    {isDeleting ? "Suppression…" : "Supprimer"}
                  </button>
                </div>
              )}
            </div>

            <div className="report-detail-stack">
              <section className="card report-panel report-panel-ai">
                <h2>Explication IA</h2>
                {stats?.explanation ? (
                  <p>{stats.explanation}</p>
                ) : (
                  <p className="report-panel-pending">
                    L'explication en langage clair générée par l'IA apparaîtra ici une fois le
                    microservice IA branché.
                  </p>
                )}
              </section>

              <section className="card report-panel report-panel-stats">
                <h2>Statistiques</h2>
                {stats?.stats ? (
                  <ChartGrid charts={stats?.charts?.charts} />
                ) : (
                  <p className="report-panel-pending">
                    Valeurs manquantes, doublons, distributions, corrélations et anomalies
                    apparaîtront ici une fois le microservice Analyse branché.
                  </p>
                )}
              </section>
            </div>
          </>
        )}
      </main>

      {isShareOpen && <ShareModal reportId={id} onClose={() => setIsShareOpen(false)} />}
    </div>
  );
}