// Forge rules, simulated on Robinhood Chain with eth_simulateV1: no keys, no funds, nothing sent.
// It deploys a Safe and a Zodiac Roles v2 module in a simulated block, installs Munio's rule set,
// then acts as the Bot: payments inside the rules pass, everything else is refused by the chain.
// Run: node test/forge-sim.mjs   (needs network; not part of npm test)
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { encodeCall } from "../src/forge/abi.js";
import {
  ADDR, SEL, ROLE_BOT, ALLOWANCE_DAILY, createSafeCall, deployRolesCall, ruleSetCalls, multiSendData,
  execByOwnerCall, transferData, approveData, botCall, transferConditions,
} from "../src/forge/rules.js";
import { checkPayment } from "../src/forge/check.js";
import { TOPIC, decodeScopeFunction, policyFromConditions, decodeAllowance } from "../src/forge/chain.js";
import { planSetup } from "../src/sign.js";

const RPC = process.env.RPC || "https://rpc.mainnet.chain.robinhood.com";
const keccak = (s) => createHash("keccak-256").update(s).digest("hex");
const usd = (x) => BigInt(Math.round(x * 1e6)); // USDG has 6 decimals

// 0. Selectors match their signatures.
const SIGS = {
  safeSetup: "setup(address[],uint256,address,bytes,address,address,uint256,address)",
  createProxyWithNonce: "createProxyWithNonce(address,bytes,uint256)",
  execTransaction: "execTransaction(address,uint256,bytes,uint8,uint256,uint256,uint256,address,address,bytes)",
  enableModule: "enableModule(address)", isModuleEnabled: "isModuleEnabled(address)", multiSend: "multiSend(bytes)",
  deployModule: "deployModule(address,bytes,uint256)", rolesSetUp: "setUp(bytes)", scopeTarget: "scopeTarget(bytes32,address)",
  scopeFunction: "scopeFunction(bytes32,address,bytes4,(uint8,uint8,uint8,bytes)[],uint8)",
  setAllowance: "setAllowance(bytes32,uint128,uint128,uint128,uint64,uint64)", assignRoles: "assignRoles(address,bytes32[],bool[])",
  execTransactionWithRole: "execTransactionWithRole(address,uint256,bytes,uint8,bytes32,bool)",
  transfer: "transfer(address,uint256)", approve: "approve(address,uint256)", balanceOf: "balanceOf(address)",
};
for (const [k, sig] of Object.entries(SIGS)) assert.equal(SEL[k], keccak(sig).slice(0, 8), `selector ${k}`);

const ERRORS = Object.fromEntries(
  ["ConditionViolation(uint8,bytes32)", "NotAuthorized(address)", "NoMembership()", "ModuleTransactionFailed()", "OwnableUnauthorizedAccount(address)", "AlreadyEnabledModule(address)", "SetupModulesAlreadyCalled()"].map((s) => [keccak(s).slice(0, 8), s.split("(")[0]]),
);
const STATUS = ["Ok", "DelegateCallNotAllowed", "TargetAddressNotAllowed", "FunctionNotAllowed", "SendNotAllowed", "OrViolation", "NorViolation", "ParameterNotAllowed", "ParameterLessThanAllowed", "ParameterGreaterThanAllowed", "ParameterNotAMatch", "NotEveryArrayElementPasses", "NoArrayElementPasses", "ParameterNotSubsetOfAllowed", "BitmaskOverflow", "BitmaskNotAllowed", "CustomConditionViolation", "AllowanceExceeded", "CallAllowanceExceeded", "EtherAllowanceExceeded"];
function reason(hex) {
  const h = (hex || "").replace(/^0x/, "");
  if (!h) return "reverted (no data)";
  const sel = h.slice(0, 8);
  if (sel === "08c379a0") { const len = parseInt(h.slice(72, 136), 16); return "Error: " + Buffer.from(h.slice(136, 136 + len * 2), "hex").toString(); }
  const name = ERRORS[sel] || "0x" + sel;
  if (name === "ConditionViolation") return `ConditionViolation(${STATUS[parseInt(h.slice(8, 72), 16)] || parseInt(h.slice(8, 72), 16)})`;
  return name;
}

// The public node sometimes answers "upstream connect error", "failed to call backend endpoint" or, when called
// too often, "Too Many Requests": retry those, waiting longer each time (2, 4, 8, 16, 30 s).
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BUSY = /backend|upstream|timeout|rate|too many|unavailable|fetch failed/i;
async function rpc(method, params, tries = 6) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) })
        .catch((e) => { throw Object.assign(new Error(`${method}: ${e.message}`), { transient: true }); });
      const text = await r.text();
      let j;
      try { j = JSON.parse(text); } catch { throw Object.assign(new Error(`${method}: node said ${text.slice(0, 60)}`), { transient: true }); }
      if (j.error) throw Object.assign(new Error(`${method}: ${JSON.stringify(j.error)}`), { transient: BUSY.test(JSON.stringify(j.error)) });
      return j.result;
    } catch (e) {
      if (!e.transient || i >= tries) throw e;
      await sleep(Math.min(2000 * 2 ** (i - 1), 30000));
    }
  }
}
const simulate = (blocks) => rpc("eth_simulateV1", [{ blockStateCalls: blocks, validation: false }, "latest"]);
const asAddr = (hex) => "0x" + hex.slice(-40);

// Made-up addresses: nobody holds these keys, and they never touch the chain for real.
const OWNER = "0x00000000000000000000000000000000000a11ce";
const BOT = "0x0000000000000000000000000000000000000b07"; // the Bot's key; its address is also its spending pocket
const SERVICE = "0x000000000000000000000000000000000005e7c1"; // an approved service
const STRANGER = "0x00000000000000000000000000000000000ba0d0"; // an address the owner never approved
const SALT = BigInt("0x" + keccak("munio-forge-sim").slice(0, 16));

const head = await rpc("eth_getBlockByNumber", ["latest", false]);
const now = Number(BigInt(head.timestamp));
const midnight = now - (now % 86400);

// 1. Where the Safe and the Roles module land (CREATE2, so the same in every later simulation).
const c1 = { from: OWNER, ...createSafeCall(OWNER, SALT) };
let r = await simulate([{ calls: [c1] }]);
assert.equal(r[0].calls[0].status, "0x1", "Safe deploys: " + reason(r[0].calls[0].returnData));
const SAFE = asAddr(r[0].calls[0].returnData);
const c2 = { from: OWNER, ...deployRolesCall(SAFE, SALT) };
r = await simulate([{ calls: [c1, c2] }]);
assert.equal(r[0].calls[1].status, "0x1", "Roles deploys: " + reason(r[0].calls[1].returnData));
const ROLES = asAddr(r[0].calls[1].returnData);

// 2. Pretend USDG for the Safe: inside the simulation, an existing USDG holder sends 100 USDG to the Safe's address.
//    Validation is off, so the simulated sender needs no key. Nothing is sent for real.
const TRANSFER_TOPIC = "0x" + keccak("Transfer(address,address,uint256)");
const latest = BigInt(head.number);
const logs = await rpc("eth_getLogs", [{ address: ADDR.usdg, topics: [TRANSFER_TOPIC], fromBlock: "0x" + (latest - 500n).toString(16), toBlock: "latest" }]);
const seen = [...new Set(logs.map((l) => "0x" + l.topics[2].slice(-40)))].slice(-60);
let HOLDER = null;
let best = 0n;
const START = usd(100);
for (const a of seen) {
  const bal = BigInt(await rpc("eth_call", [{ to: ADDR.usdg, data: encodeCall(SEL.balanceOf, ["address"], [a]) }, "latest"]));
  if (bal > best) { best = bal; HOLDER = a; }
  if (best >= START) break; // one holder with $100 is enough; fewer calls keep the public node from turning us away
}
assert.ok(HOLDER && best >= START, "found a USDG holder with at least 100 USDG, best: " + Number(best) / 1e6);
const fund = { from: HOLDER, to: ADDR.usdg, data: transferData(SAFE, START) };

// 3. The full run.
const rules = { safe: SAFE, roles: ROLES, bot: BOT, payees: [SERVICE, BOT], perPaymentMax: usd(0.5), dailyLimit: usd(5), refillFrom: midnight };
const install = { from: OWNER, ...execByOwnerCall({ safe: SAFE, owner: OWNER, to: ADDR.multiSendCallOnly, data: multiSendData(ruleSetCalls(rules)), operation: 1 }) };
const pay = (to, x) => ({ from: BOT, ...botCall(ROLES, ADDR.usdg, transferData(to, usd(x))) });
const steps = [
  ["(simulation only) a USDG holder sends the Safe $100", true, fund],
  ["owner creates the Safe", true, c1],
  ["owner adds the Roles module", true, c2],
  ["owner installs the rules (one Safe transaction)", true, install],
  ["Bot pays an approved service $0.40", true, pay(SERVICE, 0.4), { to: SERVICE, x: 0.4 }],
  ["Bot pays an address nobody approved $0.10", "OrViolation", pay(STRANGER, 0.1), { to: STRANGER, x: 0.1 }],
  ["Bot pays an approved service $0.60 (cap is $0.50)", "ParameterGreaterThanAllowed", pay(SERVICE, 0.6), { to: SERVICE, x: 0.6 }],
  ["Bot tries approve() instead of transfer()", "FunctionNotAllowed", { from: BOT, ...botCall(ROLES, ADDR.usdg, approveData(STRANGER, usd(1))) }],
  ["Bot refills its own pocket $0.50", true, pay(BOT, 0.5), { to: BOT, x: 0.5 }],
  ...Array.from({ length: 8 }, (_, i) => [`Bot pays $0.50 (#${i + 1} of 8, spent ${(0.9 + 0.5 * (i + 1)).toFixed(2)})`, true, pay(SERVICE, 0.5), { to: SERVICE, x: 0.5 }]),
  ["Bot pays $0.50 more: $5.40 would pass the $5.00 day", "AllowanceExceeded", pay(SERVICE, 0.5), { to: SERVICE, x: 0.5 }],
  ["Bot tries to change its own rules", "OwnableUnauthorizedAccount", { from: BOT, to: ROLES, data: ruleSetCalls(rules)[3].data }],
  ["Bot tries to move money as if it owned the Safe", "GS026", { from: BOT, ...execByOwnerCall({ safe: SAFE, owner: BOT, to: ADDR.usdg, data: transferData(STRANGER, usd(1)) }) }],
  ["owner withdraws $10 from the Safe", true, { from: OWNER, ...execByOwnerCall({ safe: SAFE, owner: OWNER, to: ADDR.usdg, data: transferData(OWNER, usd(10)) }) }],
];
const nextDay = midnight + 86400 + 60;
const day2 = [["Next day after 00:00 UTC: Bot pays $0.50 again", true, pay(SERVICE, 0.5), { to: SERVICE, x: 0.5 }]];
const views = [SERVICE, BOT, SAFE].map((a) => ({ from: OWNER, to: ADDR.usdg, data: encodeCall(SEL.balanceOf, ["address"], [a]) }));
const allowanceView = { from: OWNER, to: ROLES, data: "0x" + SEL.allowances + ALLOWANCE_DAILY.slice(2) };
views.push(allowanceView); // read-only calls, not counted as scenarios

r = await simulate([
  { calls: [...steps.map((s) => s[2]), allowanceView] }, // block time: the node's own, just after the latest block
  { blockOverrides: { time: "0x" + nextDay.toString(16) }, calls: [...day2.map((s) => s[2]), ...views] },
]);

let failures = 0;
const rows = [...steps.map((s, i) => [s, r[0].calls[i]]), ...day2.map((s, i) => [s, r[1].calls[i]])];
// expect: true = must go through; a string = must be refused, for exactly that reason.
for (const [[label, expect], call] of rows) {
  const ok = call.status === "0x1";
  const data = call.returnData && call.returnData !== "0x" ? call.returnData : call.error?.data;
  const why = data ? reason(data) : call.error?.message || "reverted (no data)";
  const pass = expect === true ? ok : !ok && why.includes(expect);
  if (!pass) failures++;
  console.log(`${pass ? "PASS" : "FAIL"}  ${label}: ${ok ? "went through" : "refused, " + why}`);
}
// The check and the chain agree: what the check lets through, the chain accepts; what it holds back, the chain refuses.
const policy = { payees: rules.payees, perPaymentMax: rules.perPaymentMax, dailyLimit: rules.dailyLimit };
let agreed = 0;
for (const [list, results] of [[steps, r[0].calls], [day2, r[1].calls]]) {
  let spent = 0n; // a new day starts at zero
  list.forEach(([label, , , p], i) => {
    if (!p) return;
    const { verdict } = checkPayment({ token: ADDR.usdg, to: p.to, amount: usd(p.x) }, policy, { spent });
    const accepted = results[i].status === "0x1";
    if ((verdict === "pass") === accepted) agreed++;
    else { failures++; console.log(`FAIL  check says ${verdict}, chain ${accepted ? "accepted" : "refused"}: ${label}`); }
    if (accepted) spent += usd(p.x);
  });
}
console.log(`${failures ? "----" : "PASS"}  the check agrees with the chain on ${agreed} Bot payments`);
// The chain-reading layer the server uses (src/forge/chain.js) decodes what the contracts actually emitted and store.
const installLogs = r[0].calls[steps.findIndex((s) => s[2] === install)].logs;
const scope = installLogs.find((l) => l.topics[0] === TOPIC.scopeFunction);
assert.ok(scope, "install emitted ScopeFunction");
const decoded = decodeScopeFunction(scope.data);
assert.equal(decoded.roleKey, ROLE_BOT);
assert.equal(decoded.target.toLowerCase(), ADDR.usdg.toLowerCase());
assert.equal(decoded.selector, SEL.transfer);
const policyRead = policyFromConditions(decoded.conditions);
assert.deepEqual(policyRead.payees.map((p) => p.toLowerCase()).sort(), [SERVICE, BOT].map((p) => p.toLowerCase()).sort(), "payees read back from the chain");
assert.equal(policyRead.perPaymentMax, rules.perPaymentMax, "cap read back from the chain");
assert.equal(policyRead.allowanceKey, ALLOWANCE_DAILY);
const day1Allowance = decodeAllowance(r[0].calls[steps.length].returnData, BigInt(head.timestamp));
assert.equal(day1Allowance.spent, usd(4.9), "spent today read back from the chain");
assert.equal(day1Allowance.available, usd(0.1));
const day2Allowance = decodeAllowance(r[1].calls[r[1].calls.length - 1].returnData, BigInt(nextDay));
assert.equal(day2Allowance.spent, usd(0.5), "next day: refilled, then $0.50 spent");
console.log("PASS  chain reader: payees, cap and allowance key from the ScopeFunction event; spent $4.90, then $0.50 the next day");
const [svc, pocket, safeBal] = r[1].calls.slice(day2.length, day2.length + 3).map((c) => Number(BigInt(c.returnData)) / 1e6);
console.log(`\nBalances after both days: service $${svc}, Bot pocket $${pocket}, Safe $${safeBal} (started with $${Number(START) / 1e6})`);
console.log(`Simulated on Robinhood Chain on top of block ${BigInt(head.number)}. Safe ${SAFE}, Roles ${ROLES}. Conditions: ${transferConditions(rules).length} nodes.`);
// The signing page's setup plan, built and simulated by the server code against the live chain. The server's RPC
// helper retries once, as a live request should; here we can afford to wait if the public node says it is busy.
async function patiently(fn, waits = [5000, 15000, 30000, 60000]) {
  for (let i = 0; ; i++) {
    try { return await fn(); } catch (e) {
      if (i >= waits.length || !BUSY.test(String(e.message))) throw e;
      await sleep(waits[i]);
    }
  }
}
const setupPlan = await patiently(() => planSetup({ owner: OWNER, bot: BOT, payees: [SERVICE], perPaymentUsd: 0.5, dailyUsd: 5, saltNonce: SALT + 1n }));
assert.equal(setupPlan.steps.length, 4);
console.log(`PASS  sign page: the 4-step setup for a new Safe ${setupPlan.safe} simulates cleanly on chain before anyone signs`);

// One machine-readable line for anything that reports these numbers (scenario lines vs the check comparison).
const scenarioFailures = rows.filter(([[, expect], call]) => {
  const ok = call.status === "0x1";
  const data = call.returnData && call.returnData !== "0x" ? call.returnData : call.error?.data;
  const why = data ? reason(data) : call.error?.message || "";
  return expect === true ? !ok : ok || !why.includes(expect);
}).length;
console.log(`RESULT scenarios=${rows.length} passed=${rows.length - scenarioFailures} check_agreed=${agreed} block=${BigInt(head.number)}`);
if (failures) { console.log(`\n${failures} FAILED`); process.exit(1); }
console.log("\nALL PASS");
