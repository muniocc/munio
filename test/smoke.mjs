// Site and route tests. No network, no real keys, nothing leaves this machine.
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import { readFileSync, statSync } from "node:fs";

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

console.log("ALL PASS");
