// Reads a Munio Safe's rules and state straight from the chain. No database: the chain is the record.
// Works in the Workers runtime (fetch only). Topic and selector constants are checked in the tests.
import { ADDR, SEL, ROLE_BOT, ALLOWANCE_DAILY, Op } from "./rules.js";

export const RPC_URL = "https://rpc.mainnet.chain.robinhood.com";
export const TOPIC = {
  // ScopeFunction(bytes32,address,bytes4,(uint8,uint8,uint8,bytes)[],uint8)
  scopeFunction: "0x4f6c340456f64db31a3d003c1224ba1de058557b1cdf71f21ae48ce4a4f64f52",
};

const strip = (h) => String(h).replace(/^0x/i, "").toLowerCase();
const words = (hex) => strip(hex).match(/.{64}/g) || [];
const toBig = (w) => BigInt("0x" + (w || "0"));
const toAddr = (w) => "0x" + w.slice(24);

// The public node sometimes answers "upstream connect error" or "failed to call backend endpoint": one retry for those.
export async function rpc(method, params, url = RPC_URL, tries = 2) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
      const text = await r.text();
      let j;
      try { j = JSON.parse(text); } catch { throw Object.assign(new Error(`${method}: node unavailable`), { transient: true }); }
      if (j.error) throw Object.assign(new Error(`${method}: ${j.error.message || JSON.stringify(j.error)}`), { transient: /backend|upstream|timeout|rate|too many/i.test(JSON.stringify(j.error)) });
      return j.result;
    } catch (e) {
      if (!e.transient || i >= tries) throw e;
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
}

export async function usdgBalance(owner, url) {
  return toBig(strip(await rpc("eth_call", [{ to: ADDR.usdg, data: "0x" + SEL.balanceOf + strip(owner).padStart(64, "0") }, "latest"], url)));
}

// Roles v2 allowances(key): (refill, maxRefill, period, balance, timestamp). `available` applies the refill the
// contract would apply at `now`, the same way the contract accrues it.
export function decodeAllowance(hex, now) {
  const [refill, maxRefill, period, balance, timestamp] = words(hex).map(toBig);
  let available = balance;
  if (period > 0n && BigInt(now) > timestamp) {
    const intervals = (BigInt(now) - timestamp) / period;
    if (available < maxRefill) available = available + refill * intervals > maxRefill ? maxRefill : available + refill * intervals;
  }
  return { refill, maxRefill, period, balance, timestamp, available, spent: maxRefill > available ? maxRefill - available : 0n };
}

// ScopeFunction(bytes32 roleKey, address target, bytes4 selector, (uint8,uint8,uint8,bytes)[] conditions, uint8 options)
export function decodeScopeFunction(dataHex) {
  const d = strip(dataHex);
  const w = (byteOffset) => d.slice(byteOffset * 2, byteOffset * 2 + 64);
  const roleKey = "0x" + w(0);
  const target = toAddr(w(32));
  const selector = w(64).slice(0, 8);
  const arr = Number(toBig(w(96))); // offset of the conditions array
  const options = Number(toBig(w(128)));
  const n = Number(toBig(w(arr)));
  const base = arr + 32;
  const conditions = [];
  for (let i = 0; i < n; i++) {
    const t = base + Number(toBig(w(base + 32 * i)));
    const len = Number(toBig(w(t + Number(toBig(w(t + 96))))));
    const start = t + Number(toBig(w(t + 96))) + 32;
    conditions.push({
      parent: Number(toBig(w(t))),
      paramType: Number(toBig(w(t + 32))),
      operator: Number(toBig(w(t + 64))),
      compValue: "0x" + d.slice(start * 2, start * 2 + len * 2),
    });
  }
  return { roleKey, target, selector, conditions, options };
}

// Turns Munio's transfer conditions back into a policy: who may be paid, the cap per payment, the allowance key.
export function policyFromConditions(conditions) {
  const root = conditions[0];
  if (!root || root.operator !== Op.Matches) throw new Error("not a Munio transfer rule");
  const payees = conditions.filter((c) => c.operator === Op.EqualTo && (c.parent === 1 || (c.parent === 0 && conditions.indexOf(c) === 1))).map((c) => toAddr(strip(c.compValue)));
  const lt = conditions.find((c) => c.operator === Op.LessThan);
  const allowance = conditions.find((c) => c.operator === Op.WithinAllowance);
  if (!lt || !allowance) throw new Error("rule has no cap or no daily allowance");
  return { payees, perPaymentMax: toBig(strip(lt.compValue)) - 1n, allowanceKey: allowance.compValue };
}

// The live policy of a Roles module: the latest ScopeFunction for the Bot's role on USDG.transfer.
export async function readPolicy(roles, url) {
  const logs = await rpc("eth_getLogs", [{ address: roles, topics: [TOPIC.scopeFunction], fromBlock: "0x0", toBlock: "latest" }], url);
  const mine = logs
    .map((l) => decodeScopeFunction(l.data))
    .filter((s) => s.roleKey === ROLE_BOT && s.target.toLowerCase() === ADDR.usdg.toLowerCase() && s.selector === SEL.transfer);
  if (!mine.length) return null;
  return policyFromConditions(mine[mine.length - 1].conditions);
}

export async function readAllowance(roles, key = ALLOWANCE_DAILY, url) {
  const [hex, head] = await Promise.all([
    rpc("eth_call", [{ to: roles, data: "0x" + SEL.allowances + strip(key) }, "latest"], url),
    rpc("eth_getBlockByNumber", ["latest", false], url),
  ]);
  return decodeAllowance(hex, BigInt(head.timestamp));
}
