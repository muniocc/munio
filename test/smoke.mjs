// Protocol test with a fake Raeto. No network, no real keys, nothing leaves this machine.
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import { handleMcpPost } from "../src/mcp.js";
import { UI_URI, UI_MIME } from "../src/config.js";
import { readFileSync, statSync } from "node:fs";

const GOOD = "rk_test_good_0000";
const LIMIT = "rk_test_limit_0000";
const calls = [];

globalThis.fetch = async (input, init = {}) => {
  const url = new URL(String(input));
  const auth = (init.headers && init.headers.Authorization) || "";
  calls.push({ path: url.pathname, auth, body: init.body ? JSON.parse(init.body) : undefined });
  const err = (status, type, message) =>
    new Response(JSON.stringify({ error: { code: status, type, message } }), { status });
  if (url.origin !== "https://api.raeto.cc") throw new Error(`unexpected host ${url.origin}`);
  if (auth !== `Bearer ${GOOD}` && auth !== `Bearer ${LIMIT}`) return err(401, "invalid_api_key", "Invalid key");
  if (url.pathname === "/v1/me") {
    return Response.json({ name: "grok-bot-1", available_usd: 3.42, status: "active", policy: { dailyUsd: 2, perPaymentUsd: 0.05 }, spent_today_usd: 0.58 });
  }
  if (auth === `Bearer ${LIMIT}`) return err(402, "daily_limit_reached", "This agent spent its daily limit.");
  if (url.pathname === "/v1/tools/web_search") return Response.json({ results: [{ title: "Robinhood Chain", url: "https://example.com" }], cost_usd: 0.0108 });
  if (url.pathname === "/v1/tools/builder_check") return Response.json({ status: "shipping", verified_builder: true, ships_30d: 12 });
  if (url.pathname === "/v1/tools/get_token_price") return Response.json({ token: "NVDA", usd: 180.5 });
  if (url.pathname === "/v1/tools/fetch_page") return Response.json({ title: "Example", text: "hello" });
  return err(404, "not_found", "no such tool");
};

let n = 0;
async function rpc(message, key, raw) {
  const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream" };
  if (key) headers.Authorization = `Bearer ${key}`;
  // The MCP module is tested directly; the public /mcp route stays closed until v1 is live (checked below).
  const res = await handleMcpPost(
    new Request("https://munio.test/mcp", { method: "POST", headers, body: raw ?? JSON.stringify(message) }),
  );
  const text = await res.text();
  assert.ok(!text.includes(GOOD) && !text.includes(LIMIT), "a key leaked into a response");
  return { status: res.status, body: text ? JSON.parse(text) : null };
}
const call = (name, args, key) => rpc({ jsonrpc: "2.0", id: ++n, method: "tools/call", params: { name, arguments: args } }, key);
function pass(label) {
  console.log(`PASS ${label}`);
}

// 1. Handshake
let r = await rpc({ jsonrpc: "2.0", id: ++n, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: { extensions: { "io.modelcontextprotocol/ui": { mimeTypes: [UI_MIME] } } }, clientInfo: { name: "test", version: "1" } } });
assert.equal(r.status, 200);
assert.equal(r.body.result.protocolVersion, "2025-06-18");
assert.equal(r.body.result.serverInfo.name, "munio");
r = await rpc({ jsonrpc: "2.0", id: ++n, method: "initialize", params: { protocolVersion: "2099-01-01" } });
assert.equal(r.body.result.protocolVersion, "2025-11-25");
pass("initialize, version negotiation");

r = await rpc({ jsonrpc: "2.0", method: "notifications/initialized" });
assert.equal(r.status, 202);
assert.equal(r.body, null);
pass("notification gets 202 and no body");

// 2. Tools and the card
r = await rpc({ jsonrpc: "2.0", id: ++n, method: "tools/list" });
const tools = r.body.result.tools;
assert.deepEqual(tools.map((t) => t.name), ["wallet", "web_search", "read_page", "token_price", "token_builder_check"]);
assert.equal(tools[0]._meta.ui.resourceUri, UI_URI);
for (const t of tools) assert.equal(t.inputSchema.type, "object");
pass("tools/list, wallet linked to the card");

r = await rpc({ jsonrpc: "2.0", id: ++n, method: "resources/list" });
assert.equal(r.body.result.resources[0].uri, UI_URI);
assert.equal(r.body.result.resources[0].mimeType, UI_MIME);
r = await rpc({ jsonrpc: "2.0", id: ++n, method: "resources/read", params: { uri: UI_URI } });
const card = r.body.result.contents[0];
assert.equal(card.mimeType, UI_MIME);
assert.match(card.text, /^<!doctype html>/i);
for (const s of ["ui/initialize", "ui/notifications/initialized", "ui/notifications/tool-result", "ui/notifications/size-changed", '"2026-01-26"', "appInfo", "textContent"]) {
  assert.ok(card.text.includes(s), `card is missing ${s}`);
}
assert.ok(!/innerHTML/.test(card.text), "card must not write HTML from data");
const script = card.text.match(/<script>([\s\S]*?)<\/script>/)[1];
new Function(script); // throws on a syntax error
pass("card resource: right type, handshake, safe rendering, script parses");

r = await rpc({ jsonrpc: "2.0", id: ++n, method: "resources/read", params: { uri: "ui://other" } });
assert.equal(r.body.error.code, -32002);
pass("unknown resource refused");

// 3. Wallet
r = await call("wallet", {}, null);
assert.equal(r.body.result.isError, true);
assert.match(r.body.result.content[0].text, /no wallet key yet/);
pass("no key: Bot is told how the owner sets it up");

calls.length = 0;
r = await call("wallet", {}, GOOD);
const w = r.body.result;
assert.equal(w.isError, undefined);
assert.deepEqual(
  { a: w.structuredContent.availableUsd, l: w.structuredContent.dailyLimitUsd, s: w.structuredContent.spentTodayUsd, st: w.structuredContent.status },
  { a: 3.42, l: 2, s: 0.58, st: "active" },
);
assert.match(w.content[0].text, /\$3\.42 left to spend, spent \$0\.580 of the \$2\.00 daily limit today/);
assert.equal(calls[0].path, "/v1/me");
assert.equal(calls[0].auth, `Bearer ${GOOD}`);
pass("wallet: balance, spent today, daily limit; key passed through only to Raeto");

r = await call("wallet", {}, "rk_bad");
assert.match(r.body.result.content[0].text, /rejected/);
pass("bad key: clear message");

// 4. Paid tools
calls.length = 0;
r = await call("web_search", { query: "robinhood chain", count: 3 }, GOOD);
assert.equal(r.body.result.structuredContent.results[0].title, "Robinhood Chain");
assert.deepEqual(calls[0], { path: "/v1/tools/web_search", auth: `Bearer ${GOOD}`, body: { arguments: { query: "robinhood chain", count: 3 } } });
pass("web_search goes to Raeto with the right body");

r = await call("web_search", { query: "x" }, LIMIT);
assert.equal(r.body.result.isError, true);
assert.match(r.body.result.content[0].text, /spending limit is used up/);
pass("daily limit reached: Bot is told only the owner can raise it");

r = await call("web_search", { query: "x", count: 50 }, GOOD);
assert.match(r.body.result.content[0].text, /1 to 10/);
r = await call("read_page", { url: "not a url" }, GOOD);
assert.match(r.body.result.content[0].text, /full address/);
r = await call("read_page", { url: "javascript:alert(1)" }, GOOD);
assert.match(r.body.result.content[0].text, /https:\/\//);
r = await call("token_price", {}, GOOD);
assert.match(r.body.result.content[0].text, /required/);
pass("bad inputs refused before any payment");

calls.length = 0;
r = await call("read_page", { url: "https://example.com/a" }, GOOD);
assert.equal(calls[0].path, "/v1/tools/fetch_page");
r = await call("token_price", { token: "NVDA", chain: "robinhood" }, GOOD);
assert.equal(r.body.result.structuredContent.usd, 180.5);
r = await call("token_builder_check", { token: "TEXEL" }, GOOD);
assert.equal(r.body.result.structuredContent.verified_builder, true);
pass("read_page, token_price, token_builder_check map to Raeto tools");

// 5. Protocol edges
r = await call("drain_wallet", {}, GOOD);
assert.equal(r.body.error.code, -32602);
r = await rpc({ jsonrpc: "2.0", id: ++n, method: "sampling/createMessage" });
assert.equal(r.body.error.code, -32601);
r = await rpc(null, null, "{not json");
assert.equal(r.status, 400);
assert.equal(r.body.error.code, -32700);
r = await rpc([{ jsonrpc: "2.0", id: 900, method: "ping" }, { jsonrpc: "2.0", method: "notifications/initialized" }]);
assert.deepEqual(r.body, [{ jsonrpc: "2.0", id: 900, result: {} }]);
pass("unknown tool, unknown method, parse error, batch");

// 6. Other routes
let res = await worker.fetch(new Request("https://munio.test/mcp", { method: "POST", body: "{}" }));
assert.equal(res.status, 503, "/mcp is closed until v1 is live");
assert.equal((await res.json()).error, "not_live");
res = await worker.fetch(new Request("https://munio.test/health"));
assert.equal((await res.json()).ok, true);
res = await worker.fetch(new Request("https://munio.test/"));
let page = await res.text();
assert.equal(res.status, 200);
assert.match(page, /Fortify<br>your <mark>Bot<\/mark>/);
assert.match(page, /Not live yet/, "the home page says the product is not live yet");
assert.match(page, /Is this Grok Bot&#39;s Vault\?/, "the FAQ says Munio is not Grok Bot's Vault");
assert.ok(!/ vault you own|your vault|the vault refills/i.test(page), "the owner's money lives in a Safe, not a 'vault' (Grok Bot uses Vault for cards)");
const csp = res.headers.get("content-security-policy");
assert.ok(csp.includes("default-src 'none'") && csp.includes("font-src 'self'") && csp.includes("img-src 'self' data:"), "home must send a strict CSP");
assert.ok(!/<script/i.test(page), "site pages carry no scripts");
assert.equal((page.match(/<input type="radio" name="demo"/g) || []).length, 4, "the what-if block has 4 cases");
assert.equal((page.match(/ checked>/g) || []).length, 1, "one case is shown by default");
assert.ok(
  !/https?:\/\/(?!x\.com|munio\.test|robinhoodchain\.blockscout\.com|github\.com\/muniocc)[a-z0-9.-]+\//i.test(page),
  "no outside resources; links only to x.com, our GitHub and the chain explorer",
);
for (const path of ["/start", "/safety", "/privacy", "/terms", "/log", "/llms.txt", "/robots.txt", "/sitemap.xml", "/.well-known/security.txt"]) {
  res = await worker.fetch(new Request(`https://munio.test${path}`));
  assert.equal(res.status, 200, path);
}
// Every file a page points to must exist in public/ (served as static assets, before the Worker runs).
const refs = new Set([...page.matchAll(/(?:src|href|srcset)="(\/(?:assets\/[^"]+|[a-z-]+\.png))"/g)].map((m) => m[1]));
for (const ref of refs) assert.ok(statSync(new URL(`../public${ref}`, import.meta.url)).size > 0, `missing public${ref}`);
for (const f of ["og.png", "favicon.png", "apple-touch-icon.png"]) {
  const png = readFileSync(new URL(`../public/${f}`, import.meta.url));
  assert.deepEqual([...png.subarray(0, 4)], [0x89, 0x50, 0x4e, 0x47], `${f} is a PNG`);
}
res = await worker.fetch(new Request("https://munio.test/nope"));
assert.equal(res.status, 404);
res = await worker.fetch(new Request("https://www.munio.cc/start"));
assert.equal(res.status, 301);
assert.equal(res.headers.get("location"), "https://munio.cc/start");
const all = [];
for (const path of ["/", "/start", "/safety", "/privacy", "/terms", "/log", "/llms.txt"]) all.push(await (await worker.fetch(new Request(`https://munio.test${path}`))).text());
const joined = all.join("\n");
const odd = [...new Set(joined.match(/[^\x00-\x7F]/g) || [])].filter((c) => !"≈·…≤→✓●".includes(c));
assert.deepEqual(odd, [], "public pages are plain English text");
pass(`site: 6 pages + llms.txt, strict CSP, no scripts, ${refs.size} static files present, 404, www redirect, plain English text`);

console.log("ALL PASS");
