import { LIMIT_RESET_NOTE } from "./config.js";

function pick(obj, paths) {
  for (const path of paths) {
    let v = obj;
    for (const part of path.split(".")) {
      if (v === null || v === undefined || typeof v !== "object") {
        v = undefined;
        break;
      }
      v = v[part];
    }
    if (v !== undefined && v !== null) return v;
  }
  return undefined;
}

function toNumber(v) {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  return undefined;
}

// GET /v1/me field names are not fully documented, so read the likely keys and keep what is found.
export function summarizeMe(me) {
  const m = me && typeof me === "object" ? me : {};
  const status = pick(m, ["status", "agent.status", "policy.status"]);
  const paused = pick(m, ["paused", "policy.paused", "agent.paused"]);
  return {
    name: pick(m, ["name", "agent.name", "key.name"]),
    status: typeof status === "string" ? status : paused === true ? "paused" : "active",
    availableUsd: toNumber(pick(m, ["available_usd", "availableUsd", "balance_usd", "balanceUsd"])),
    dailyLimitUsd: toNumber(
      pick(m, ["policy.dailyUsd", "policy.daily_usd", "daily_usd", "dailyUsd", "limit.daily_usd", "limit_usd", "limit"]),
    ),
    spentTodayUsd: toNumber(
      pick(m, ["spent_today_usd", "spentTodayUsd", "today.spent_usd", "policy.spent_today_usd", "spent_today", "today_usd"]),
    ),
    perPaymentUsd: toNumber(pick(m, ["policy.perPaymentUsd", "policy.per_payment_usd", "per_payment_usd"])),
  };
}

const usd = (v) => `$${v.toFixed(v < 1 ? 3 : 2)}`;

export function walletText(s) {
  const parts = [];
  if (s.availableUsd !== undefined) parts.push(`${usd(s.availableUsd)} left to spend`);
  if (s.spentTodayUsd !== undefined && s.dailyLimitUsd !== undefined) {
    parts.push(`spent ${usd(s.spentTodayUsd)} of the ${usd(s.dailyLimitUsd)} daily limit today`);
  } else if (s.dailyLimitUsd !== undefined) {
    parts.push(`daily limit ${usd(s.dailyLimitUsd)}`);
  }
  parts.push(`status ${s.status}`);
  return (
    `Bot wallet: ${parts.join(", ")}. ` +
    `The owner sets the limits; this Bot cannot raise them or withdraw. ${LIMIT_RESET_NOTE}`
  );
}
