// The check: runs before a payment goes out through Munio. The Bot that wants to pay never approves itself.
// Verdicts: "pass" (pay now), "ask" (show the owner an approval card; the owner signs from their own wallet),
// "block" (never pay). Amounts are USDG base units (6 decimals) as BigInt.
// This is the off-chain layer. The on-chain rules (rules.js) still apply to every call the Bot's key makes.
import { ADDR } from "./rules.js";

const fmt = (units) => {
  const v = BigInt(units);
  const cents = (v + 5000n) / 10000n; // round to cents for display
  return `$${cents / 100n}.${(cents % 100n).toString().padStart(2, "0")}`;
};
const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

/**
 * @param {object} payment  { token, to, amount, listedPrice? }  listedPrice: what the service says it charges, if known
 * @param {object} policy   { payees, perPaymentMax, dailyLimit, maxPriceMultiple? (default 3) }
 * @param {object} today    { spent }  what already left today, read from the chain allowance
 * @returns {{ verdict: "pass"|"ask"|"block", checks: {label: string, result: "ok"|"ask"|"bad"}[] }}
 */
export function checkPayment(payment, policy, today = { spent: 0n }) {
  const checks = [];
  const add = (label, result) => checks.push({ label, result });
  const amount = BigInt(payment.amount);

  if (!same(payment.token, ADDR.usdg)) add("Only USDG can be paid", "bad");
  if (amount <= 0n) add("Amount must be above zero", "bad");

  const listed = policy.payees.some((p) => same(p, payment.to));
  add(listed ? "Payee on your list" : "Payee not on your list", listed ? "ok" : "bad");

  const cap = BigInt(policy.perPaymentMax);
  add(amount <= cap ? `Within ${fmt(cap)} per payment` : `Above ${fmt(cap)} per payment`, amount <= cap ? "ok" : "ask");

  const left = BigInt(policy.dailyLimit) - BigInt(today.spent);
  add(amount <= left ? "Inside today's limit" : `Past today's limit (${fmt(left > 0n ? left : 0n)} left)`, amount <= left ? "ok" : "ask");

  if (payment.listedPrice !== undefined) {
    const multiple = BigInt(policy.maxPriceMultiple ?? 3);
    const fair = amount <= BigInt(payment.listedPrice) * multiple;
    add(fair ? "Price matches the service's listed price" : `Price is over ${multiple}x the listed ${fmt(payment.listedPrice)}`, fair ? "ok" : "ask");
  }

  const verdict = checks.some((c) => c.result === "bad") ? "block" : checks.some((c) => c.result === "ask") ? "ask" : "pass";
  return { verdict, checks };
}
