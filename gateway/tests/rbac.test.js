import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";

import app from "../src/app.js";
import prisma from "../src/config/prisma.js";
import { verifier } from "../src/config/google.js";
import { signUserToken } from "../src/utils/jwt.js";



const PREFIX = `phase7-${Date.now()}`;
const OWNER_EMAIL = `${PREFIX}-owner@datahub.test`;
const VIEWER_EMAIL = `${PREFIX}-viewer@datahub.test`;
const STRANGER_EMAIL = `${PREFIX}-stranger@datahub.test`;
const ADMIN_EMAIL = `${PREFIX}-admin@datahub.test`;
const NEWCOMER_EMAIL = `${PREFIX}-newcomer@datahub.test`;

const realVerify = verifier.verify;

/** Simule la réponse de Google pour un email donné. */
function stubGoogleAs(email, name = "Compte de test") {
  verifier.verify = async () => ({
    email,
    name,
    email_verified: true,
  });
}

async function createUser(email, role = "USER") {
  return prisma.user.create({ data: { email, name: email, role } });
}

async function createReport(ownerId, filename = "dataset.csv") {
  return prisma.report.create({
    data: { ownerId, filename, status: "READY", stats: { rowCount: 3 } },
  });
}

let owner;
let viewer;
let stranger;
let admin;
let report;

let ownerToken;
let viewerToken;
let strangerToken;
let adminToken;

before(async () => {
  owner = await createUser(OWNER_EMAIL);
  viewer = await createUser(VIEWER_EMAIL);
  stranger = await createUser(STRANGER_EMAIL);
  admin = await createUser(ADMIN_EMAIL, "ADMIN");

  report = await createReport(owner.id);

  ownerToken = signUserToken(owner);
  viewerToken = signUserToken(viewer);
  strangerToken = signUserToken(stranger);
  adminToken = signUserToken(admin);
});

after(async () => {
  verifier.verify = realVerify;

  await prisma.reportShare.deleteMany({ where: { email: { contains: PREFIX } } });
  await prisma.report.deleteMany({ where: { owner: { email: { contains: PREFIX } } } });
  await prisma.user.deleteMany({ where: { email: { contains: PREFIX } } });

  await prisma.$disconnect();
});


// 5. Requête non authentifiée → 401 (le front redirige alors vers /login)

describe("Authentification", () => {
  it("refuse une route protégée sans token (401)", async () => {
    const res = await request(app).get("/api/reports/mine");

    assert.equal(res.status, 401);
    assert.equal(res.body.error, "unauthenticated");
  });

  it("refuse un token bidon (401)", async () => {
    const res = await request(app)
      .get("/api/reports/mine")
      .set("Authorization", "Bearer pas-un-vrai-jwt");

    assert.equal(res.status, 401);
  });

  it("refuse un en-tête mal formé, sans le schéma Bearer (401)", async () => {
    const res = await request(app)
      .get("/api/reports/mine")
      .set("Authorization", ownerToken);

    assert.equal(res.status, 401);
  });

  
  // 1. Login complet : Google → JWT → accès aux ressources
  
  it("émet un JWT exploitable après un login Google valide", async () => {
    stubGoogleAs(NEWCOMER_EMAIL, "Nouveau Venu");

    const login = await request(app)
      .post("/api/auth/google")
      .send({ idToken: "faux-id-token" });

    assert.equal(login.status, 200);
    assert.ok(login.body.token, "un JWT doit être renvoyé");
    assert.equal(login.body.user.email, NEWCOMER_EMAIL);
    assert.equal(login.body.user.role, "USER");

    
    const me = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${login.body.token}`);

    assert.equal(me.status, 200);
    assert.equal(me.body.email, NEWCOMER_EMAIL);
  });

  it("ne permet jamais de s'auto-attribuer le rôle admin", async () => {
    stubGoogleAs(`${PREFIX}-pirate@datahub.test`);

    const login = await request(app)
      .post("/api/auth/google")
      .send({ idToken: "faux-id-token", role: "ADMIN" });

    assert.equal(login.status, 200);
    assert.equal(login.body.user.role, "USER");
  });
});


// 2. Autorisation par ressource : owner / viewer / ni l'un ni l'autre

describe("RBAC par rapport", () => {
  it("laisse le owner consulter son rapport (200, rôle owner)", async () => {
    const res = await request(app)
      .get(`/api/reports/${report.id}`)
      .set("Authorization", `Bearer ${ownerToken}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.accessRole, "owner");
  });

  it("refuse un utilisateur ni owner ni viewer (403, pas 401)", async () => {
    const res = await request(app)
      .get(`/api/reports/${report.id}`)
      .set("Authorization", `Bearer ${strangerToken}`);

    
    assert.equal(res.status, 403);
    assert.equal(res.body.error, "forbidden");
  });

  it("renvoie 404 pour un rapport inexistant", async () => {
    const res = await request(app)
      .get("/api/reports/00000000-0000-0000-0000-000000000000")
      .set("Authorization", `Bearer ${ownerToken}`);

    assert.equal(res.status, 404);
  });

  it("interdit à un tiers de supprimer le rapport (403)", async () => {
    const res = await request(app)
      .delete(`/api/reports/${report.id}`)
      .set("Authorization", `Bearer ${strangerToken}`);

    assert.equal(res.status, 403);
  });
});


// 3. Partage par email + réconciliation au login
describe("Partage de rapport", () => {
  it("interdit à un non-owner de partager (403)", async () => {
    const res = await request(app)
      .post(`/api/reports/${report.id}/share`)
      .set("Authorization", `Bearer ${strangerToken}`)
      .send({ email: STRANGER_EMAIL });

    assert.equal(res.status, 403);
  });

  it("normalise l'email saisi par le owner (majuscules, espaces)", async () => {
    const res = await request(app)
      .post(`/api/reports/${report.id}/share`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ email: `  ${VIEWER_EMAIL.toUpperCase()}  ` });

    assert.equal(res.status, 201);
    
    assert.equal(res.body.email, VIEWER_EMAIL);
  });

  it("donne au destinataire un accès en lecture (200, rôle viewer)", async () => {
    const res = await request(app)
      .get(`/api/reports/${report.id}`)
      .set("Authorization", `Bearer ${viewerToken}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.accessRole, "viewer");
  });

  it("fait apparaître le rapport dans « partagés avec moi »", async () => {
    const res = await request(app)
      .get("/api/reports/shared")
      .set("Authorization", `Bearer ${viewerToken}`);

    assert.equal(res.status, 200);
    assert.ok(res.body.some((r) => r.id === report.id));
  });

  it("laisse le viewer en lecture seule : il ne peut ni partager ni supprimer (403)", async () => {
    const share = await request(app)
      .post(`/api/reports/${report.id}/share`)
      .set("Authorization", `Bearer ${viewerToken}`)
      .send({ email: STRANGER_EMAIL });

    const remove = await request(app)
      .delete(`/api/reports/${report.id}`)
      .set("Authorization", `Bearer ${viewerToken}`);

    assert.equal(share.status, 403);
    assert.equal(remove.status, 403);
  });

  it("réconcilie les partages en attente au premier login du destinataire", async () => {
    const invitedEmail = `${PREFIX}-invite@datahub.test`;

    
    const share = await request(app)
      .post(`/api/reports/${report.id}/share`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ email: invitedEmail });

    assert.equal(share.status, 201);
    assert.equal(share.body.status, "PENDING", "le partage attend le premier login");

    
    stubGoogleAs(invitedEmail);
    const login = await request(app)
      .post("/api/auth/google")
      .send({ idToken: "faux-id-token" });

    assert.equal(login.status, 200);

    
    const shared = await request(app)
      .get("/api/reports/shared")
      .set("Authorization", `Bearer ${login.body.token}`);

    assert.equal(shared.status, 200);
    assert.ok(
      shared.body.some((r) => r.id === report.id),
      "le rapport partagé doit apparaître dès le premier login"
    );
  });
});


// 4. Rôle global admin
describe("RBAC global (admin)", () => {
  it("laisse l'admin voir tous les rapports", async () => {
    const res = await request(app)
      .get("/api/reports/all")
      .set("Authorization", `Bearer ${adminToken}`);

    assert.equal(res.status, 200);
    assert.ok(res.body.some((r) => r.id === report.id));
  });

  it("refuse la route admin à un utilisateur simple (403)", async () => {
    const res = await request(app)
      .get("/api/reports/all")
      .set("Authorization", `Bearer ${strangerToken}`);

    assert.equal(res.status, 403);
    assert.equal(res.body.error, "forbidden");
  });

  it("laisse l'admin consulter le rapport d'un autre (200, rôle admin)", async () => {
    const res = await request(app)
      .get(`/api/reports/${report.id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.accessRole, "admin");
  });
});
