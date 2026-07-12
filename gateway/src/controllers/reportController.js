import prisma from "../config/prisma.js";
import { triggerAnalysis } from "../services/analyseClient.js";
import { triggerExplanation } from "../services/iaClient.js";
import { isValidEmail, normalizeEmail } from "../services/shareService.js";


async function processReport({ reportId, filename, buffer, mimetype }) {
  try {
    await prisma.report.update({
      where: { id: reportId },
      data: { status: "ANALYZING" },
    });

    const analysis = await triggerAnalysis({ reportId, filename, buffer, mimetype });

    if (!analysis.ok) {
      await prisma.report.update({
        where: { id: reportId },
        data: { status: "FAILED" },
      });
      return;
    }

    
    await prisma.report.update({
      where: { id: reportId },
      data: { stats: analysis.data },
    });

    const explanation = await triggerExplanation(reportId);

    if (!explanation.ok) {
      console.warn(
        `[gateway] Explication IA indisponible pour ${reportId} : les stats restent consultables.`
      );
    }

    
    await prisma.report.update({
      where: { id: reportId },
      data: { status: "READY" },
    });
  } catch (err) {
    console.error(`[gateway] Pipeline en échec pour le rapport ${reportId} :`, err);
    await prisma.report
      .update({ where: { id: reportId }, data: { status: "FAILED" } })
      .catch(() => {});
  }
}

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

    
    processReport({
      reportId: report.id,
      filename: req.file.originalname,
      buffer: req.file.buffer,
      mimetype: req.file.mimetype,
    });

    return undefined;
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
      orderBy: { createdAt: "desc" },
    });

    // Un rapport dont on est déjà owner n'a pas à réapparaître dans "partagés".
    return res.json(
      shares.map((s) => s.report).filter((report) => report.ownerId !== req.user.id)
    );
  } catch (err) {
    return next(err);
  }
}

export async function listAllReports(req, res, next) {
  try {
    const reports = await prisma.report.findMany({
      orderBy: { createdAt: "desc" },
      include: { owner: { select: { email: true } } },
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
    const email = normalizeEmail(req.body.email);

    if (!email) {
      return res.status(400).json({
        error: "bad_request",
        message: "Email manquant dans le corps de la requête.",
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({
        error: "bad_request",
        message: "Format d'email invalide.",
      });
    }

    if (email === req.user.email) {
      return res.status(400).json({
        error: "bad_request",
        message: "Vous êtes déjà propriétaire de ce rapport.",
      });
    }

   
    const existingUser = await prisma.user.findUnique({ where: { email } });
    const status = existingUser ? "ACTIVE" : "PENDING";

    const share = await prisma.reportShare.upsert({
      where: {
        reportId_email: { reportId: req.report.id, email },
      },
      update: { status },
      create: {
        reportId: req.report.id,
        email,
        status,
      },
    });

    return res.status(201).json(share);
  } catch (err) {
    return next(err);
  }
}
