// Site and route tests. No network, no real keys, nothing leaves this machine.
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import { readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { SEL, transferConditions, transferData } from "../src/forge/rules.js";
import { checkPayment } from "../src/forge/check.js";
import { TOPIC, policyFromConditions, decodeAllowance } from "../src/forge/chain.js";
import { ADDR, ROLE_BOT } from "../src/forge/rules.js";
import { encodeParams } from "../src/forge/abi.js";
import { handleMcpPost, TOOLS } from "../src/mcp.js";
import { signRoute, planPause, planApprove, SIGN_CSP } from "../src/sign.js";
import { createSafeCall } from "../src/forge/rules.js";

function pass(label) {
  console.log(`PASS ${label}`);
}

// 1. Routes and pages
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
assert.match(res.headers.get("cache-control"), /no-transform/, "pages tell Cloudflare not to inject anything");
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

// 2. Forge rule builders (offline): selectors match their signatures, the condition tree has the shape Roles v2 expects.
const keccak = (s) => createHash("keccak-256").update(s).digest("hex");
const SIGNATURES = {
  safeSetup: "setup(address[],uint256,address,bytes,address,address,uint256,address)", createProxyWithNonce: "createProxyWithNonce(address,bytes,uint256)",
  execTransaction: "execTransaction(address,uint256,bytes,uint8,uint256,uint256,uint256,address,address,bytes)", enableModule: "enableModule(address)",
  isModuleEnabled: "isModuleEnabled(address)", multiSend: "multiSend(bytes)", deployModule: "deployModule(address,bytes,uint256)", rolesSetUp: "setUp(bytes)",
  scopeTarget: "scopeTarget(bytes32,address)", scopeFunction: "scopeFunction(bytes32,address,bytes4,(uint8,uint8,uint8,bytes)[],uint8)",
  setAllowance: "setAllowance(bytes32,uint128,uint128,uint128,uint64,uint64)", assignRoles: "assignRoles(address,bytes32[],bool[])",
  execTransactionWithRole: "execTransactionWithRole(address,uint256,bytes,uint8,bytes32,bool)", transfer: "transfer(address,uint256)",
  approve: "approve(address,uint256)", balanceOf: "balanceOf(address)", allowances: "allowances(bytes32)", getModulesPaginated: "getModulesPaginated(address,uint256)", avatar: "avatar()",
};
for (const [name, sig] of Object.entries(SIGNATURES)) assert.equal(SEL[name], keccak(sig).slice(0, 8), `selector ${name}`);
assert.equal(TOPIC.scopeFunction, "0x" + keccak("ScopeFunction(bytes32,address,bytes4,(uint8,uint8,uint8,bytes)[],uint8)"), "ScopeFunction topic");
const back = policyFromConditions(transferConditions({ payees: ["0x000000000000000000000000000000000005e7c1"], perPaymentMax: 500000n }));
assert.deepEqual([back.payees, back.perPaymentMax], [["0x000000000000000000000000000000000005e7c1"], 500000n], "one payee reads back");
const later = decodeAllowance("0x" + [5000000n, 5000000n, 86400n, 100000n, 1000n].map((n) => n.toString(16).padStart(64, "0")).join(""), 1000n + 86400n + 5n);
assert.equal(later.available, 5000000n, "allowance refills to the cap after a period");
const tree = transferConditions({ payees: ["0x000000000000000000000000000000000005e7c1", "0x0000000000000000000000000000000000000b07"], perPaymentMax: 500000n });
assert.deepEqual(tree.map((c) => [c.parent, c.paramType, c.operator]), [[0, 5, 5], [0, 0, 2], [0, 0, 1], [1, 1, 16], [1, 1, 16], [2, 1, 18], [2, 1, 28]], "breadth-first condition tree");
assert.equal(BigInt(tree[5].compValue), 500001n, "per-payment cap is inclusive");
assert.equal(transferData("0x000000000000000000000000000000000005e7c1", 1n), "0xa9059cbb" + "5e7c1".padStart(64, "0") + "1".padStart(64, "0"), "transfer calldata");
pass("forge: 19 selectors, event topic, condition tree and its read-back, allowance refill, calldata");

// 3. The check (offline). Same policy as the site: approved payees, $0.50 per payment, $5.00 per day.
const USDG = "0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168";
const SERVICE = "0x000000000000000000000000000000000005e7c1";
const policy = { payees: [SERVICE], perPaymentMax: 500000n, dailyLimit: 5000000n };
let v = checkPayment({ token: USDG, to: SERVICE, amount: 10000n }, policy, { spent: 0n });
assert.equal(v.verdict, "pass");
assert.deepEqual(v.checks.map((c) => c.label), ["Payee on your list", "Within $0.50 per payment", "Inside today's limit"], "same lines as the site's demo");
assert.equal(checkPayment({ token: USDG, to: "0x0000000000000000000000000000000000009f3c", amount: 500000000n }, policy).verdict, "block", "unknown payee is blocked");
assert.equal(checkPayment({ token: USDG, to: SERVICE, amount: 3000000n }, policy).verdict, "ask", "above the line asks the owner");
assert.equal(checkPayment({ token: USDG, to: SERVICE, amount: 500000n }, policy, { spent: 4900000n }).verdict, "ask", "past today's limit asks the owner");
assert.equal(checkPayment({ token: "0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73", to: SERVICE, amount: 10000n }, policy).verdict, "block", "only USDG");
assert.equal(checkPayment({ token: USDG, to: SERVICE, amount: 400000n, listedPrice: 10000n }, policy).verdict, "ask", "40x the listed price asks");
pass("check: pass, ask above the line, ask past the day, block unknown payee, block other tokens, ask on price");

// 4. MCP server v1 (not served yet), against a fake chain: no network.
const SAFE = "0x0000000000000000000000000000000000005afe";
const ROLES = "0x00000000000000000000000000000000000201e5";
const BOTKEY = "0x0000000000000000000000000000000000000b07";
const now = 1796256000n + 3600n; // one hour after a UTC midnight
const w = (v) => BigInt(v).toString(16).padStart(64, "0");
const conds = transferConditions({ payees: [SERVICE, BOTKEY], perPaymentMax: 500000n }).map((c) => [c.parent, c.paramType, c.operator, c.compValue]);
const scopeData = encodeParams(["bytes32", "address", "bytes4", { array: { tuple: ["uint8", "uint8", "uint8", "bytes"] } }, "uint8"], [ROLE_BOT, USDG, "0x" + SEL.transfer, conds, 0]);
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  const { method, params } = JSON.parse(init.body);
  const reply = (result) => new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result }));
  const [call] = params;
  if (method === "eth_getBlockByNumber") return reply({ timestamp: "0x" + now.toString(16) });
  if (method === "eth_getCode") return reply(call.toLowerCase() === ROLES ? "0x363d3d373d3d3d363d73" + ADDR.rolesMastercopy.slice(2).toLowerCase() + "5af43d82803e903d91602b57fd5bf3" : "0x");
  if (method === "eth_getLogs") return reply(call.address.toLowerCase() === ROLES ? [{ data: scopeData, topics: [TOPIC.scopeFunction] }] : []);
  if (method === "eth_call") {
    const sel = call.data.slice(2, 10);
    if (sel === SEL.getModulesPaginated && call.to === SAFE) return reply(encodeParams([{ array: "address" }, "address"], [[ROLES], "0x0000000000000000000000000000000000000001"]));
    if (sel === SEL.avatar && call.to === ROLES) return reply("0x" + w(SAFE));
    if (sel === SEL.balanceOf && call.to === USDG) return reply("0x" + w(84600000n));
    if (sel === SEL.allowances && call.to === ROLES) return reply("0x" + [5000000n, 5000000n, 86400n, 100000n, now - 3600n].map(w).join(""));
  }
  throw new Error(`fake chain has no answer for ${method}`);
};
const mcp = async (message) => (await handleMcpPost(new Request("https://munio.test/mcp", { method: "POST", body: JSON.stringify(message) }))).json();
let m = await mcp({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } });
assert.equal(m.result.protocolVersion, "2025-06-18");
assert.deepEqual((await mcp({ jsonrpc: "2.0", id: 2, method: "tools/list" })).result.tools.map((t) => t.name), TOOLS.map((t) => t.name));
m = await mcp({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "munio_status", arguments: { safe: SAFE } } });
assert.deepEqual(
  [m.result.structuredContent.balance_usd, m.result.structuredContent.per_payment_usd, m.result.structuredContent.daily_usd, m.result.structuredContent.spent_today_usd, m.result.structuredContent.payees.length],
  [84.6, 0.5, 5, 4.9, 2],
  "status read from the chain",
);
m = await mcp({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "munio_check", arguments: { safe: SAFE, to: SERVICE, amount_usd: 0.05 } } });
assert.equal(m.result.structuredContent.verdict, "pass", "5 cents to an approved payee with $0.10 left");
m = await mcp({ jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "munio_check", arguments: { safe: SAFE, to: SERVICE, amount_usd: 0.4 } } });
assert.equal(m.result.structuredContent.verdict, "ask", "40 cents with $0.10 left asks the owner");
m = await mcp({ jsonrpc: "2.0", id: 6, method: "tools/call", params: { name: "munio_check", arguments: { safe: SAFE, to: "0x0000000000000000000000000000000000009f3c", amount_usd: 0.01 } } });
assert.equal(m.result.structuredContent.verdict, "block", "unknown payee");
m = await mcp({ jsonrpc: "2.0", id: 7, method: "tools/call", params: { name: "munio_status", arguments: { safe: "0x0000000000000000000000000000000000000bad" } } });
assert.equal(m.result.isError, true, "a Safe without Munio rules is an error, not a crash");
globalThis.fetch = realFetch;
pass("mcp v1: initialize, tools/list, munio_status and munio_check read rules and limits from the chain");

// 5. The in-chat card (MCP Apps resource).
const list = (await mcp({ jsonrpc: "2.0", id: 8, method: "tools/list" })).result.tools;
assert.ok(list.every((t) => t._meta?.ui?.resourceUri === "ui://munio/card.html"), "both tools point to the card");
const cardRes = (await mcp({ jsonrpc: "2.0", id: 9, method: "resources/read", params: { uri: "ui://munio/card.html" } })).result.contents[0];
assert.equal(cardRes.mimeType, "text/html;profile=mcp-app");
assert.match(cardRes.text, /^<!doctype html>/i);
assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(/.test(cardRes.text), "the card never writes data as HTML");
assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(cardRes.text), "the card loads nothing from outside");
new Function(cardRes.text.match(/<script>([\s\S]*?)<\/script>/)[1]); // the card's script parses
for (const face of ["renderSafe", "renderCheck", "ui/initialize", "ui/notifications/tool-result", "size-changed"]) assert.ok(cardRes.text.includes(face), `card has ${face}`);
assert.equal((await mcp({ jsonrpc: "2.0", id: 10, method: "resources/read", params: { uri: "ui://other" } })).error.code, -32002);
pass("card: MCP Apps resource, two faces (Safe, check), safe rendering, no outside loads, script parses");

// 6. The signing page: closed until launch; when open, it only hands prepared transactions to the owner's wallet.
assert.equal((await worker.fetch(new Request("https://munio.test/sign?kind=setup"))).status, 404, "/sign is closed until launch");
const signJs = readFileSync(new URL("../public/assets/sign.js", import.meta.url), "utf8");
assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|fetch\(|XMLHttpRequest/.test(signJs), "sign.js writes text only and calls no server");
new Function(signJs); // parses
const OWNER = "0x00000000000000000000000000000000000a11ce";
const PREDICTED_SAFE = "0x0000000000000000000000000000000000005afe";
const PREDICTED_ROLES = "0x00000000000000000000000000000000000201e5";
globalThis.fetch = async (url, init) => {
  const { method, params } = JSON.parse(init.body);
  const reply = (result) => new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result }));
  if (method === "eth_getBlockByNumber") return reply({ timestamp: "0x" + now.toString(16) });
  if (method === "eth_simulateV1") {
    const n = params[0].blockStateCalls[0].calls.length;
    const calls = [{ status: "0x1", returnData: "0x" + w(PREDICTED_SAFE) }, { status: "0x1", returnData: "0x" + w(PREDICTED_ROLES) }, { status: "0x1", returnData: "0x" }].slice(0, n);
    return reply([{ calls }]);
  }
  throw new Error(`fake chain has no answer for ${method}`);
};
const signed = await signRoute(new URL(`https://munio.test/sign?kind=setup&owner=${OWNER}&bot=${BOTKEY}&payees=${SERVICE}&per=0.5&day=5&salt=7`));
globalThis.fetch = realFetch;
assert.equal(signed.status, 200);
assert.equal(signed.headers.get("content-security-policy"), SIGN_CSP);
assert.ok(SIGN_CSP.includes("script-src 'self'") && SIGN_CSP.includes("connect-src 'none'"), "only our own script, and it calls no server");
const signHtml = await signed.text();
const planJson = JSON.parse(signHtml.match(/<script id="plan" type="application\/json">([\s\S]*?)<\/script>/)[1]);
assert.equal(planJson.steps.length, 3, "create Safe, add Roles, install rules");
assert.equal(planJson.steps[0].data, createSafeCall(OWNER, 7n).data, "step 1 is exactly the Safe deployment");
assert.equal(planJson.steps[2].to.toLowerCase(), PREDICTED_SAFE, "step 3 goes to the owner's own Safe");
assert.ok(signHtml.includes('<script src="/assets/sign.js" defer></script>') && (signHtml.match(/<script/g) || []).length === 2, "one data block and our own script, nothing else");
const pause = planPause({ owner: OWNER, safe: PREDICTED_SAFE, roles: PREDICTED_ROLES, bot: BOTKEY });
assert.equal(pause.steps[0].to, PREDICTED_SAFE);
const approve = planApprove({ owner: OWNER, safe: PREDICTED_SAFE, to: SERVICE, amountUsd: 3 });
assert.ok(approve.steps[0].data.includes(SEL.transfer) && approve.summary[0].includes("$3.00"));
pass("sign: closed until launch, own script only, setup plan simulated first, pause and approve go through the owner's Safe");

console.log("ALL PASS");
