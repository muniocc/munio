// Minimal ABI encoding, no dependencies. Enough for the calls Munio builds:
// static words (address, uintN, bool, bytesN), dynamic bytes, dynamic arrays, and tuples.

const strip = (h) => String(h).replace(/^0x/i, "").toLowerCase();
const word = (hex) => strip(hex).padStart(64, "0");
const uint = (v) => {
  const n = BigInt(v);
  if (n < 0n || n >= 1n << 256n) throw new Error(`uint out of range: ${v}`);
  return n.toString(16).padStart(64, "0");
};
const padRight = (hex) => {
  const h = strip(hex);
  return h + "0".repeat((64 - (h.length % 64)) % 64);
};

// Types: "address", "uintN", "bool", "bytesN", "bytes", "T[]" for a string T, { array: T } for any T, { tuple: [T, ...] }.
const isDynamic = (t) =>
  typeof t === "object"
    ? "array" in t || t.tuple.some(isDynamic)
    : t === "bytes" || t === "string" || t.endsWith("[]");

function encodeOne(t, v) {
  if (typeof t === "object" && "array" in t) return uint(v.length) + encodeTuple(v.map(() => t.array), v);
  if (typeof t === "object") return encodeTuple(t.tuple, v);
  if (t.endsWith("[]")) {
    const inner = t.slice(0, -2);
    return uint(v.length) + encodeTuple(v.map(() => inner), v);
  }
  if (t === "bytes") {
    const h = strip(v);
    if (h.length % 2) throw new Error("odd-length bytes");
    return uint(h.length / 2) + (h.length ? padRight(h) : "");
  }
  if (t === "address") {
    const h = strip(v);
    if (!/^[0-9a-f]{40}$/.test(h)) throw new Error(`bad address: ${v}`);
    return word(h);
  }
  if (t === "bool") return uint(v ? 1 : 0);
  if (t.startsWith("uint")) return uint(v);
  if (/^bytes([1-9]|[12][0-9]|3[0-2])$/.test(t)) {
    const size = Number(t.slice(5));
    const h = strip(v);
    if (h.length !== size * 2) throw new Error(`${t} needs ${size} bytes`);
    return padRight(h);
  }
  throw new Error(`unsupported type ${t}`);
}

// Encodes a list of values as a tuple: static values inline, dynamic ones by offset.
export function encodeTuple(types, values) {
  if (types.length !== values.length) throw new Error("types and values differ in length");
  const heads = [];
  const tails = [];
  let offset = types.length * 32;
  types.forEach((t, i) => {
    if (isDynamic(t)) {
      const body = encodeOne(t, values[i]);
      heads.push(uint(offset));
      tails.push(body);
      offset += body.length / 2;
    } else {
      heads.push(encodeOne(t, values[i]));
    }
  });
  return heads.join("") + tails.join("");
}

// selector: 8 hex chars, without 0x.
export const encodeCall = (selector, types, values) => "0x" + selector + encodeTuple(types, values);

// Plain abi.encode(...) without a selector.
export const encodeParams = (types, values) => "0x" + encodeTuple(types, values);

// Right-pads a short ASCII label to bytes32 (used for role and allowance keys).
export function label32(text) {
  const hex = [...new TextEncoder().encode(text)].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (hex.length > 64) throw new Error("label longer than 32 bytes");
  return "0x" + hex.padEnd(64, "0");
}
