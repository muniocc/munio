// Munio MCP server v1 (stateless Streamable HTTP, plain JSON). Not served yet: /mcp stays closed until launch.
// Read-only tools for now: what the Safe holds and allows, and the check before a payment. Nothing here signs.
import { SERVER } from "./config.js";
import { ADDR, SEL } from "./forge/rules.js";
import { rpc, usdgBalance, readPolicy, readAllowance } from "./forge/chain.js";
import { checkPayment } from "./forge/check.js";
import { CARD_URI, CARD_MIME, CARD_HTML } from "./card.js";

export const SUPPORTED_PROTOCOLS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const SENTINEL = "0x0000000000000000000000000000000000000001";

const INSTRUCTIONS =
  "Munio keeps this Bot's money in a Safe its owner holds on Robinhood Chain. The Bot's key can only pay approved " +
  "addresses within the owner's limits, and the chain enforces them. Call munio_check before any payment; " +
  "munio_status shows what the Safe holds and allows. The Bot never approves its own payment.";

const ADDRESS = { type: "string", pattern: "^0x[0-9a-fA-F]{40}$" };
export const TOOLS = [
  {
    name: "munio_status",
    title: "Safe status",
    description: "What the owner's Safe holds, who the Bot may pay, the cap per payment, and what is left of today's limit. Read from the chain.",
    inputSchema: { type: "object", properties: { safe: { ...ADDRESS, description: "The owner's Safe address" } }, required: ["safe"], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true },
    _meta: { ui: { resourceUri: CARD_URI } },
  },
  {
    name: "munio_check",
    title: "Check a payment",
    description: "Run Munio's check before paying: payee on the owner's list, within the cap, inside today's limit, USDG only, price near the listed price. Verdict: pass, ask (the owner approves in the chat), or block.",
    inputSchema: {
      type: "object",
      properties: {
        safe: { ...ADDRESS, description: "The owner's Safe address" },
        to: { ...ADDRESS, description: "Who would be paid" },
        amount_usd: { type: "number", exclusiveMinimum: 0, description: "Amount in USD (paid in USDG)" },
        listed_price_usd: { type: "number", minimum: 0, description: "What the service says it charges, if known" },
      },
      required: ["safe", "to", "amount_usd"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
    _meta: { ui: { resourceUri: CARD_URI } },
  },
];

const CARD_RESOURCE = { uri: CARD_URI, name: "munio_card", title: "Munio card", description: "The Safe and the check verdict, inside the chat.", mimeType: CARD_MIME };

const units = (usd) => BigInt(Math.round(Number(usd) * 1e6));
const usd = (u) => Number(u) / 1e6;
const isAddr = (a) => typeof a === "string" && /^0x[0-9a-fA-F]{40}$/.test(a);
const word = (h) => h.replace(/^0x/, "").toLowerCase().padStart(64, "0");

// The Roles module on this Safe: an enabled module whose avatar is the Safe and whose code proxies to Roles v2.
export async function findRoles(safe) {
  const out = (await rpc("eth_call", [{ to: safe, data: "0x" + SEL.getModulesPaginated + word(SENTINEL) + word("10") }, "latest"])).replace(/^0x/, "");
  const n = Number(BigInt("0x" + out.slice(128, 192)));
  const modules = Array.from({ length: n }, (_, i) => "0x" + out.slice(192 + i * 64 + 24, 192 + (i + 1) * 64));
  for (const m of modules) {
    const [code, avatar] = await Promise.all([rpc("eth_getCode", [m, "latest"]), rpc("eth_call", [{ to: m, data: "0x" + SEL.avatar }, "latest"])]);
    if (code.toLowerCase().includes(ADDR.rolesMastercopy.slice(2).toLowerCase()) && avatar.toLowerCase().endsWith(safe.slice(2).toLowerCase())) return m;
  }
  return null;
}

async function safeState(safe) {
  const roles = await findRoles(safe);
  if (!roles) return { error: "This Safe has no Munio rules yet." };
  const [balance, policy, allowance] = await Promise.all([usdgBalance(safe), readPolicy(roles), readAllowance(roles)]);
  if (!policy) return { error: "This Safe's Roles module has no Munio payment rule." };
  return { roles, balance, policy, allowance };
}

const text = (t) => ({ content: [{ type: "text", text: t }] });
const toolError = (t) => ({ ...text(t), isError: true });

export async function callTool(name, args = {}) {
  if (!isAddr(args.safe)) return toolError("safe must be a 0x address");
  const s = await safeState(args.safe);
  if (s.error) return toolError(s.error);
  const status = {
    safe: args.safe,
    roles: s.roles,
    balance_usd: usd(s.balance),
    per_payment_usd: usd(s.policy.perPaymentMax),
    daily_usd: usd(s.allowance.maxRefill),
    spent_today_usd: usd(s.allowance.spent),
    left_today_usd: usd(s.allowance.available),
    payees: s.policy.payees,
  };
  if (name === "munio_status") {
    return {
      ...text(`Safe holds $${status.balance_usd.toFixed(2)} USDG. Cap $${status.per_payment_usd.toFixed(2)} per payment, $${status.daily_usd.toFixed(2)} per day; $${status.left_today_usd.toFixed(2)} left today. ${status.payees.length} approved payees.`),
      structuredContent: status,
    };
  }
  if (name === "munio_check") {
    if (!isAddr(args.to)) return toolError("to must be a 0x address");
    const payment = { token: ADDR.usdg, to: args.to, amount: units(args.amount_usd) };
    if (args.listed_price_usd !== undefined) payment.listedPrice = units(args.listed_price_usd);
    const policy = { payees: s.policy.payees, perPaymentMax: s.policy.perPaymentMax, dailyLimit: s.allowance.maxRefill };
    const { verdict, checks } = checkPayment(payment, policy, { spent: s.allowance.spent });
    const line = checks.map((c) => `${c.result === "ok" ? "ok" : c.result}: ${c.label}`).join("; ");
    return { ...text(`Verdict: ${verdict}. ${line}`), structuredContent: { verdict, checks, amount_usd: Number(args.amount_usd), to: args.to } };
  }
  return toolError(`Unknown tool: ${name}`);
}

const ok = (id, result) => ({ jsonrpc: "2.0", id, result });
const fail = (id, code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });

export async function handleMessage(msg) {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0") return fail(null, -32600, "Invalid Request");
  if (typeof msg.method !== "string" || !("id" in msg)) return null; // client responses and notifications
  const { id, method } = msg;
  const params = msg.params && typeof msg.params === "object" ? msg.params : {};
  switch (method) {
    case "initialize":
      return ok(id, {
        protocolVersion: SUPPORTED_PROTOCOLS.includes(params.protocolVersion) ? params.protocolVersion : SUPPORTED_PROTOCOLS[0],
        capabilities: { tools: { listChanged: false }, resources: { listChanged: false } },
        serverInfo: { name: SERVER.name, title: SERVER.title, version: SERVER.version },
        instructions: INSTRUCTIONS,
      });
    case "ping":
      return ok(id, {});
    case "tools/list":
      return ok(id, { tools: TOOLS });
    case "tools/call": {
      if (!TOOLS.some((t) => t.name === params.name)) return fail(id, -32602, `Unknown tool: ${String(params.name)}`);
      try {
        return ok(id, await callTool(params.name, params.arguments || {}));
      } catch (e) {
        return ok(id, toolError("Could not read the chain right now. Try again in a minute."));
      }
    }
    case "resources/list":
      return ok(id, { resources: [CARD_RESOURCE] });
    case "resources/templates/list":
      return ok(id, { resourceTemplates: [] });
    case "resources/read":
      if (params.uri !== CARD_URI) return fail(id, -32002, `Resource not found: ${String(params.uri)}`);
      return ok(id, { contents: [{ uri: CARD_URI, mimeType: CARD_MIME, text: CARD_HTML, _meta: { ui: { prefersBorder: true } } }] });
    case "prompts/list":
      return ok(id, { prompts: [] });
    default:
      return fail(id, -32601, `Method not found: ${method}`);
  }
}

const JSON_HEADERS = { "Content-Type": "application/json", "Cache-Control": "no-store" };

export async function handleMcpPost(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify(fail(null, -32700, "Parse error")), { status: 400, headers: JSON_HEADERS });
  }
  if (Array.isArray(body)) {
    const out = (await Promise.all(body.map(handleMessage))).filter(Boolean);
    return out.length ? new Response(JSON.stringify(out), { headers: JSON_HEADERS }) : new Response(null, { status: 202 });
  }
  const res = await handleMessage(body);
  return res ? new Response(JSON.stringify(res), { headers: JSON_HEADERS }) : new Response(null, { status: 202 });
}
