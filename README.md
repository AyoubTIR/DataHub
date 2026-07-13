# DataDetective AI

Plateforme d'analyse de datasets (CSV/Excel/JSON) : détection de valeurs manquantes, doublons, distributions, corrélations et anomalies, puis génération d'une explication en langage naturel par IA.

Voir `DataDetective_AI_brief_projet.md` (architecture détaillée, RBAC) et `DataDetective_AI_plan_de_travail.md` (checklist de développement par phase).

## Structure du repo

```
frontend/          React (Vite) — dashboard, upload, graphiques
gateway/            Express, REST — auth Google/JWT, RBAC, routage vers les microservices, base db-gateway
service-analyse/    Express, REST, stateless — calcul des stats sur les datasets
service-ia/         Express + Apollo Server, GraphQL — explication en langage naturel (Gemini), base db-ia
```

Chaque backend a son propre `package.json`, son propre `Dockerfile` et son propre `.env` (voir `.env.example` dans chaque dossier).

## Démarrer le projet

1. Copier les `.env.example` en `.env` dans chaque dossier de service si ce n'est pas déjà fait (`gateway/`, `service-analyse/`, `service-ia/`, `frontend/`), et compléter les valeurs manquantes (ex: `GEMINI_API_KEY`).
2. Lancer tous les services :

```bash
docker-compose up
```

- Frontend : http://localhost:5173
- Gateway (REST) : http://localhost:4000
- Service Analyse (REST) : http://localhost:4001
- Service IA (GraphQL) : http://localhost:4002/graphql
- PostgreSQL gateway : localhost:5432
- PostgreSQL service-ia : localhost:5433

Chaque service expose un endpoint `/health` pour vérifier qu'il tourne.

## Bases de données

Chaque microservice a sa propre base PostgreSQL (`db-gateway`, `db-ia`), lancée en local via Docker avec un volume persistant — pas de base partagée entre collaborateurs, chacun a ses propres données de dev.
