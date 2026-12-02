import { SERVER, SUPPORTED_PROTOCOLS, UI_URI, UI_MIME } from "./config.js";
import { TOOLS, isKnownTool, callTool } from "./tools.js";
import { WALLET_HTML } from "./card.js";

const INSTRUCTIONS =
  "This server is the Bot's own spending wallet. The owner tops it up and sets a daily limit; the Bot pays per call " +
  "from it and cannot raise the limit or withdraw. Call `wallet` to show the balance card. Paid tools say their price.";

const UI_RESOURCE = {
  uri: UI_URI,
  name: "wallet_card",
  title: "Bot wallet card",
  description: "Balance, spent today and the daily limit of this Bot's wallet.",
  mimeType: UI_MIME,
};

const ok = (id, result) => ({ jsonrpc: "2.0", id, result });
const fail = (id, code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });

function negotiate(requested) {
  return SUPPORTED_PROTOCOLS.includes(requested) ? requested : SUPPORTED_PROTOCOLS[0];
}

export function bearerKey(request) {
  const h = request.headers.get("authorization") || "";
  const m = /^Bearer\s+(\S+)$/i.exec(h.trim());
  return m ? m[1] : null;
}

// Handles one JSON-RPC message. Returns a response object, or null for notifications and client responses.
export async function handleMessage(msg, key) {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0") return fail(null, -32600, "Invalid Request");
  if (typeof msg.method !== "string") return null; // a response from the client: nothing to answer
  if (!("id" in msg)) return null; // notification, e.g. notifications/initialized
  const { id, method } = msg;
  const params = msg.params && typeof msg.params === "object" ? msg.params : {};

  switch (method) {
    case "initialize":
      return ok(id, {
        protocolVersion: negotiate(params.protocolVersion),
        capabilities: { tools: { listChanged: false }, resources: { listChanged: false } },
        serverInfo: { name: SERVER.name, title: SERVER.title, version: SERVER.version },
        instructions: INSTRUCTIONS,
      });
    case "ping":
      return ok(id, {});
    case "tools/list":
      return ok(id, { tools: TOOLS });
    case "tools/call": {
      const name = params.name;
      if (typeof name !== "string" || !isKnownTool(name)) return fail(id, -32602, `Unknown tool: ${String(name)}`);
      return ok(id, await callTool(name, params.arguments, key));
    }
    case "resources/list":
      return ok(id, { resources: [UI_RESOURCE] });
    case "resources/templates/list":
      return ok(id, { resourceTemplates: [] });
    case "resources/read":
      if (params.uri !== UI_URI) return fail(id, -32002, `Resource not found: ${String(params.uri)}`);
      return ok(id, {
        contents: [{ uri: UI_URI, mimeType: UI_MIME, text: WALLET_HTML, _meta: { ui: { prefersBorder: true } } }],
      });
    case "prompts/list":
      return ok(id, { prompts: [] });
    default:
      return fail(id, -32601, `Method not found: ${method}`);
  }
}

const JSON_HEADERS = { "Content-Type": "application/json", "Cache-Control": "no-store" };

// Streamable HTTP, stateless: every POST carries one message (or a batch) and gets plain JSON back.
export async function handleMcpPost(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify(fail(null, -32700, "Parse error")), { status: 400, headers: JSON_HEADERS });
  }
  const key = bearerKey(request);
  if (Array.isArray(body)) {
    const out = (await Promise.all(body.map((m) => handleMessage(m, key)))).filter(Boolean);
    if (out.length === 0) return new Response(null, { status: 202 });
    return new Response(JSON.stringify(out), { headers: JSON_HEADERS });
  }
  const res = await handleMessage(body, key);
  if (res === null) return new Response(null, { status: 202 });
  return new Response(JSON.stringify(res), { headers: JSON_HEADERS });
}
