// The signing page: where the owner, with their own wallet, creates the Safe, installs the rules,
// approves a payment above the line, or pauses the Bot. The server prepares each transaction;
// a small script from munio.cc only passes it to the owner's wallet after a click. Munio never signs here.
import { ADDR, ROLE_BOT, createSafeCall, deployRolesCall, ruleSetCalls, multiSendData, execByOwnerCall, transferData, SEL } from "./forge/rules.js";
import { encodeCall } from "./forge/abi.js";
import { rpc } from "./forge/chain.js";

export const SIGN_CSP =
  "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

const isAddr = (a) => typeof a === "string" && /^0x[0-9a-fA-F]{40}$/.test(a);
const units = (usd) => BigInt(Math.round(Number(usd) * 1e6));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const last40 = (hex) => "0x" + hex.slice(-40);
// The Bot's key pays the network fee for each payment in ETH (about 0.000005 ETH on Robinhood Chain, Dec 2026).
export const BOT_GAS_WEI = 300000000000000n; // 0.0003 ETH

// Where the Safe and its Roles module will land: asked of the chain itself by simulating the two deployments.
async function predict(owner, saltNonce) {
  const c1 = { from: owner, ...createSafeCall(owner, saltNonce) };
  const a = await rpc("eth_simulateV1", [{ blockStateCalls: [{ calls: [c1] }], validation: false }, "latest"]);
  if (a[0].calls[0].status !== "0x1") throw new Error("Safe deployment would fail");
  const safe = last40(a[0].calls[0].returnData);
  const c2 = { from: owner, ...deployRolesCall(safe, saltNonce) };
  const b = await rpc("eth_simulateV1", [{ blockStateCalls: [{ calls: [c1, c2] }], validation: false }, "latest"]);
  if (b[0].calls[1].status !== "0x1") throw new Error("Roles deployment would fail");
  return { safe, roles: last40(b[0].calls[1].returnData), c1, c2 };
}

export async function planSetup({ owner, bot, payees, perPaymentUsd, dailyUsd, saltNonce }) {
  const head = await rpc("eth_getBlockByNumber", ["latest", false]);
  const now = Number(BigInt(head.timestamp));
  const { safe, roles, c1, c2 } = await predict(owner, saltNonce);
  const rules = { safe, roles, bot, payees: [...payees, bot], perPaymentMax: units(perPaymentUsd), dailyLimit: units(dailyUsd), refillFrom: now - (now % 86400) };
  const install = execByOwnerCall({ safe, owner, to: ADDR.multiSendCallOnly, data: multiSendData(ruleSetCalls(rules)), operation: 1 });
  // The whole setup, simulated before the owner signs anything.
  const sim = await rpc("eth_simulateV1", [{ blockStateCalls: [{ calls: [c1, c2, { from: owner, ...install }] }], validation: false }, "latest"]);
  if (!sim[0].calls.every((c) => c.status === "0x1")) throw new Error("setup would fail on chain");
  return {
    kind: "setup",
    owner,
    safe,
    summary: [
      `Your Safe: ${safe} (you are its only owner)`,
      `Your Bot's key: ${bot} (it can only pay the addresses below)`,
      `Approved payees: ${payees.join(", ")}`,
      `Up to $${Number(perPaymentUsd).toFixed(2)} per payment, $${Number(dailyUsd).toFixed(2)} per day, refilled at 00:00 UTC`,
    ],
    steps: [
      { title: "Create your Safe", to: c1.to, data: c1.data },
      { title: "Add the rules module", to: c2.to, data: c2.data },
      { title: "Install the rules (one Safe transaction)", to: install.to, data: install.data },
      { title: "Give your Bot gas money: 0.0003 ETH, enough for about 60 payments", to: bot, data: "0x", value: "0x" + BOT_GAS_WEI.toString(16) },
    ],
  };
}

export function planApprove({ owner, safe, to, amountUsd }) {
  const tx = execByOwnerCall({ safe, owner, to: ADDR.usdg, data: transferData(to, units(amountUsd)) });
  return { kind: "approve", owner, safe, summary: [`Pay $${Number(amountUsd).toFixed(2)} USDG from your Safe to ${to}`], steps: [{ title: "Approve this payment", ...tx }] };
}

export function planPause({ owner, safe, roles, bot }) {
  const data = encodeCall(SEL.assignRoles, ["address", { array: "bytes32" }, { array: "bool" }], [bot, [ROLE_BOT], [false]]);
  const tx = execByOwnerCall({ safe, owner, to: roles, data });
  return { kind: "pause", owner, safe, summary: [`Take the spending role away from your Bot's key ${bot}`, "It can pay nothing until you give the role back."], steps: [{ title: "Pause the Bot", ...tx }] };
}

export function signPageHtml(plan) {
  const json = JSON.stringify({ chainId: "0x1237", owner: plan.owner, steps: plan.steps }).replace(/</g, "\\u003c");
  const title = { setup: "Set up your Munio Safe", approve: "Approve a payment", pause: "Pause your Bot" }[plan.kind];
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Munio: ${esc(title)}</title>
<style>body{margin:0;background:#0E0C0A;color:#F6F1E7;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}main{max-width:640px;margin:0 auto;padding:40px 22px}
h1{font-size:26px;margin:0 0 6px}p.sub{color:#a39b8f;margin:0 0 22px}ul{padding-left:18px}li{margin:4px 0}code{font:13px ui-monospace,Menlo,monospace;word-break:break-all}
ol{padding:0;list-style:none;counter-reset:s}ol li{counter-increment:s;border:1px solid #2a2622;border-radius:10px;padding:12px 14px;margin:10px 0;display:flex;justify-content:space-between;gap:10px;align-items:center}
ol li:before{content:counter(s);color:#FF5B1F;font-weight:700;margin-right:8px}button{font:inherit;background:#FF5B1F;color:#0E0C0A;border:0;border-radius:8px;padding:8px 14px;font-weight:600;cursor:pointer}
button[disabled]{opacity:.4;cursor:default}.done{color:#2f9e5b}.err{color:#d14343}small{color:#a39b8f}</style></head>
<body><main>
<h1>${esc(title)}</h1>
<p class="sub">Every transaction below is signed by you, in your own wallet. Munio never holds your money or your main key.</p>
<ul>${plan.summary.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
<p><button id="connect" type="button">Connect your wallet</button> <small id="account"></small></p>
<ol>${plan.steps.map((s, i) => `<li><span>${esc(s.title)}<br><small><code>to ${esc(s.to)}</code></small></span><button type="button" data-step="${i}" disabled>Sign</button></li>`).join("")}</ol>
<p id="status"><small>Robinhood Chain (chain id 4663). Check every address in your wallet before you sign.</small></p>
<script id="plan" type="application/json">${json}</script>
<script src="/assets/sign.js" defer></script>
</main></body></html>`;
}

// /sign?kind=setup&owner=..&bot=..&payees=a,b&per=0.5&day=5   (pause and approve take their own fields)
export async function signRoute(url) {
  const q = url.searchParams;
  const kind = q.get("kind");
  const owner = q.get("owner");
  const bad = (msg) => new Response(msg, { status: 400, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  if (!isAddr(owner)) return bad("owner must be an address");
  let plan;
  if (kind === "setup") {
    const bot = q.get("bot");
    const payees = (q.get("payees") || "").split(",").filter(Boolean);
    const per = Number(q.get("per"));
    const day = Number(q.get("day"));
    if (!isAddr(bot) || !payees.length || !payees.every(isAddr) || !(per > 0) || !(day >= per)) return bad("bot, payees, per and day are required");
    plan = await planSetup({ owner, bot, payees, perPaymentUsd: per, dailyUsd: day, saltNonce: BigInt(q.get("salt") || Date.now()) });
  } else if (kind === "approve") {
    if (!isAddr(q.get("safe")) || !isAddr(q.get("to")) || !(Number(q.get("usd")) > 0)) return bad("safe, to and usd are required");
    plan = planApprove({ owner, safe: q.get("safe"), to: q.get("to"), amountUsd: Number(q.get("usd")) });
  } else if (kind === "pause") {
    if (!isAddr(q.get("safe")) || !isAddr(q.get("roles")) || !isAddr(q.get("bot"))) return bad("safe, roles and bot are required");
    plan = planPause({ owner, safe: q.get("safe"), roles: q.get("roles"), bot: q.get("bot") });
  } else return bad("unknown kind");
  return new Response(signPageHtml(plan), { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store, no-transform", "Content-Security-Policy": SIGN_CSP, "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" } });
}
