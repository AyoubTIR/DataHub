import express from "express";
import cors from "cors";
import { json } from "body-parser";
import "dotenv/config";
import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@as-integrations/express4";
import { typeDefs } from "./schema/typeDefs.js";
import { resolvers } from "./schema/resolvers.js";

const PORT = process.env.PORT || 4002;

const app = express();
app.use(cors());

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "service-ia" });
});

const apolloServer = new ApolloServer({ typeDefs, resolvers });
await apolloServer.start();

app.use("/graphql", json(), expressMiddleware(apolloServer));

app.listen(PORT, () => {
  console.log(`service-ia listening on port ${PORT} (GraphQL at /graphql)`);
});
