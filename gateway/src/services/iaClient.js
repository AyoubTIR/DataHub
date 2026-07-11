const IA_SERVICE_URL = process.env.IA_SERVICE_URL || "http://service-ia:4002";

export async function fetchReportWithStats(reportId) {
  const query = `
    query GetReport($id: ID!) {
      report(id: $id) {
        id
        status
        stats
        explanation
        charts
      }
    }
  `;

  try {
    const response = await fetch(`${IA_SERVICE_URL}/graphql`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, variables: { id: reportId } }),
    });

    if (!response.ok) {
      return { ok: false, status: response.status };
    }

    const body = await response.json();

    if (body.errors?.length) {
      return { ok: false, errors: body.errors };
    }

    return { ok: true, data: body.data?.report };
  } catch (err) {
    console.warn(
      `[gateway] Impossible de contacter service-ia pour le rapport ${reportId} :`,
      err.message
    );
    return { ok: false, error: err.message };
  }
}

export async function triggerExplanation(reportId) {
  const query = `
    mutation GenerateExplanation($reportId: ID!) {
      generateExplanation(reportId: $reportId) {
        id
        status
      }
    }
  `;

  try {
    const response = await fetch(`${IA_SERVICE_URL}/graphql`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, variables: { reportId } }),
    });

    if (!response.ok) {
      return { ok: false, status: response.status };
    }

    const body = await response.json();

    if (body.errors?.length) {
      return { ok: false, errors: body.errors };
    }

    return { ok: true, data: body.data?.generateExplanation };
  } catch (err) {
    console.warn(
      `[gateway] Impossible de déclencher generateExplanation pour le rapport ${reportId} :`,
      err.message
    );
    return { ok: false, error: err.message };
  }
}
