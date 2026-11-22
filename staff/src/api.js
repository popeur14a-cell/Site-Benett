const API_BASE = "/api";

export async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: "same-origin",
    headers: { ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }), ...options.headers },
  });
  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json") ? await response.json() : null;
  if (!response.ok) throw new Error(payload?.error || `La requête a échoué (${response.status}).`);
  return payload;
}

export const list = (table, query = "") => request(`/${table}${query ? `?${query}` : ""}`);
export const create = (table, value) => request(`/${table}`, { method: "POST", body: JSON.stringify(value) });
export const update = (table, id, value) => request(`/${table}/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(value) });
export const remove = (table, id) => request(`/${table}/${encodeURIComponent(id)}`, { method: "DELETE" });
export const getDashboard = () => request("/dashboard");
export const getStats = () => request("/stats");

export function csvDownload(rows, filename) {
  if (!rows.length) throw new Error("Il n’y a aucune donnée à exporter.");
  const columns = Object.keys(rows[0]);
  const cell = (value) => {
    /* eslint-disable-next-line no-control-regex -- strip control bytes from spreadsheet exports */
    let text = value == null ? "" : String(value).replace(/[\u0000-\u001F\u007F]/gu, " ");
    if (/^[\s]*[=+\-@]/u.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  const content = [columns.map(cell).join(","), ...rows.map((row) => columns.map((column) => cell(row[column])).join(","))].join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([`\uFEFF${content}`], { type: "text/csv;charset=utf-8" }));
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

export async function downloadPrivateDocument(id, name) {
  const response = await fetch(`${API_BASE}/documents/${encodeURIComponent(id)}`, { credentials: "same-origin" });
  if (!response.ok) throw new Error("Le téléchargement du document a échoué.");
  const blob = await response.blob();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}
