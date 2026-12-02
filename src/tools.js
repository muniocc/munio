import { UI_URI, LIMIT_RESET_NOTE } from "./config.js";
import { getMe, callRaetoTool, RaetoError } from "./raeto.js";
import { summarizeMe, walletText } from "./wallet.js";

const PAID = "Paid from this Bot's own wallet, inside the daily limit the owner set.";

export const TOOLS = [
  {
    name: "wallet",
    title: "Bot wallet",
    description:
      "Show this Bot's own spending wallet: money left, what it spent today against the owner's daily limit, and its status. Free. " +
      "Use it before and after paid work, and whenever the owner asks about money.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
    _meta: { ui: { resourceUri: UI_URI } },
  },
  {
    name: "web_search",
    title: "Web search",
    description: `Search the web and get titles, links and snippets. About $0.01 per search. ${PAID}`,
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", minLength: 1, maxLength: 400, description: "What to search for." },
        count: { type: "integer", minimum: 1, maximum: 10, description: "How many results, 1 to 10." },
      },
      required: ["query"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: "read_page",
    title: "Read a web page",
    description: `Read a public web page and get its title and main text. About $0.002 per page. ${PAID}`,
    inputSchema: {
      type: "object",
      properties: { url: { type: "string", minLength: 8, maxLength: 2000, description: "Full https:// address." } },
      required: ["url"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: "token_price",
    title: "Token price",
    description:
      `USD price of a token by symbol (ETH, USDC, Robinhood Chain stock tokens such as NVDA) or by contract address. ` +
      `About $0.001 per lookup. ${PAID}`,
    inputSchema: {
      type: "object",
      properties: {
        token: { type: "string", minLength: 1, maxLength: 100, description: "Symbol or contract address." },
        chain: { type: "string", maxLength: 40, description: "Optional chain name, for example robinhood or base." },
      },
      required: ["token"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: "token_builder_check",
    title: "Who builds this token",
    description:
      "Before touching a Robinhood Chain token, see whether the team behind it is actually building: shipping or not, " +
      "its last ship with the evidence, ships in the last 30 days, and HEY Research verified builder status. Free.",
    inputSchema: {
      type: "object",
      properties: { token: { type: "string", minLength: 1, maxLength: 100, description: "Symbol or contract address." } },
      required: ["token"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
];

const TOOL_NAMES = new Set(TOOLS.map((t) => t.name));
export const isKnownTool = (name) => TOOL_NAMES.has(name);

class InputError extends Error {}

function str(args, key, { required = false, max = 2000 } = {}) {
  const v = args[key];
  if (v === undefined || v === null || v === "") {
    if (required) throw new InputError(`"${key}" is required.`);
    return undefined;
  }
  if (typeof v !== "string") throw new InputError(`"${key}" must be text.`);
  const s = v.trim();
  if (s.length > max) throw new InputError(`"${key}" is too long.`);
  return s;
}

const HANDLERS = {
  async wallet(key) {
    const summary = summarizeMe(await getMe(key));
    return { text: walletText(summary), data: summary };
  },
  async web_search(key, args) {
    const query = str(args, "query", { required: true, max: 400 });
    let count = args.count;
    if (count !== undefined && (!Number.isInteger(count) || count < 1 || count > 10)) {
      throw new InputError('"count" must be a whole number from 1 to 10.');
    }
    return { data: await callRaetoTool(key, "web_search", count ? { query, count } : { query }) };
  },
  async read_page(key, args) {
    const url = str(args, "url", { required: true });
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      throw new InputError('"url" must be a full address starting with https://');
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      throw new InputError('"url" must start with https:// or http://');
    }
    return { data: await callRaetoTool(key, "fetch_page", { url: parsed.toString() }) };
  },
  async token_price(key, args) {
    const token = str(args, "token", { required: true, max: 100 });
    const chain = str(args, "chain", { max: 40 });
    return { data: await callRaetoTool(key, "get_token_price", chain ? { token, chain } : { token }) };
  },
  async token_builder_check(key, args) {
    const token = str(args, "token", { required: true, max: 100 });
    return { data: await callRaetoTool(key, "builder_check", { token }) };
  },
};

const SETUP_TEXT =
  "This Bot has no wallet key yet. Ask the owner to: 1) sign in at raeto.cc, add a few dollars and create an agent " +
  "wallet with a daily limit; 2) give you its agent key through a secure secret card saved as RAETO_AGENT_KEY; " +
  "3) send it with this connector as the header Authorization: Bearer ${RAETO_AGENT_KEY}.";

function errorText(err) {
  if (err instanceof InputError) return err.message;
  if (err instanceof RaetoError) {
    switch (err.type) {
      case "daily_limit_reached":
        return `Today's spending limit is used up. ${LIMIT_RESET_NOTE} Only the owner can raise it.`;
      case "payment_over_policy":
        return "This payment is above the per-payment limit the owner set.";
      case "agent_paused":
        return "The owner has paused this wallet.";
      case "payment_required":
        return SETUP_TEXT;
      default:
        break;
    }
    if (err.status === 401 || err.status === 403) {
      return "The wallet key was rejected. Ask the owner to check the agent key on raeto.cc and save it again.";
    }
    if (err.status === 402) return `Payment refused: ${err.message}`;
    if (err.status === 429) return "Too many requests right now. Try again in a minute.";
    if (err.status >= 500) return "The wallet service is not answering. Try again later.";
    return `The wallet service refused the call: ${err.message}`;
  }
  return "Something went wrong on this server. Try again.";
}

function compact(data, limit = 24000) {
  const text = typeof data === "string" ? data : JSON.stringify(data);
  return text.length > limit ? `${text.slice(0, limit)} …(cut)` : text;
}

// Returns an MCP CallToolResult. Tool failures are results with isError, not protocol errors.
export async function callTool(name, args, key) {
  if (!key) return { content: [{ type: "text", text: SETUP_TEXT }], isError: true };
  try {
    const { text, data } = await HANDLERS[name](key, args && typeof args === "object" ? args : {});
    const structured = data && typeof data === "object" && !Array.isArray(data) ? data : { result: data };
    return { content: [{ type: "text", text: text || compact(data) }], structuredContent: structured };
  } catch (err) {
    return { content: [{ type: "text", text: errorText(err) }], isError: true };
  }
}
