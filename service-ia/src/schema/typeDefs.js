export const typeDefs = `#graphql
  scalar JSON

  enum ReportStatus {
    PENDING
    ANALYZING
    READY
    FAILED
  }

  type Report {
    id: ID!
    status: ReportStatus!
    stats: JSON
    explanation: String
    charts: JSON
  }

  type Query {
    health: String!
    report(id: ID!): Report
  }

  type Mutation {
    generateExplanation(reportId: ID!): Report
  }
`;