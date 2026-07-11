import prisma from "../config/prisma.js";
import { triggerAnalysis } from "../services/analyseClient.js";
import { triggerExplanation } from "../services/iaClient.js";

export async function uploadReport(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: "bad_request",
        message: "Aucun fichier reçu (champ attendu : 'file').",
      });
    }

    const report = await prisma.report.create({
      data: {
        filename: req.file.originalname,
        ownerId: req.user.id,
        status: "PENDING",
      },
    });

    res.status(201).json({
      id: report.id,
      filename: report.filename,
      status: report.status,
      createdAt: report.createdAt,
    });

    const result = await triggerAnalysis({
      reportId: report.id,
      filename: req.file.originalname,
      buffer: req.file.buffer,
      mimetype: req.file.mimetype,
    });

    await prisma.report.update({
      where: { id: report.id },
      data: {
        status: result.ok ? "ANALYZING" : "FAILED",
        stats: result.ok ? result.data : undefined,
      },
    });

    if (result.ok) {
      await triggerExplanation(report.id);
    }
  } catch (err) {
    return next(err);
  }
}

export async function listMyReports(req, res, next) {
  try {
    const reports = await prisma.report.findMany({
      where: { ownerId: req.user.id },
      orderBy: { createdAt: "desc" },
    });

    return res.json(reports);
  } catch (err) {
    return next(err);
  }
}

export async function listSharedReports(req, res, next) {
  try {
    const shares = await prisma.reportShare.findMany({
      where: { email: req.user.email, status: "ACTIVE" },
      include: { report: true },
    });

    return res.json(shares.map((s) => s.report));
  } catch (err) {
    return next(err);
  }
}

export async function listAllReports(req, res, next) {
  try {
    const reports = await prisma.report.findMany({
      orderBy: { createdAt: "desc" },
    });

    return res.json(reports);
  } catch (err) {
    return next(err);
  }
}

export async function getReport(req, res) {
  return res.json({
    ...req.report,
    accessRole: req.accessRole,
  });
}

export async function deleteReport(req, res, next) {
  try {
    await prisma.report.delete({ where: { id: req.report.id } });
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

export async function shareReport(req, res, next) {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        error: "bad_request",
        message: "Email manquant dans le corps de la requête.",
      });
    }

    const share = await prisma.reportShare.upsert({
      where: {
        reportId_email: { reportId: req.report.id, email },
      },
      update: {},
      create: {
        reportId: req.report.id,
        email,
        status: "PENDING",
      },
    });

    return res.status(201).json(share);
  } catch (err) {
    return next(err);
  }
}
