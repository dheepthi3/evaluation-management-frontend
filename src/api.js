const BASE = import.meta.env.VITE_API_URL || "http://localhost:8080";
let onUnauthorized = () => {};
export const setOnUnauthorized = (fn) => { onUnauthorized = fn; };

export async function api(path, { method = "GET", body, token } = {}) {
  const res = await fetch(BASE + "/api" + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized(); // expired/invalid token -> back to login
    const err = new Error((data && data.message) || (res.status === 403 ? "You are not allowed to do that" : "Request failed (" + res.status + ")"));
    err.status = res.status;
    throw err;
  }
  return data;
}
