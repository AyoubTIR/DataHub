# DataDetective AI — Brief projet

Module : API and Web Services — Projet final

## Concept

Plateforme qui analyse automatiquement des datasets (CSV, Excel, JSON) : détection des valeurs manquantes, doublons, distributions, corrélations et anomalies statistiques (z-score / IQR, sans IA pour les calculs). Un microservice IA prend ensuite ces résultats et génère une explication en langage naturel + un rapport interactif avec graphiques.

## Architecture

**Frontend** — React. Upload de fichier, dashboard d'analyse, graphiques interactifs, écran de login, page "Accès refusé".

**Backend principal (API Gateway)** — Express, REST. Gère l'authentification Google + JWT, le RBAC (rôle global + autorisation par rapport), le routage vers les microservices, et expose l'API publique sécurisée. Possède la base PostgreSQL : utilisateurs, fichiers, métadonnées des rapports, partages.

**Microservice 1 — Analyse** — REST. Calcule les stats sur le dataset envoyé : valeurs manquantes, doublons, distributions, corrélations (Pearson), anomalies (z-score / IQR). Stateless, pas de base dédiée.

**Microservice 2 — IA** — GraphQL. Appelle Analyse en RPC pour récupérer les stats brutes, envoie un prompt à Gemini (free tier) pour générer l'explication en langage naturel, stocke le rapport généré dans PostgreSQL (base dédiée à service-ia). Requêtes profondes façon dashboard : "mon rapport + stats + explication + graphiques" en un seul appel.

**Bases de données** — PostgreSQL, deux bases distinctes : une pour le Gateway (users, fichiers, rapports, partages), une pour service-ia (rapports générés par l'IA). Chaque microservice garde ses propres données.

**Paradigmes API** — REST (Gateway + Analyse) et GraphQL (IA), plus RPC interne pour l'appel IA → Analyse.

## Authentification & RBAC

- Login Google, JWT émis par le Gateway.
- Rôle global sur l'utilisateur : `user` ou `admin` (admin voit tous les rapports, jamais auto-attribuable).
- Autorisation par rapport : `owner` (créateur, accès complet) ou `viewer` (accès en lecture, via partage).
- Partage par email sans envoi réel : le owner tape l'email du destinataire, une entrée "partage en attente" est créée. Au prochain login Google de cette personne, le Gateway réconcilie automatiquement les partages en attente pour son email.
- Redirection non connecté → page de login. Connecté mais non autorisé sur un rapport → page "Accès refusé" (pas la page de login).

## API as a Service

Endpoint public sécurisé par JWT (`Authorization: Bearer <token>`). Démo Postman prévue : un appel avec token valide (200) et un appel sans token (401, accès refusé).

## Bonus

Intégration Gemini (free tier) pour la génération d'explications en langage naturel. Prévoir une réponse pré-générée en secours en cas de lenteur/panne de l'API le jour de la démo.

## Plan sur 3 jours

**Jour 1 — socle en parallèle**
- Personne A : Gateway (OAuth Google, JWT, middleware RBAC, tables users/reports/shares)
- Personne B : microservice Analyse (calculs stats sur un CSV de test)
- Personne C : microservice IA (connexion API Gemini, schéma GraphQL de base)
- Fin de journée : `docker-compose` qui lance les 3 services

**Jour 2 — connexion des morceaux**
- Upload réel branché sur le Gateway
- Appel RPC Analyse → IA
- Partage de rapport par email + réconciliation au login
- Frontend : login, upload, vue d'un rapport avec stats + explication IA

**Jour 3 — finitions et démo**
- Page "Accès refusé", redirections
- Endpoint API externe + collection Postman (avec/sans JWT)
- Répétition complète des 12 minutes, chacun sachant présenter son bout
