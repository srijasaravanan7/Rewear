const rawApiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const API_URL = String(rawApiUrl).replace(/\/+$/, "");

export function apiPath(path = "") {
  const p = String(path || "");
  return `${API_URL}${p.startsWith("/") ? p : `/${p}`}`;
}
