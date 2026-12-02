import { CSS } from "./style.js";
import { BRAND, HOW, PRICES, SAFETY, FAQ, setupMessage } from "./copy.js";
import { FAVICON_SVG, WORDMARK_SVG, OG_PNG_B64, APPLE_TOUCH_PNG_B64 } from "./assets.js";

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Static pages: no scripts, no cookies, no outside requests.
export const SECURITY_HEADERS = {
  "Content-Security-Policy":
    "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  "Strict-Transport-Security": "max-age=15552000",
  "X-Frame-Options": "DENY",
};

const NAV = [
  ["/#how", "How it works"],
  ["/safety", "Safety"],
  ["/start", "Start"],
];

function layout({ title, description, path, origin, body }) {
  const fullTitle = title ? `${title} · ${BRAND.name}` : `${BRAND.name}: ${BRAND.tagline}`;
  const url = `${origin}${path}`;
  const nav = NAV.map(([href, label]) => {
    const current = href === path ? ' aria-current="page"' : "";
    return `<a href="${href}"${current}>${esc(label)}</a>`;
  }).join("");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#0D0F12">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(BRAND.name)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(origin)}/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="${esc(BRAND.xHandle)}">
<style>${CSS}</style>
</head>
<body>
<header class="top"><div class="wrap"><a class="brand" href="/" aria-label="${esc(BRAND.name)} home">${WORDMARK_SVG}</a><nav>${nav}</nav></div></header>
${body}
<footer><div class="wrap"><div><a href="${esc(BRAND.x)}">X ${esc(BRAND.xHandle)}</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="mailto:${esc(BRAND.email)}">${esc(BRAND.email)}</a></div><div>${esc(BRAND.disclaimer)}</div></div></footer>
</body>
</html>`;
}

function home(origin) {
  const how = HOW.map(
    (h, i) => `<div class="card"><div class="n">0${i + 1}</div><h3>${esc(h.title)}</h3><p>${esc(h.text)}</p></div>`,
  ).join("");
  const prices = PRICES.map(
    (p) => `<tr><td>${esc(p.name)}<small>${esc(p.note)}</small></td><td>${esc(p.price)}</td></tr>`,
  ).join("");
  const safety = SAFETY.map((s) => `<li>${esc(s)}</li>`).join("");
  const faq = FAQ.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("");
  const body = `
<div class="hero"><div class="wrap">
<h1>Equip your Bot<span class="dot">.</span></h1>
<p class="lead">${esc(BRAND.oneLiner)}</p>
<div class="cta"><a class="btn primary" href="/start">Add to Grok Bot</a><a class="btn ghost" href="/safety">How it stays safe</a></div>
<p class="note">${esc(BRAND.disclaimer)}</p>
</div></div>
<section id="how"><div class="wrap"><h2>How it works</h2><div class="grid3">${how}</div></div></section>
<section><div class="wrap"><h2>What your Bot can pay for</h2><table class="price">${prices}</table><p class="note">List prices of the tools on Raeto. Paid per call, only when the call works.</p></div></section>
<section><div class="wrap"><h2>Safe by default</h2><ul class="checks">${safety}</ul></div></section>
<section><div class="wrap"><h2>Built in public</h2><p class="prose">We ship something every day and post it on X. Numbers come from the chain, not from screenshots. Follow <a href="${esc(BRAND.x)}">${esc(BRAND.xHandle)}</a>.</p></div></section>
<section><div class="wrap"><h2>Questions</h2>${faq}</div></section>`;
  return layout({
    title: "",
    description: BRAND.oneLiner,
    path: "/",
    origin,
    body,
  });
}

function start(origin) {
  const msg = setupMessage(origin);
  const deep = `grokbot://app/v1/prompt?text=${encodeURIComponent(msg)}`;
  const body = `<div class="wrap prose">
<h1>Add Munio to your Grok Bot</h1>
<p>About five minutes. You need a Grok Bot and a few dollars.</p>
<ol class="steps">
<li><b>Open a small wallet.</b> Sign in at <a href="https://raeto.cc">raeto.cc</a>, add a few dollars, and create an agent wallet with a daily limit. Copy its agent key.</li>
<li><b>Send your Bot the setup message.</b> On a device with Grok Bot, tap <a class="btn primary" href="${esc(deep)}">Open in Grok Bot</a> or copy this:
<pre class="copy">${esc(msg)}</pre></li>
<li><b>Paste the key into the secure card.</b> When the Bot asks, paste the agent key into its secure secret card. The key is never shown to the Bot or written into the chat.</li>
<li><b>Ask to see the wallet.</b> Say "show my wallet". The card shows what's left, what was spent today and the daily limit.</li>
</ol>
<p class="note">Start small. Put in only what you would be fine losing. Munio is free; your Bot pays per call from its own wallet.</p>
</div>`;
  return layout({
    title: "Start",
    description: "Add a spending wallet to your Grok Bot in about five minutes.",
    path: "/start",
    origin,
    body,
  });
}

function safety(origin) {
  const body = `<div class="wrap prose">
<h1>How Munio stays safe</h1>
<p>Bots that can spend money should not hold your card. Munio gives your Bot a separate wallet with hard limits, and keeps nothing of yours.</p>
<h2>Limits your Bot can't change</h2>
<p>The daily limit and pause switch live on the wallet's account. They are checked on every call and every payment. Your Bot's key can spend inside the limit; it cannot raise the limit, unpause itself or move money out.</p>
<h2>Nothing stored on Munio</h2>
<p>Munio's server keeps no keys, no balances and no request logs. Each request carries the key from your Bot to the wallet account and back. If Munio disappeared tomorrow, your money would still be in your wallet account.</p>
<h2>Your card stays yours</h2>
<p>Your Bot never sees your bank card. It can only spend what you deliberately put in its wallet.</p>
<h2>What can still go wrong</h2>
<ul>
<li>The wallet account is run by Raeto. Keep balances small.</li>
<li>Anyone who gets your wallet key can spend up to the daily limit. Pause the wallet and make a new key if you think it leaked.</li>
<li>Fake copies of Munio may appear. The only address is <span class="mono">munio.cc</span> and the only account is <a href="${esc(BRAND.x)}">${esc(BRAND.xHandle)}</a>. We never DM first and never ask for keys or seed phrases.</li>
</ul>
<p>Found a security problem? Write to <a href="mailto:${esc(BRAND.email)}">${esc(BRAND.email)}</a>.</p>
</div>`;
  return layout({ title: "Safety", description: "How Munio keeps your Bot's spending safe.", path: "/safety", origin, body });
}

function privacy(origin) {
  const body = `<div class="wrap prose">
<h1>Privacy</h1>
<p>No accounts, no cookies, no analytics, no tracking pixels. This site loads nothing from other sites.</p>
<p>Munio's server does not store requests, keys or balances. Requests pass through Cloudflare, which hosts this site, and calls your Bot makes go to the wallet account on Raeto.</p>
<p>Questions: <a href="mailto:${esc(BRAND.email)}">${esc(BRAND.email)}</a>.</p>
</div>`;
  return layout({ title: "Privacy", description: "Munio stores nothing and tracks nothing.", path: "/privacy", origin, body });
}

function terms(origin) {
  const body = `<div class="wrap prose">
<h1>Terms</h1>
<p>Munio is provided as is, without warranties. Use it at your own risk and with small amounts.</p>
<p>Nothing here is financial advice. Munio does not hold your funds; your wallet account and the tools your Bot pays for are run by third parties under their own rules.</p>
<p>${esc(BRAND.disclaimer)}</p>
</div>`;
  return layout({ title: "Terms", description: "Terms of use for Munio.", path: "/terms", origin, body });
}

function notFound(origin) {
  const body = `<div class="wrap prose"><h1>Not here</h1><p><a href="/">Back to Munio</a></p></div>`;
  return layout({ title: "Not found", description: BRAND.oneLiner, path: "/404", origin, body });
}

function b64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const HTML = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300", ...SECURITY_HEADERS };
const PAGES = { "/": home, "/start": start, "/safety": safety, "/privacy": privacy, "/terms": terms };

// Returns a Response for site paths, or null if the path is not a site page.
export function sitePage(url, method) {
  if (method !== "GET" && method !== "HEAD") return null;
  const origin = url.origin;
  const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, "") : url.pathname;
  if (PAGES[path]) return new Response(PAGES[path](origin), { headers: HTML });
  if (path === "/favicon.svg")
    return new Response(FAVICON_SVG, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" } });
  if (path === "/og.png")
    return new Response(b64ToBytes(OG_PNG_B64), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" } });
  if (path === "/apple-touch-icon.png")
    return new Response(b64ToBytes(APPLE_TOUCH_PNG_B64), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" } });
  if (path === "/robots.txt")
    return new Response("User-agent: *\nAllow: /\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  if (path === "/.well-known/security.txt")
    return new Response(`Contact: mailto:${BRAND.email}\nPreferred-Languages: en\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return null;
}

export function notFoundPage(url) {
  return new Response(notFound(url.origin), { status: 404, headers: HTML });
}
