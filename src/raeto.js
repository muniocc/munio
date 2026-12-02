import { RAETO_BASE, SERVER } from "./config.js";

export class RaetoError extends Error {
  constructor(status, type, message) {
    super(message || `Raeto error ${status}`);
    this.name = "RaetoError";
    this.status = status;
    this.type = type || "http_error";
  }
}

// One call to Raeto with the Bot's own key. The key only passes through; it is never stored or logged.
export async function raetoRequest(key, method, path, body) {
  let res;
  try {
    res = await fetch(RAETO_BASE + path, {
      method,
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "User-Agent": `${SERVER.name}/${SERVER.version}`,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new RaetoError(503, "network_error", "Could not reach the wallet service.");
  }
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const e = (data && data.error) || {};
    throw new RaetoError(res.status, e.type, e.message || text.slice(0, 200));
  }
  return data;
}

// Who am I: what the key can still spend, its limit, status and what it spent today.
export const getMe = (key) => raetoRequest(key, "GET", "/v1/me");

// Any Raeto tool over REST: POST /v1/tools/<name> {"arguments": {...}}. Paid per call from the key's balance.
export const callRaetoTool = (key, name, args) =>
  raetoRequest(key, "POST", `/v1/tools/${encodeURIComponent(name)}`, { arguments: args });
