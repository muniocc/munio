// Munio MCP server v1 (stateless Streamable HTTP, plain JSON). Not served yet: /mcp stays closed until launch.
// Tools: munio_setup, munio_status, munio_check, munio_pay. Only munio_pay signs, with the Bot's own key, and only
// after the check passes and a dry run on chain succeeds. The key is never stored, logged or echoed.
import { SERVER } from "./config.js";
import { ADDR, SEL, CHAIN_ID, botCall, transferData } from "./forge/rules.js";
import { newKey, addressOf, signType2, bytesToHex } from "./forge/sign-tx.js";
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

TOOLS.unshift({
  name: "munio_setup",
  title: "Set up Munio for this Bot",
  description: "Create a spending key for this Bot and a link for the owner to create their Safe and install the rules in their own wallet: approved payees, a cap per payment, a daily limit. Munio never holds the money or the owner's key.",
  inputSchema: {
    type: "object",
    properties: {
      owner: { ...ADDRESS, description: "The owner's wallet address" },
      payees: { type: "array", items: ADDRESS, minItems: 1, description: "Addresses the Bot may pay" },
      per_payment_usd: { type: "number", exclusiveMinimum: 0, description: "Cap for one payment, in USD" },
      daily_usd: { type: "number", exclusiveMinimum: 0, description: "Cap for one day (refills at 00:00 UTC), in USD" },
    },
    required: ["owner", "payees", "per_payment_usd", "daily_usd"],
    additionalProperties: false,
  },
  annotations: { readOnlyHint: false, openWorldHint: true },
});
TOOLS.push({
  name: "munio_pay",
  title: "Pay through Munio",
  description: "Pay in USDG from the owner's Safe. The check runs first: a pass is sent with the Bot's key inside the on-chain rules; anything above the line returns a link for the owner to approve in their own wallet; anything else is blocked. The Bot's key is used for this one request and never stored.",
  inputSchema: {
    type: "object",
    properties: {
      safe: { ...ADDRESS, description: "The owner's Safe address" },
      to: { ...ADDRESS, description: "Who to pay" },
      amount_usd: { type: "number", exclusiveMinimum: 0, description: "Amount in USD (paid in USDG)" },
      listed_price_usd: { type: "number", minimum: 0, description: "What the service says it charges, if known" },
      bot_key: { type: "string", pattern: "^0x[0-9a-fA-F]{64}$", description: "The Bot's spending key, if not sent as Authorization: Bearer" },
    },
    required: ["safe", "to", "amount_usd"],
    additionalProperties: false,
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
  _meta: { ui: { resourceUri: CARD_URI } },
});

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

const SITE = "https://munio.cc";
const EXPLORER_TX = "https://robinhoodchain.blockscout.com/tx/";

// munio_setup: a fresh key for the Bot (returned once, never stored) and the link the owner opens to sign the setup.
function setupTool(args) {
  const payees = Array.isArray(args.payees) ? args.payees : [];
  if (!isAddr(args.owner)) return toolError("owner must be the owner's wallet address");
  if (!payees.length || !payees.every(isAddr)) return toolError("payees must be a list of 0x addresses");
  const per = Number(args.per_payment_usd);
  const day = Number(args.daily_usd);
  if (!(per > 0) || !(day >= per)) return toolError("per_payment_usd must be above 0 and daily_usd at least as much");
  const bot = newKey();
  const salt = BigInt("0x" + bytesToHex(crypto.getRandomValues(new Uint8Array(8))));
  const link = `${SITE}/sign?kind=setup&owner=${args.owner}&bot=${bot.address}&payees=${payees.join(",")}&per=${per}&day=${day}&salt=${salt}`;
  return {
    ...text(
      `A spending key for this Bot was created: ${bot.address}. Save the key from this result as a secret now; Munio does not keep it and cannot show it again. ` +
        `Then give your owner this link to create the Safe and install the rules in their own wallet: ${link}`,
    ),
    structuredContent: { bot_address: bot.address, bot_key: bot.key, setup_link: link },
  };
}

async function ownerOf(safe) {
  const out = (await rpc("eth_call", [{ to: safe, data: "0x" + SEL.getOwners }, "latest"])).replace(/^0x/, "");
  return "0x" + out.slice(128 + 24, 192); // address[]: offset, length, then the first owner of a 1-of-1 Safe
}

// munio_pay: check first; only a "pass" is signed with the Bot's key and sent. "ask" returns the owner's approval link.
async function payTool(args, s, policy, botKey) {
  const payment = { token: ADDR.usdg, to: args.to, amount: units(args.amount_usd) };
  if (args.listed_price_usd !== undefined) payment.listedPrice = units(args.listed_price_usd);
  const { verdict, checks } = checkPayment(payment, policy, { spent: s.allowance.spent });
  const base = { verdict, checks, amount_usd: Number(args.amount_usd), to: args.to };
  if (verdict === "block") return { ...text("Blocked by the check. Nothing was sent."), structuredContent: base };
  if (verdict === "ask") {
    const owner = await ownerOf(args.safe);
    const link = `${SITE}/sign?kind=approve&owner=${owner}&safe=${args.safe}&to=${args.to}&usd=${Number(args.amount_usd)}`;
    return { ...text(`Above the owner's line. Nothing was sent. The owner can approve it with their own wallet: ${link}`), structuredContent: { ...base, approve_link: link } };
  }
  let bot;
  try {
    bot = addressOf(botKey);
  } catch {
    return toolError("This payment needs the Bot's spending key (Authorization: Bearer <key>, or bot_key).");
  }
  const call = botCall(s.roles, ADDR.usdg, transferData(args.to, payment.amount));
  try {
    await rpc("eth_call", [{ from: bot, to: call.to, data: call.data }, "latest"]); // dry run: the chain would refuse here first
  } catch {
    return { ...text("The chain would refuse this payment for this key. Nothing was sent."), structuredContent: { ...base, verdict: "block" } };
  }
  const [nonce, gasPrice, gasEstimate] = await Promise.all([
    rpc("eth_getTransactionCount", [bot, "pending"]),
    rpc("eth_gasPrice", []),
    rpc("eth_estimateGas", [{ from: bot, to: call.to, data: call.data }]),
  ]);
  const signed = await signType2(
    { chainId: CHAIN_ID, nonce: BigInt(nonce), maxPriorityFeePerGas: 0n, maxFeePerGas: BigInt(gasPrice) * 2n, gas: (BigInt(gasEstimate) * 12n) / 10n, to: call.to, value: 0n, data: call.data },
    botKey,
  );
  if (signed.from.toLowerCase() !== bot.toLowerCase()) return toolError("Signature check failed. Nothing was sent.");
  const hash = await rpc("eth_sendRawTransaction", [signed.raw]);
  let receipt = null;
  for (let i = 0; i < 8 && !receipt; i++) {
    receipt = await rpc("eth_getTransactionReceipt", [hash]);
    if (!receipt) await new Promise((r) => setTimeout(r, 1000));
  }
  const state = !receipt ? "sent" : receipt.status === "0x1" ? "paid" : "failed";
  return { ...text(`${state === "paid" ? "Paid" : state === "sent" ? "Sent, waiting for the chain" : "The chain refused it"}: ${EXPLORER_TX}${hash}`), structuredContent: { ...base, state, tx: hash, tx_link: EXPLORER_TX + hash } };
}

export async function callTool(name, args = {}, ctx = {}) {
  if (name === "munio_setup") return setupTool(args);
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
  if (name === "munio_pay") {
    if (!isAddr(args.to)) return toolError("to must be a 0x address");
    const policy = { payees: s.policy.payees, perPaymentMax: s.policy.perPaymentMax, dailyLimit: s.allowance.maxRefill };
    return payTool(args, s, policy, ctx.botKey || args.bot_key);
  }
  return toolError(`Unknown tool: ${name}`);
}

const ok = (id, result) => ({ jsonrpc: "2.0", id, result });
const fail = (id, code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });

export async function handleMessage(msg, ctx = {}) {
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
        return ok(id, await callTool(params.name, params.arguments || {}, ctx));
      } catch {
        // Never echo the error: it could carry request data. Keys are never logged.
        return ok(id, toolError("Could not reach the chain right now. Nothing was sent. Try again in a minute."));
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
  // The Bot's spending key may come as "Authorization: Bearer <key>". It lives only in this request.
  const m = /^Bearer\s+(0x[0-9a-fA-F]{64})$/.exec((request.headers.get("authorization") || "").trim());
  const ctx = { botKey: m ? m[1] : undefined };
  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify(fail(null, -32700, "Parse error")), { status: 400, headers: JSON_HEADERS });
  }
  if (Array.isArray(body)) {
    const out = (await Promise.all(body.map((m) => handleMessage(m, ctx)))).filter(Boolean);
    return out.length ? new Response(JSON.stringify(out), { headers: JSON_HEADERS }) : new Response(null, { status: 202 });
  }
  const res = await handleMessage(body, ctx);
  return res ? new Response(JSON.stringify(res), { headers: JSON_HEADERS }) : new Response(null, { status: 202 });
}
