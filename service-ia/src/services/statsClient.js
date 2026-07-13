// service-analyse est stateless (n'accepte que des uploads de fichier), donc on ne
// l'appelle pas directement ici. Le gateway calcule les stats à l'upload (via
// triggerAnalysis) et les persiste sur le Report — on les relit via son endpoint
// interne, réservé aux appels service-à-service (pas de JWT).

const GATEWAY_URL = process.env.GATEWAY_URL || "http://gateway:4000";

export class StatsNotFoundError extends Error {}

export async function fetchStats(reportId) {
  const response = await fetch(`${GATEWAY_URL}/api/internal/reports/${reportId}/stats`);

  if (response.status === 404) {
    throw new StatsNotFoundError(`Rapport ${reportId} introuvable côté gateway.`);
  }

  if (!response.ok) {
    throw new Error(`Le gateway a répondu ${response.status} pour le rapport ${reportId}.`);
  }

  const body = await response.json();

  if (!body.stats) {
    throw new Error(`Aucune stat disponible pour le rapport ${reportId}.`);
  }

  return body.stats;
}
