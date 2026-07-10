# DataDetective AI — Plan de travail détaillé

## Phase 0 — Setup du repo

- [ ] Créer le repo (mono-repo avec 4 dossiers : `frontend`, `gateway`, `service-analyse`, `service-ia`)
- [ ] Initialiser chaque projet Node (`npm init`, Express pour les 3 backends, Vite + React pour le frontend)
- [ ] Écrire un `docker-compose.yml` qui lance PostgreSQL (deux bases : `db_gateway` et `db_ia`), les 3 backends et le frontend
- [ ] Créer les fichiers `.env.example` pour chaque service (variables : `DB_URL`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, `GEMINI_API_KEY`, etc.)
- [ ] Vérifier que `docker-compose up` démarre tout sans erreur, même vide

## Phase 1 — Bases de données

- [ ] Modéliser le schéma PostgreSQL : `users` (id, email, role), `reports` (id, owner_id, filename, status, created_at), `report_shares` (report_id, email, status, role)
- [ ] Mettre en place l'ORM côté Gateway (Prisma ou Sequelize) et lancer la migration initiale
- [ ] Modéliser la table PostgreSQL `generated_reports` dans la base dédiée à service-ia (report_id, stats en `jsonb`, explication_ia, chart_config en `jsonb`, version)
- [ ] Mettre en place l'ORM (Prisma ou Sequelize) côté service-ia, connecté à sa propre base Postgres
- [ ] Créer un compte admin en seed (jamais via l'app, directement en base)

## Phase 2 — Gateway (backend principal)

- [ ] Mettre en place le login Google OAuth (`google-auth-library` ou Passport) : vérifier le `id_token`, créer ou récupérer l'utilisateur en base
- [ ] Générer et signer le JWT après login réussi (`jsonwebtoken`), avec le rôle inclus dans le payload
- [ ] Écrire le middleware de vérification du JWT (`Authorization: Bearer <token>`)
- [ ] Écrire le middleware RBAC global (vérifie `role === 'admin'`)
- [ ] Écrire la fonction d'autorisation par ressource (owner du rapport / partagé en lecture / admin / sinon 403)
- [ ] Implémenter l'endpoint d'upload de fichier (multer), création de l'entrée `reports` en base avec `owner_id`
- [ ] Implémenter les endpoints CRUD sur les rapports (liste des miens, liste des partagés, suppression par le owner)
- [ ] Implémenter l'endpoint de partage (POST email + report_id → entrée `report_shares` en attente)
- [ ] Implémenter la réconciliation des partages en attente au moment du login (chercher les shares par email, les activer)
- [ ] Implémenter l'appel au microservice Analyse après upload (déclenche le calcul de stats)
- [ ] Implémenter l'endpoint public "API as a service" (JWT requis, retourne les stats d'un rapport)
- [ ] Gérer les réponses d'erreur (401 non authentifié, 403 non autorisé)

## Phase 3 — Microservice Analyse (REST)

- [ ] Mettre en place le parsing de fichiers : CSV (papaparse ou fast-csv), Excel (xlsx), JSON natif
- [ ] Détecter le type de chaque colonne (numérique, catégoriel, date, texte)
- [ ] Calculer le pourcentage de valeurs manquantes par colonne
- [ ] Détecter les doublons de lignes
- [ ] Calculer les distributions (histogrammes pour le numérique, fréquences pour le catégoriel)
- [ ] Calculer la matrice de corrélation (Pearson) entre colonnes numériques
- [ ] Implémenter la détection d'anomalies (z-score, seuil 2.5, ou bornes IQR selon la distribution)
- [ ] Exposer un endpoint REST qui prend un fichier ou une référence de fichier et retourne le JSON de stats complet
- [ ] Tester sur 2-3 CSV de tailles et formes différentes

## Phase 4 — Microservice IA (GraphQL)

- [ ] Initialiser Apollo Server
- [ ] Écrire le schéma GraphQL : types `Report`, `Stats`, `Explanation`, `Chart`
- [ ] Écrire la query `report(id)` qui retourne rapport + stats + explication + graphiques en un seul appel
- [ ] Écrire la mutation `generateExplanation(reportId)`
- [ ] Implémenter l'appel RPC vers le microservice Analyse pour récupérer les stats brutes
- [ ] Construire le prompt à partir des stats et appeler l'API Gemini
- [ ] Générer une config de graphique adaptée par colonne (histogramme si numérique, courbe si date, camembert si catégoriel à faible cardinalité)
- [ ] Stocker le résultat (stats + explication + charts) dans PostgreSQL (base dédiée à service-ia)
- [ ] Préparer une explication pré-générée de secours en cas d'échec ou de lenteur de l'API IA
- [ ] Tester la query complète dans Apollo Sandbox

## Phase 5 — Connexion RPC

- [ ] Définir le format d'appel interne (JSON-RPC léger : `{method, params}`) entre IA et Analyse
- [ ] Implémenter le endpoint receveur côté Analyse
- [ ] Implémenter le client d'appel côté IA
- [ ] Tester le flux complet : upload → Gateway → Analyse (calcul) → IA (RPC vers Analyse + appel Gemini) → rapport stocké en PostgreSQL

## Phase 6 — Frontend

- [ ] Écran de login avec bouton Google
- [ ] Stockage du JWT en mémoire (contexte React), attaché à chaque appel API
- [ ] Page dashboard : liste des rapports (les miens + ceux partagés avec moi)
- [ ] Écran d'upload (drag & drop CSV/Excel/JSON)
- [ ] Page de détail d'un rapport : stats, graphiques interactifs, explication IA
- [ ] Modale de partage (saisie d'un email)
- [ ] Page "Accès refusé" (distincte de la page de login)
- [ ] Routes protégées : redirection vers login si non connecté

## Phase 7 — Auth & RBAC bout en bout

- [ ] Tester le login complet (Google → JWT → accès au dashboard)
- [ ] Tester l'accès à un rapport dont on n'est ni owner ni viewer → page "Accès refusé"
- [ ] Tester le partage : compte A partage avec l'email du compte B, compte B se connecte, voit le rapport apparaître
- [ ] Tester l'accès admin (voit tous les rapports)
- [ ] Tester la redirection non-connecté → login sur une route protégée

## Phase 8 — API as a Service

- [ ] Finaliser l'endpoint public JWT-protected
- [ ] Créer la collection Postman : une requête avec JWT valide (200), une sans JWT (401)
- [ ] Documenter rapidement l'endpoint (format de requête/réponse)

## Phase 9 — Tests & polish

- [ ] Tester le flux complet sur un vrai fichier (upload → analyse → explication IA → affichage)
- [ ] Gérer les cas limites (fichier vide, format non supporté, fichier trop gros)
- [ ] Vérifier l'affichage des graphiques sur différents types de données
- [ ] Petit passage de style/UI sur le frontend

## Phase 10 — Préparation de la démo

- [ ] Écrire le script de démo (ordre des fonctionnalités à montrer en 12 minutes)
- [ ] Préparer le jeu de données de démo (propre + un avec anomalies visibles)
- [ ] Vérifier le plan de secours si l'API Gemini répond mal le jour J
- [ ] Répétition complète chronométrée
