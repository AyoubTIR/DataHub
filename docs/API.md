# API publique — DataDetective AI

API as a Service exposée par le Gateway. Elle permet à un client externe (script,
autre application, Postman) de récupérer les résultats d'analyse d'un dataset.

**Base URL (dev)** : `http://localhost:4000`

---

## Authentification

Toutes les routes exigent un JWT, émis par le Gateway après un login Google.

```
Authorization: Bearer <token>
```

Le JWT contient l'identifiant de l'utilisateur, son email et son rôle global. Il
est signé en HS256 avec `JWT_SECRET` et expire au bout de 12h.

**Comment obtenir un token** : se connecter sur `http://localhost:5173`, cliquer sur
son avatar → « Copier mon token API ».

Les autorisations sont **les mêmes que dans l'interface web** : un client externe ne
voit que ce que son utilisateur verrait dans le navigateur. Il n'y a pas de porte
dérobée, pas de clé d'API séparée avec des droits élargis.

---

## Codes de réponse

| Code | Signification |
|---|---|
| `200` | Succès |
| `401` | Token absent, invalide ou expiré → *le client doit se (re)connecter* |
| `403` | Token valide, mais l'utilisateur n'a aucun droit sur ce rapport |
| `404` | Rapport inexistant |
| `429` | Plus de 60 requêtes par minute |
| `500` | Erreur interne |

La distinction **401 / 403** est structurante : le premier dit « je ne sais pas qui
tu es », le second « je sais qui tu es, mais tu n'as pas le droit ». Côté interface
web, le 401 renvoie vers la page de login et le 403 vers la page « Accès refusé ».

Toutes les erreurs suivent la même forme :

```json
{
  "error": "forbidden",
  "message": "Vous n'avez pas accès à ce rapport."
}
```

---

## `GET /api/public/reports`

Liste les rapports auxquels l'appelant a accès : ceux dont il est propriétaire,
ceux qui lui ont été partagés — et tous les rapports de la plateforme s'il est
administrateur.

**Requête**
```bash
curl -H "Authorization: Bearer <token>" \
     http://localhost:4000/api/public/reports
```

**Réponse `200`**
```json
{
  "count": 2,
  "reports": [
    {
      "id": "d9c32162-9bac-4648-b9ec-d67b16860320",
      "filename": "Iris.csv",
      "status": "READY",
      "createdAt": "2026-07-12T18:08:55.012Z",
      "accessRole": "owner"
    },
    {
      "id": "7f1e0a44-2b6c-4d19-9a03-5c8e1f2b7d40",
      "filename": "ventes-2025.xlsx",
      "status": "READY",
      "createdAt": "2026-07-11T09:22:03.771Z",
      "accessRole": "viewer"
    }
  ]
}
```

`accessRole` vaut `owner`, `viewer` (accès obtenu par partage) ou `admin`.

`status` suit le cycle de vie du rapport : `PENDING` → `ANALYZING` → `READY`, ou
`FAILED` si l'analyse n'a pas abouti.

---

## `GET /api/public/reports/:id/stats`

Le rapport complet en **un seul appel** : métadonnées, statistiques, explication en
langage naturel, et configuration des graphiques.

**Requête**
```bash
curl -H "Authorization: Bearer <token>" \
     http://localhost:4000/api/public/reports/d9c32162-.../stats
```

**Réponse `200`**
```json
{
  "id": "d9c32162-9bac-4648-b9ec-d67b16860320",
  "filename": "Iris.csv",
  "status": "READY",
  "accessRole": "owner",
  "createdAt": "2026-07-12T18:08:55.012Z",
  "stats": {
    "format": "csv",
    "rowCount": 150,
    "columnCount": 5,
    "columns": [
      {
        "name": "sepal_length",
        "type": "numeric",
        "missingCount": 0,
        "missingRate": 0,
        "mean": 5.84,
        "outliers": { "method": "zscore", "count": 0 }
      }
    ],
    "duplicates": { "count": 3, "rate": 0.02 },
    "correlations": { "sepal_length": { "petal_length": 0.87 } },
    "generatedAt": "2026-07-12T18:08:57.400Z"
  },
  "explanation": "Le jeu de données compte 150 lignes et 5 colonnes...",
  "charts": {
    "charts": [
      { "type": "histogram", "column": "sepal_length", "bins": [] }
    ]
  },
  "meta": {
    "statsSource": "gateway",
    "explanationAvailable": true
  }
}
```

### Dégradation si l'analyse n'est pas prête

```json
{
  "id": "...",
  "status": "ANALYZING",
  "stats": null,
  "explanation": null,
  "charts": null,
  "message": "L'analyse est en cours. Réessayez dans quelques secondes."
}
```

### Dégradation si le microservice IA est indisponible

Les statistiques sont **quand même renvoyées** — elles viennent du Gateway, qui les
a persistées à l'upload. Seuls `explanation` et `charts` valent `null`, et
`meta.explanationAvailable` passe à `false`.

C'est un choix de conception : la panne d'un service optionnel ne doit pas rendre
l'API inutilisable.

---

## Limitation de débit

60 requêtes par minute et par utilisateur. Au-delà :

```json
{
  "error": "rate_limited",
  "message": "Trop de requêtes. Réessayez dans 42 seconde(s)."
}
```
Avec un en-tête `Retry-After` en secondes.

Le compteur est en mémoire dans le processus du Gateway. En production, avec
plusieurs instances, il faudrait le déporter dans Redis.

---

## Collection Postman

`postman/DataDetective-API-publique.postman_collection.json`

À importer dans Postman (*Import* → glisser le fichier). Renseigner la variable de
collection `jwt`, puis lancer la collection : les assertions vérifient
automatiquement les codes 200, 401 et 403.
