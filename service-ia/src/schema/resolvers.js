import GraphQLJSON from "graphql-type-json";

export const resolvers = {
  JSON: GraphQLJSON,

  Query: {
    health: () => "ok",

    report: (_, { id }) => ({
      id,
      status: "READY",
      stats: { fake: true },
      explanation: "Explication de test",
      charts: {},
    }),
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
