// Transaction signing for the Workers runtime, no dependencies: Keccak-256, secp256k1 ECDSA (RFC 6979, low-s),
// RLP and EIP-1559 transactions. Checked in test/smoke.mjs against Node's keccak-256, OpenSSL and the EIP-155 vector.
// Keys only ever live in local variables of a single request. Nothing here logs or stores them.

// ---------- bytes ----------
export const hexToBytes = (hex) => {
  const h = String(hex).replace(/^0x/i, "");
  const s = h.length % 2 ? "0" + h : h;
  const out = new Uint8Array(s.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(s.slice(i * 2, i * 2 + 2), 16);
  return out;
};
export const bytesToHex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
const concat = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
};
const bigToBytes = (v, len) => {
  let h = BigInt(v).toString(16);
  if (h === "0") h = "";
  if (h.length % 2) h = "0" + h;
  const b = hexToBytes(h);
  if (!len) return b;
  const out = new Uint8Array(len);
  out.set(b, len - b.length);
  return out;
};
const bytesToBig = (b) => (b.length ? BigInt("0x" + bytesToHex(b)) : 0n);

// ---------- Keccak-256 ----------
const RC = [
  0x0000000000000001n, 0x0000000000008082n, 0x800000000000808an, 0x8000000080008000n, 0x000000000000808bn, 0x0000000080000001n,
  0x8000000080008081n, 0x8000000000008009n, 0x000000000000008an, 0x0000000000000088n, 0x0000000080008009n, 0x000000008000000an,
  0x000000008000808bn, 0x800000000000008bn, 0x8000000000008089n, 0x8000000000008003n, 0x8000000000008002n, 0x8000000000000080n,
  0x000000000000800an, 0x800000008000000an, 0x8000000080008081n, 0x8000000000008080n, 0x0000000080000001n, 0x8000000080008008n,
];
const ROT = [[0, 36, 3, 41, 18], [1, 44, 10, 45, 2], [62, 6, 43, 15, 61], [28, 55, 25, 21, 56], [27, 20, 39, 8, 14]]; // ROT[x][y]
const MASK = (1n << 64n) - 1n;
const rotl = (v, n) => (n === 0 ? v : ((v << BigInt(n)) | (v >> BigInt(64 - n))) & MASK);
function keccakF(A) {
  for (let round = 0; round < 24; round++) {
    const C = [0, 1, 2, 3, 4].map((x) => A[x] ^ A[x + 5] ^ A[x + 10] ^ A[x + 15] ^ A[x + 20]);
    for (let x = 0; x < 5; x++) {
      const D = C[(x + 4) % 5] ^ rotl(C[(x + 1) % 5], 1);
      for (let y = 0; y < 5; y++) A[x + 5 * y] ^= D;
    }
    const B = new Array(25);
    for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) B[y + 5 * ((2 * x + 3 * y) % 5)] = rotl(A[x + 5 * y], ROT[x][y]);
    for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) A[x + 5 * y] = B[x + 5 * y] ^ (~B[((x + 1) % 5) + 5 * y] & MASK & B[((x + 2) % 5) + 5 * y]);
    A[0] ^= RC[round];
  }
}
export function keccak256(input) {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
  const rate = 136;
  const A = new Array(25).fill(0n);
  const padded = new Uint8Array(Math.floor(bytes.length / rate + 1) * rate);
  padded.set(bytes);
  padded[bytes.length] ^= 0x01;
  padded[padded.length - 1] ^= 0x80;
  for (let off = 0; off < padded.length; off += rate) {
    for (let i = 0; i < rate / 8; i++) {
      let v = 0n;
      for (let b = 7; b >= 0; b--) v = (v << 8n) | BigInt(padded[off + i * 8 + b]);
      A[i] ^= v;
    }
    keccakF(A);
  }
  const out = new Uint8Array(32);
  for (let i = 0; i < 4; i++) {
    let v = A[i];
    for (let b = 0; b < 8; b++) { out[i * 8 + b] = Number(v & 0xffn); v >>= 8n; }
  }
  return out;
}

// ---------- secp256k1 ----------
const P = 2n ** 256n - 2n ** 32n - 977n;
const N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
const G = { x: 0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n, y: 0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n };
const mod = (a, m) => ((a % m) + m) % m;
function inv(a, m) {
  let [r0, r1, s0, s1] = [mod(a, m), m, 1n, 0n];
  while (r1) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; }
  if (r0 !== 1n) throw new Error("no inverse");
  return mod(s0, m);
}
function add(p1, p2) {
  if (!p1) return p2;
  if (!p2) return p1;
  if (p1.x === p2.x) {
    if (mod(p1.y + p2.y, P) === 0n) return null;
    const l = mod(3n * p1.x * p1.x * inv(2n * p1.y, P), P);
    const x = mod(l * l - 2n * p1.x, P);
    return { x, y: mod(l * (p1.x - x) - p1.y, P) };
  }
  const l = mod((p2.y - p1.y) * inv(p2.x - p1.x, P), P);
  const x = mod(l * l - p1.x - p2.x, P);
  return { x, y: mod(l * (p1.x - x) - p1.y, P) };
}
function mul(k, pt) {
  let r = null;
  let a = pt;
  k = mod(k, N);
  while (k > 0n) { if (k & 1n) r = add(r, a); a = add(a, a); k >>= 1n; }
  return r;
}
const pointAddress = (Q) => "0x" + bytesToHex(keccak256(concat(bigToBytes(Q.x, 32), bigToBytes(Q.y, 32))).subarray(12));

export function parseKey(hex) {
  const h = String(hex || "").trim().replace(/^0x/i, "");
  if (!/^[0-9a-fA-F]{64}$/.test(h)) throw new Error("not a private key");
  const d = BigInt("0x" + h);
  if (d === 0n || d >= N) throw new Error("not a private key");
  return d;
}
export const addressOf = (keyHex) => pointAddress(mul(parseKey(keyHex), G));

async function hmac(key, ...parts) {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, concat(...parts)));
}

// RFC 6979 deterministic ECDSA with low-s, returning the recovery id too.
export async function signDigest(digest, d) {
  const x = bigToBytes(d, 32);
  const h = bigToBytes(mod(bytesToBig(digest), N), 32);
  const z = bytesToBig(digest);
  let V = new Uint8Array(32).fill(1);
  let K = new Uint8Array(32);
  K = await hmac(K, V, Uint8Array.of(0), x, h); V = await hmac(K, V);
  K = await hmac(K, V, Uint8Array.of(1), x, h); V = await hmac(K, V);
  for (;;) {
    V = await hmac(K, V);
    const k = bytesToBig(V);
    if (k >= 1n && k < N) {
      const R = mul(k, G);
      const r = mod(R.x, N);
      let s = mod(inv(k, N) * (z + r * d), N);
      if (r !== 0n && s !== 0n) {
        let rec = Number(R.y & 1n) | (R.x >= N ? 2 : 0);
        if (s > N / 2n) { s = N - s; rec ^= 1; }
        return { r, s, rec };
      }
    }
    K = await hmac(K, V, Uint8Array.of(0)); V = await hmac(K, V);
  }
}

export function recoverAddress(digest, r, s, rec) {
  const x = r + (rec & 2 ? N : 0n);
  const a = mod(x ** 3n + 7n, P);
  let y = 1n, b = a, e = (P + 1n) / 4n;
  while (e > 0n) { if (e & 1n) y = mod(y * b, P); b = mod(b * b, P); e >>= 1n; }
  if (mod(y * y, P) !== a) throw new Error("bad signature");
  if (Number(y & 1n) !== (rec & 1)) y = P - y;
  const ri = inv(r, N);
  const z = bytesToBig(digest);
  return pointAddress(add(mul(mod(-z * ri, N), G), mul(mod(s * ri, N), { x, y })));
}

// ---------- RLP and EIP-1559 ----------
const encLen = (len, off) => {
  if (len < 56) return Uint8Array.of(off + len);
  const l = bigToBytes(len);
  return concat(Uint8Array.of(off + 55 + l.length), l);
};
export function rlp(item) {
  if (Array.isArray(item)) { const p = concat(...item.map(rlp)); return concat(encLen(p.length, 0xc0), p); }
  const b = item instanceof Uint8Array ? item : typeof item === "bigint" || typeof item === "number" ? bigToBytes(item) : hexToBytes(item);
  return b.length === 1 && b[0] < 0x80 ? b : concat(encLen(b.length, 0x80), b);
}

const fields = (tx) => [BigInt(tx.chainId), BigInt(tx.nonce), BigInt(tx.maxPriorityFeePerGas), BigInt(tx.maxFeePerGas), BigInt(tx.gas), hexToBytes(tx.to), BigInt(tx.value || 0), hexToBytes(tx.data || "0x"), []];

// Signs an EIP-1559 transaction. Returns the raw transaction, its hash and the sender recovered from the signature.
export async function signType2(tx, keyHex) {
  const d = parseKey(keyHex);
  const f = fields(tx);
  const digest = keccak256(concat(Uint8Array.of(2), rlp(f)));
  const { r, s, rec } = await signDigest(digest, d);
  const raw = concat(Uint8Array.of(2), rlp([...f, BigInt(rec), r, s]));
  return { raw: "0x" + bytesToHex(raw), hash: "0x" + bytesToHex(keccak256(raw)), from: recoverAddress(digest, r, s, rec) };
}

// A fresh random key (for a new Bot), with its address.
export function newKey() {
  for (;;) {
    const b = crypto.getRandomValues(new Uint8Array(32));
    const d = bytesToBig(b);
    if (d > 0n && d < N) return { key: "0x" + bytesToHex(b), address: pointAddress(mul(d, G)) };
  }
}
