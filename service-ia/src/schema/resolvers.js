import GraphQLJSON from "graphql-type-json";
import prisma from "../config/prisma.js";
import { fetchStats } from "../services/statsClient.js";
import { explainStats } from "../services/geminiClient.js";
import { buildChartConfig } from "../services/chartBuilder.js";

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
      const chartConfig = buildChartConfig(stats);

      try {
        const explanation = await explainStats(stats);

        const generated = await prisma.generatedReport.upsert({
          where: { reportId },
          update: { status: "READY", stats, explanation, chartConfig },
          create: { reportId, status: "READY", stats, explanation, chartConfig },
        });

        return toReport(generated, reportId);
      } catch (err) {
        console.warn(
          `[service-ia] Échec de génération pour le rapport ${reportId} :`,
          err.message
        );

        const generated = await prisma.generatedReport.upsert({
          where: { reportId },
          update: { status: "FAILED", stats, explanation: FALLBACK_EXPLANATION, chartConfig },
          create: { reportId, status: "FAILED", stats, explanation: FALLBACK_EXPLANATION, chartConfig },
        });

        return toReport(generated, reportId);
      }
    },
  },
};
