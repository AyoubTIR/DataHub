import GraphQLJSON from "graphql-type-json";
import prisma from "../config/prisma.js";

export const resolvers = {
  JSON: GraphQLJSON,

  Query: {
    health: () => "ok",

    report: async (_, { id }) => {
      const generated = await prisma.generatedReport.findUnique({
        where: { reportId: id },
      });

      if (!generated) {
        return {
          id,
          status: "PENDING",
          stats: null,
          explanation: null,
          charts: null,
        };
      }

      return {
        id: generated.reportId,
        status: "READY",
        stats: generated.stats,
        explanation: generated.explanation,
        charts: generated.chartConfig,
      };
    },
  },

  Mutation: {
    generateExplanation: (_, { reportId }) => ({
      id: reportId,
      status: "READY",
      stats: { fake: true },
      explanation: "Explication de test",
      charts: {},
    }),
  },
};
