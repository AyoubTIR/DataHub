const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

class ApiError extends Error {
  constructor(message, status, payload) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}


let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

async function request(path, { method = "GET", token, body, isForm = false } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !isForm) headers["Content-Type"] = "application/json";

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });

  const isJson = response.headers.get("content-type")?.includes("application/json");
  const payload = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    
    if (response.status === 401 && path !== "/api/auth/google") {
      unauthorizedHandler?.();
    }

    throw new ApiError(
      payload?.message || `Erreur ${response.status}`,
      response.status,
      payload
    );
  }

  return payload;
}

export const api = {
  
  loginWithGoogle: (idToken) =>
    request("/api/auth/google", { method: "POST", body: { idToken } }),
  me: (token) => request("/api/auth/me", { token }),

  
  uploadReport: (file, token) => {
    const form = new FormData();
    form.append("file", file);
    return request("/api/reports", { method: "POST", token, body: form, isForm: true });
  },
  listMine: (token) => request("/api/reports/mine", { token }),
  listShared: (token) => request("/api/reports/shared", { token }),
  listAll: (token) => request("/api/reports/all", { token }),
  getReport: (id, token) => request(`/api/reports/${id}`, { token }),
  deleteReport: (id, token) => request(`/api/reports/${id}`, { method: "DELETE", token }),
  shareReport: (id, email, token) =>
    request(`/api/reports/${id}/share`, { method: "POST", token, body: { email } }),

  
  getReportStats: (id, token) => request(`/api/public/reports/${id}/stats`, { token }),
};

export { ApiError };
