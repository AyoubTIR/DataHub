const ANALYSE_SERVICE_URL =
  process.env.ANALYSE_SERVICE_URL || "http://service-analyse:4001";

export async function triggerAnalysis({ reportId, filename, buffer, mimetype }) {
  try {
    const form = new FormData();
    form.append("reportId", reportId);
    form.append(
      "file",
      new Blob([buffer], { type: mimetype || "application/octet-stream" }),
      filename
    );

    const response = await fetch(`${ANALYSE_SERVICE_URL}/analyze`, {
      method: "POST",
      body: form,
    });

    if (!response.ok) {
      console.warn(
        `[gateway] service-analyse a répondu ${response.status} pour le rapport ${reportId}`
      );
      return { ok: false, status: response.status };
    }

    return { ok: true, data: await response.json() };
  } catch (err) {
    console.warn(
      `[gateway] Impossible de contacter service-analyse pour le rapport ${reportId} :`,
      err.message
    );
    return { ok: false, error: err.message };
  }
}
