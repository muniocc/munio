// Munio rule set: a Safe owned by the person, a Zodiac Roles v2 module on it, and one role for the Bot.
// Everything here only builds calldata. Nothing signs, nothing sends.
// Contracts are the audited deployments already on Robinhood Chain (chain id 4663), same bytecode as Ethereum.
import { encodeCall, encodeParams, label32 } from "./abi.js";

export const CHAIN_ID = 4663;

export const ADDR = {
  safeSingletonL2: "0x29fcB43b46531BcA003ddC8FCB67FFE91900C762", // Safe 1.4.1 (L2)
  safeProxyFactory: "0x4e1DCf7AD4e460CfD30791CCC4F9c8a4f820ec67", // SafeProxyFactory 1.4.1
  fallbackHandler: "0xfd0732Dc9E303f09fCEf3a7388Ad10A83459Ec99", // CompatibilityFallbackHandler 1.4.1
  multiSendCallOnly: "0x9641d764fc13c8B624c04430C7356C1C7C8102e2", // MultiSendCallOnly 1.4.1
  moduleProxyFactory: "0x000000000000aDdB49795b0f9bA5BC298cDda236", // Zodiac ModuleProxyFactory
  rolesMastercopy: "0xF2964CE6161ce0e75964Fe7927cE114cb0B283D5", // Zodiac Roles 2.1.1 (patched; 2.1.0 at 0x9646...D337 must not be used)
  usdg: "0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168", // Global Dollar (USDG), 6 decimals
};
const ZERO = "0x0000000000000000000000000000000000000000";

// Function selectors (checked against keccak-256 in test/forge-sim.mjs).
export const SEL = {
  safeSetup: "b63e800d", // setup(address[],uint256,address,bytes,address,address,uint256,address)
  createProxyWithNonce: "1688f0b9", // createProxyWithNonce(address,bytes,uint256)
  execTransaction: "6a761202", // execTransaction(address,uint256,bytes,uint8,uint256,uint256,uint256,address,address,bytes)
  enableModule: "610b5925", // enableModule(address)
  isModuleEnabled: "2d9ad53d", // isModuleEnabled(address)
  multiSend: "8d80ff0a", // multiSend(bytes)
  deployModule: "f1ab873c", // deployModule(address,bytes,uint256)
  rolesSetUp: "a4f9edbf", // setUp(bytes)
  scopeTarget: "0c6c76b8", // scopeTarget(bytes32,address)
  scopeFunction: "7508dd98", // scopeFunction(bytes32,address,bytes4,(uint8,uint8,uint8,bytes)[],uint8)
  setAllowance: "a8ec43ee", // setAllowance(bytes32,uint128,uint128,uint128,uint64,uint64)
  assignRoles: "957ed2b3", // assignRoles(address,bytes32[],bool[])
  execTransactionWithRole: "c6fe8747", // execTransactionWithRole(address,uint256,bytes,uint8,bytes32,bool)
  transfer: "a9059cbb", // transfer(address,uint256)
  approve: "095ea7b3", // approve(address,uint256)
  balanceOf: "70a08231", // balanceOf(address)
  allowances: "5e7c9fe8", // allowances(bytes32) on Roles v2: (refill, maxRefill, period, balance, timestamp)
  getModulesPaginated: "cc2f8452", // getModulesPaginated(address,uint256) on the Safe
  avatar: "5aef7de6", // avatar() on a Zodiac module
  getOwners: "a0e67e2b", // getOwners() on the Safe
};

// Zodiac Roles v2 enums.
export const ParamType = { None: 0, Static: 1, Dynamic: 2, Tuple: 3, Array: 4, Calldata: 5, AbiEncoded: 6 };
export const Op = { Pass: 0, And: 1, Or: 2, Nor: 3, Matches: 5, EqualTo: 16, GreaterThan: 17, LessThan: 18, WithinAllowance: 28 };
export const ExecOptions = { None: 0, Send: 1, DelegateCall: 2, Both: 3 };

export const ROLE_BOT = label32("munio.bot");
export const ALLOWANCE_DAILY = label32("munio.daily");

const uintWord = (v) => encodeParams(["uint256"], [v]);
const addrWord = (a) => encodeParams(["address"], [a]);
const CONDITIONS = { array: { tuple: ["uint8", "uint8", "uint8", "bytes"] } };

// Conditions for USDG.transfer(to, amount), breadth-first as Roles v2 expects:
//   to:     one of the approved payees (the Bot's spending pocket is one of them)
//   amount: at most perPaymentMax, and drawn from the daily allowance
export function transferConditions({ payees, perPaymentMax }) {
  const unique = [...new Set(payees.map((p) => p.toLowerCase()))];
  if (!unique.length) throw new Error("at least one payee");
  const single = unique.length === 1;
  const flat = [
    { parent: 0, paramType: ParamType.Calldata, operator: Op.Matches, compValue: "0x" },
    single
      ? { parent: 0, paramType: ParamType.Static, operator: Op.EqualTo, compValue: addrWord(unique[0]) }
      : { parent: 0, paramType: ParamType.None, operator: Op.Or, compValue: "0x" },
    { parent: 0, paramType: ParamType.None, operator: Op.And, compValue: "0x" },
  ];
  if (!single) for (const p of unique) flat.push({ parent: 1, paramType: ParamType.Static, operator: Op.EqualTo, compValue: addrWord(p) });
  flat.push({ parent: 2, paramType: ParamType.Static, operator: Op.LessThan, compValue: uintWord(BigInt(perPaymentMax) + 1n) });
  flat.push({ parent: 2, paramType: ParamType.Static, operator: Op.WithinAllowance, compValue: ALLOWANCE_DAILY });
  return flat;
}

// Safe.setup for a 1-of-1 Safe owned by `owner`.
export const safeSetupData = (owner) =>
  encodeCall(SEL.safeSetup, [{ array: "address" }, "uint256", "address", "bytes", "address", "address", "uint256", "address"], [[owner], 1, ZERO, "0x", ADDR.fallbackHandler, ZERO, 0, ZERO]);

export const createSafeCall = (owner, saltNonce) => ({
  to: ADDR.safeProxyFactory,
  data: encodeCall(SEL.createProxyWithNonce, ["address", "bytes", "uint256"], [ADDR.safeSingletonL2, safeSetupData(owner), saltNonce]),
});

// A Roles v2 proxy whose owner, avatar and target are all the Safe: only the Safe can change the rules.
export const deployRolesCall = (safe, saltNonce) => ({
  to: ADDR.moduleProxyFactory,
  data: encodeCall(SEL.deployModule, ["address", "bytes", "uint256"], [
    ADDR.rolesMastercopy,
    encodeCall(SEL.rolesSetUp, ["bytes"], [encodeParams(["address", "address", "address"], [safe, safe, safe])]),
    saltNonce,
  ]),
});

// The calls that install the rules, made by the Safe itself (bundled with MultiSendCallOnly).
export function ruleSetCalls({ safe, roles, bot, payees, perPaymentMax, dailyLimit, refillFrom }) {
  const conditions = transferConditions({ payees, perPaymentMax }).map((c) => [c.parent, c.paramType, c.operator, c.compValue]);
  return [
    { to: safe, data: encodeCall(SEL.enableModule, ["address"], [roles]) },
    { to: roles, data: encodeCall(SEL.setAllowance, ["bytes32", "uint128", "uint128", "uint128", "uint64", "uint64"], [ALLOWANCE_DAILY, dailyLimit, dailyLimit, dailyLimit, 86400, refillFrom]) },
    { to: roles, data: encodeCall(SEL.scopeTarget, ["bytes32", "address"], [ROLE_BOT, ADDR.usdg]) },
    { to: roles, data: encodeCall(SEL.scopeFunction, ["bytes32", "address", "bytes4", CONDITIONS, "uint8"], [ROLE_BOT, ADDR.usdg, "0x" + SEL.transfer, conditions, ExecOptions.None]) },
    { to: roles, data: encodeCall(SEL.assignRoles, ["address", { array: "bytes32" }, { array: "bool" }], [bot, [ROLE_BOT], [true]]) },
  ];
}

// MultiSendCallOnly packing: operation(1) to(20) value(32) length(32) data, for each call.
export function multiSendData(calls) {
  const packed = calls
    .map(({ to, value = 0n, data }) => {
      const d = data.replace(/^0x/, "");
      return "00" + to.replace(/^0x/, "").toLowerCase() + BigInt(value).toString(16).padStart(64, "0") + (d.length / 2).toString(16).padStart(64, "0") + d;
    })
    .join("");
  return encodeCall(SEL.multiSend, ["bytes"], ["0x" + packed]);
}

// Safe.execTransaction sent by the owner itself: the "pre-validated" signature (r = owner, s = 0, v = 1).
export function execByOwnerCall({ safe, owner, to, value = 0n, data, operation = 0 }) {
  const sig = "0x" + owner.replace(/^0x/, "").toLowerCase().padStart(64, "0") + "0".repeat(64) + "01";
  return {
    to: safe,
    data: encodeCall(SEL.execTransaction, ["address", "uint256", "bytes", "uint8", "uint256", "uint256", "uint256", "address", "address", "bytes"], [to, value, data, operation, 0, 0, 0, ZERO, ZERO, sig]),
  };
}

export const transferData = (to, amount) => encodeCall(SEL.transfer, ["address", "uint256"], [to, amount]);
export const approveData = (to, amount) => encodeCall(SEL.approve, ["address", "uint256"], [to, amount]);

// What the Bot sends: a call through its role. shouldRevert = true, so a refused call reverts with the reason.
export const botCall = (roles, to, data) => ({
  to: roles,
  data: encodeCall(SEL.execTransactionWithRole, ["address", "uint256", "bytes", "uint8", "bytes32", "bool"], [to, 0, data, 0, ROLE_BOT, true]),
});
