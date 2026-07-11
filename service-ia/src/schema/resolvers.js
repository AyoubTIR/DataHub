import GraphQLJSON from "graphql-type-json";
import prisma from "../config/prisma.js";
import { fetchStats } from "../services/statsClient.js";
import { explainStats } from "../services/geminiClient.js";

const FALLBACK_EXPLANATION =
  "L'explication automatique n'a pas pu être générée pour le moment (service IA temporairement indisponible). Les statistiques brutes restent disponibles ci-dessus.";

function toReport(generated, id) {
  if (!generated) {
    return { id, status: "PENDING", stats: null, explanation: null, charts: null };
  }

  return {
    id: generated.reportId,
    status: generated.status,
    stats: generated.stats,
    explanation: generated.explanation,
    charts: generated.chartConfig,
  };
}

export const resolvers = {
  JSON: GraphQLJSON,

  Query: {
    health: () => "ok",

    report: async (_, { id }) => {
      const generated = await prisma.generatedReport.findUnique({
        where: { reportId: id },
      });

      return toReport(generated, id);
    },
  },

  Mutation: {
    generateExplanation: async (_, { reportId }) => {
      const stats = await fetchStats(reportId);

      try {
        const explanation = await explainStats(stats);

        // TODO: dériver un vrai chartConfig à partir des stats (étape séparée) ;
        // placeholder vide en attendant.
        const generated = await prisma.generatedReport.upsert({
          where: { reportId },
          update: { status: "READY", stats, explanation, chartConfig: {} },
          create: { reportId, status: "READY", stats, explanation, chartConfig: {} },
        });

        return toReport(generated, reportId);
      } catch (err) {
        console.warn(
          `[service-ia] Échec de génération pour le rapport ${reportId} :`,
          err.message
        );

        const generated = await prisma.generatedReport.upsert({
          where: { reportId },
          update: { status: "FAILED", stats, explanation: FALLBACK_EXPLANATION },
          create: { reportId, status: "FAILED", stats, explanation: FALLBACK_EXPLANATION },
        });

        return toReport(generated, reportId);
      }
    },
  },
};
