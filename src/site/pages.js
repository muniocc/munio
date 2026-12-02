import { CSS } from "./style.js";
import { BRAND, BUILT_ON, LAYERS, RULES, PRINCIPLES, ROADMAP, FAQ, DEMO, LOG, PROGRESS, OFFICIAL, SAFETY_NOTICE, AUDITS, AUDIT_LINKS, PROMISES, FIXES } from "./copy.js";

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Static pages: no scripts, no cookies, no outside requests. Fonts and images come from /assets on this site.
export const SECURITY_HEADERS = {
  "Content-Security-Policy":
    "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  "Strict-Transport-Security": "max-age=15552000",
  "X-Frame-Options": "DENY",
};

const NAV = [
  ["/#how", "How it works"],
  ["/#proof", "Proof"],
  ["/#road", "Roadmap"],
  ["/docs", "Docs"],
  ["/log", "Log"],
  ["/safety", "Safety"],
];

const SITE = "https://munio.cc";
// A plain link to X's post composer: no script, no tracking, nothing loads until someone clicks.
const shareLink = (text, path) =>
  `<a class="share mono" href="https://x.com/intent/post?text=${encodeURIComponent(text)}&amp;url=${encodeURIComponent(SITE + path)}">Share</a>`;
const VERDICT = { ok: "pass", bad: "block", ask: "ask you", skip: "skipped" };

// The Munio coin, in 3D with CSS only: two faces and a stack of rim layers, spun by the stylesheet.
function coin3d(size) {
  const rim = Array.from({ length: 11 }, (_, k) => `<i style="--z:${k - 5}"></i>`).join("");
  return `<div class="coin3d" style="--size:${size}px" aria-hidden="true"><div class="spin">${rim}<div class="face front">M</div><div class="face back">M</div></div></div>`;
}

// Embers rising from the forge. Fixed pseudo-random values so every render is the same.
function embers(n = 22) {
  let seed = 7;
  const r = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const out = [];
  for (let k = 0; k < n; k++) {
    const x = (24 + r() * 40).toFixed(1);
    const dx = Math.round(-60 + r() * 120);
    const t = (6 + r() * 7).toFixed(1);
    const d = (-r() * 12).toFixed(1);
    const sz = (1.5 + r() * 2.5).toFixed(1);
    out.push(`<i style="--x:${x}%;--dx:${dx}px;--t:${t}s;--d:${d}s;--s:${sz}px"></i>`);
  }
  return `<div class="embers" aria-hidden="true">${out.join("")}</div>`;
}

const MARQUEE = [
  "Check a token for one cent",
  "Pay per call in USDG",
  "Cap every day",
  "Block unknown payees",
  "Ask before big payments",
  "Never withdraw",
  "Pause in one tap",
  "Rules on-chain",
  "No self-approval",
  "Your Safe, your keys",
];
function marquee() {
  const items = MARQUEE.map((m) => `<span>${esc(m)}</span>`).join("");
  return `<div class="marquee mono" aria-hidden="true"><div class="track">${items}${items}</div></div>`;
}

function demoBlock() {
  const inputs = DEMO.map((d, i) => `<input type="radio" name="demo" id="d-${d.id}"${i === 0 ? " checked" : ""}>`).join("");
  const tabs = DEMO.map((d, i) => `<label for="d-${d.id}"><i>${["I", "II", "III", "IV"][i]}</i>${esc(d.tab)}</label>`).join("");
  const scenes = DEMO.map((d) => {
    const checks = d.check.map(([t, v], k) => `<li style="--i:${k}">${esc(t)} <span class="v-${v}">${VERDICT[v]}</span></li>`).join("");
    return `<div class="scn s-${d.id}">
<div class="ph mono"><b>What happens</b>Example</div>
<div class="msg">${esc(d.ask)}</div>
<div class="say">${esc(d.bot)}</div>
<div class="lane"><div><div class="ct mono"><span>Munio check</span></div><ul>${checks}</ul></div>
<div><div class="ct mono"><span>On-chain rules</span></div><ul><li style="--i:${d.check.length}">${esc(d.chain[0])} <span class="v-${d.chain[1]}">${VERDICT[d.chain[1]]}</span></li></ul></div></div>
<div class="result ${d.tone}">${esc(d.result)}</div></div>`;
  }).join("");
  return `<div class="demo">${inputs}<div class="tabs">${tabs}</div><div class="stage">${scenes}</div></div>`;
}

const ART = `<picture><source media="(max-width:700px)" srcset="/assets/forge-1000.jpg"><img class="art" src="/assets/forge-1920.jpg" alt="" width="1920" height="1763"></picture>`;

function topBar(path, solid) {
  const nav = NAV.map(([href, label]) => {
    const current = href === path ? ' aria-current="page"' : "";
    return `<a href="${href}"${current}>${esc(label)}</a>`;
  }).join("");
  return `<header class="top${solid ? " solid" : ""}"><nav><a class="logo" href="/" aria-label="${esc(BRAND.name)} home"><span class="coin">M</span>MUNIO</a><div class="links mono">${nav}</div><a class="btn glass" href="${esc(BRAND.x)}">Follow ${esc(BRAND.xHandle)}</a></nav></header>`;
}

function footer() {
  return `<div class="notice"><div class="w">${esc(BRAND.safetyLine).replace("munio.cc/links", '<a href="/links">munio.cc/links</a>')}</div></div>
<footer><div class="w"><div><a href="${esc(BRAND.x)}">X ${esc(BRAND.xHandle)}</a><a href="${esc(BRAND.github)}">GitHub</a><a href="/links">Links</a><a href="/log">Log</a><a href="/safety">Safety</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="mailto:${esc(BRAND.email)}">${esc(BRAND.email)}</a></div><div>${esc(BRAND.disclaimer)}</div></div></footer>`;
}

function layout({ title, description, path, origin, body, solid = true }) {
  const fullTitle = title ? `${title} · ${BRAND.name}` : `${BRAND.name}: ${BRAND.tagline}`;
  const url = `${origin}${path}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#0E0C0A">
<link rel="icon" href="/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/cinzel.woff2" as="font" type="font/woff2" crossorigin>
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
${topBar(path, solid)}
${body}
${footer()}
</body>
</html>`;
}

function home(origin) {
  const layers = LAYERS.map(
    (l) =>
      `<div class="plate"><div class="num">${esc(l.n)}</div><h3>${esc(l.title)}</h3><div class="k mono">${esc(l.kicker)}</div><p>${esc(l.text)}</p></div>`,
  ).join("");
  const rules = RULES.map(([k, v]) => `<div class="r"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("");
  const built = BUILT_ON.map((b) => `<a class="mono" href="${esc(b.href)}"><i></i>${esc(b.name)}</a>`).join("");
  const prin = PRINCIPLES.map(([h, p]) => `<div><h4>${esc(h)}</h4><p>${esc(p)}</p></div>`).join("");
  const road = ROADMAP.map(
    (r) =>
      `<div class="step"><div class="rn">${esc(r.n)}</div><div><h4>${esc(r.title)}</h4><p>${esc(r.text)}</p></div><span class="st mono${r.now ? " now" : ""}">${esc(r.status)}</span></div>`,
  ).join("");
  const faq = FAQ.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("");
  const body = `
<section class="hero" style="padding:0;border:0">
${ART}
<div class="glow" aria-hidden="true"></div>
${embers()}
<div class="hgrid">
<div>
<div class="chip mono in" style="--at:.1s"><i></i>For Grok Bot owners · Robinhood Chain</div>
<h1 class="in" style="--at:.25s">Fortify<br>your <mark>Bot</mark></h1>
<p class="lead in" style="--at:.45s">Give your Grok Bot <b>money, not your card or your keys.</b> A Safe you own on Robinhood Chain, a spending limit the chain enforces, a check before every payment, and cards right in the chat.</p>
<div class="cta in" style="--at:.6s"><a class="btn ember" href="${esc(BRAND.x)}">Follow the build →</a><a class="btn glass" href="#how">How it works</a></div>
<p class="status mono in" style="--at:.75s"><i class="live"></i>${esc(BRAND.status)}</p>
</div>
<div class="pwrap">
${coin3d(104)}
<div class="panel in" style="--at:.2s" aria-label="Example of the Munio cards inside a Grok Bot chat">
<div class="ph mono"><b>Grok Bot</b><span>&middot; Example</span></div>
<div class="msg in" style="--at:.7s">Before you buy anything, check every token that launched today.</div>
<div class="say in" style="--at:1.3s">Checked 14 tokens, paid <code>$0.14</code> from my Munio Safe. Skipping 3 that look unsafe.</div>
<div class="card in" style="--at:1.8s"><div class="ct mono"><span>Munio check · payment</span><span class="ok pop" style="--at:3.1s">● Approved</span></div>
<ul class="checks"><li class="in" style="--at:2.05s">Payee on your list<span class="pop" style="--at:2.25s">✓</span></li><li class="in" style="--at:2.3s">Within $0.50 per payment<span class="pop" style="--at:2.5s">✓</span></li><li class="in" style="--at:2.55s">Price matches market<span class="pop" style="--at:2.75s">✓</span></li><li class="in" style="--at:2.8s">Inside today's limit<span class="pop" style="--at:3s">✓</span></li></ul></div>
<div class="card in" style="--at:3.3s"><div class="ct mono"><span>Munio Safe</span><span class="ok">● Rules locked</span></div>
<div class="amt">$48.27<small>in your Safe</small></div>
<div class="bar"><i style="--at:3.6s"></i></div>
<div class="row"><span>Today $3.10</span><span>Daily limit $5.00</span></div></div>
</div>
</div>
</div>
<div class="credit mono">${esc(BRAND.artCredit)}</div>
</section>
${marquee()}

<section id="how"><div class="w">
<div class="eyebrow mono">How Munio works</div>
<h2>Four layers between your Bot and your money.</h2>
<p class="sub">Your Bot does the work. Munio makes sure the money only goes where you said.</p>
<div class="plates">${layers}</div>
</div></section>

<section id="what-if"><div class="w">
<div class="eyebrow mono">What happens if ${shareLink("What happens when a Grok Bot gets tricked into paying? With Munio: blocked by the check, then by the chain.", "/#what-if")}</div>
<h2>Try to make it lose money.</h2>
<p class="sub">Four things that happen to Bots that hold money. Pick one and see which layer stops it.</p>
${demoBlock()}
</div></section>

<section id="rules"><div class="w split">
<div>
<div class="eyebrow mono">Rules your Bot can't break ${shareLink("Rules your Grok Bot can't break: set once, enforced by the chain. Fortify your Bot.", "/#rules")}</div>
<h2>Set it once. <em>The chain holds the line.</em></h2>
<p class="sub">If Munio went offline tomorrow, the rules would still hold. If someone tricked your Bot, the rules would still hold. If your Bot's key leaked, the most that could ever leave your Safe is one day's limit.</p>
<div class="links2">${built}</div>
</div>
<div class="rules">${rules}<div class="cap mono">Example rule set</div></div>
</div></section>

<section class="dark" id="proof"><div class="w"><div class="vgrid"><div>
<div class="eyebrow mono">Proof ${shareLink("Every claim, a link. Open code, audited contracts, a ship log. Fortify your Bot.", "/#proof")}</div>
<h2>Don't trust us.<br><em>Check.</em></h2>
<p class="sub">Every claim on this site comes with a link you can open yourself: the code, the contracts on the chain, and what shipped each day.</p>
</div>
<div class="dial" aria-hidden="true"><div class="ring r1"></div><div class="ring r2"></div><div class="ring r3"></div><div class="dialcoin">${coin3d(116)}</div></div>
</div>
<div class="vaultbox">
<div><b><a href="${esc(BRAND.github)}">Open code</a></b><p>Everything that runs munio.cc is on GitHub, under the MIT license.</p></div>
<div><b><a href="/#how">Audited contracts</a></b><p>Safe and Zodiac Roles on Robinhood Chain, the same code as on Ethereum. Munio writes no new contracts.</p></div>
<div><b><a href="/log">Ship log</a></b><p>What shipped, day by day, each step with a link.</p></div>
</div>
</div></section>

<section><div class="w">
<div class="eyebrow mono">Principles</div>
<h2>Built like a fortress.</h2>
<div class="prin">${prin}</div>
</div></section>

<section id="road"><div class="w">
<div class="eyebrow mono">Roadmap</div>
<h2>No token before a working product.</h2>
<p class="sub">Every phase ends with something you can check yourself.</p>
<div class="road">${road}</div>
</div></section>

<section><div class="w">
<div class="eyebrow mono">Questions</div>
${faq}
</div></section>

<section class="final">${ART.replace('class="art"', 'class="art" loading="lazy"')}<div class="w">
<div class="fcoin">${coin3d(150)}</div>
<div class="eyebrow mono">${esc(BRAND.meaning)}</div>
<h2>Fortify your Bot.</h2>
<div class="cta" style="justify-content:center"><a class="btn ember" href="${esc(BRAND.x)}">Follow the build →</a><a class="btn glass" href="/safety">How it stays safe</a></div>
</div></section>`;
  return layout({ title: "", description: BRAND.oneLiner, path: "/", origin, body, solid: false });
}

function textPage({ title, description, path, origin, inner }) {
  const body = `<main class="page"><div class="w prose">${inner}</div></main>`;
  return layout({ title, description, path, origin, body });
}

function start(origin) {
  return textPage({
    title: "Start",
    description: "Munio is being built in public. Follow the build.",
    path: "/start",
    origin,
    inner: `<p class="mono">Phase I · Forge</p>
<h1>Not live yet</h1>
<p>Munio is being forged in public: the Safe, the rules, the check and the cards inside Grok Bot. Nothing here asks you for money or keys today.</p>
<p>Each step is posted on X with links you can check. Follow <a href="${esc(BRAND.x)}">${esc(BRAND.xHandle)}</a> to know the day setup opens.</p>`,
  });
}

function safety(origin) {
  return textPage({
    title: "Safety",
    description: "How Munio keeps your Bot's money safe, and what can still go wrong.",
    path: "/safety",
    origin,
    inner: `<p class="mono">Safety</p>
<h1>How Munio stays safe</h1>
<p>Bots that spend money should not hold your card or your keys. Munio gives your Bot a Safe you own, with hard limits, and keeps nothing of yours.</p>
<h2>Your Safe, your keys</h2>
<p>Your money sits in a Safe on Robinhood Chain that you own. It is not Grok Bot's Vault, which keeps your cards and logins. You hold the main key. Munio never holds your funds or your main key, and you can withdraw at any time.</p>
<h2>Rules on-chain</h2>
<p>Your Bot gets a limited key. The rules for that key (who it may pay, how much per payment, how much per day) are set with Zodiac Roles and enforced by the chain. They hold even if Munio is offline or your Bot is tricked. Only you can change them.</p>
<h2>A check before payments</h2>
<p>Payments that go through Munio are checked first: payee, token and price. Anything outside your rules is blocked, and anything above your line asks you in the chat. The check runs on Munio's server, so it only sees payments made through Munio. The on-chain rules apply to every payment.</p>
<h2>Audits, said plainly</h2>
<p>${esc(AUDITS)} ${AUDIT_LINKS.map(([n, h]) => `<a href="${esc(h)}">${esc(n)}</a>`).join(" · ")}</p>
<h2>What can still go wrong</h2>
<ul>
<li>Some services take payment by signature, not by a plain transfer. Those payments come from a small spending pocket that your Safe refills, up to your daily limit. If your Bot's key leaked, what is in the pocket could be lost.</li>
<li>Rules set wrong can let money go where you did not mean. Start small and read your rules back in the chat.</li>
<li>Safe and Zodiac Roles are audited and widely used, but no code is risk-free.</li>
<li>Fake copies of Munio may appear. ${esc(BRAND.safetyLine)}</li>
</ul>
<h2>Fixed</h2>
<ul>${FIXES.map((f) => `<li>${esc(f.date)}: ${esc(f.text)} <a href="${esc(BRAND.github)}/commit/${esc(f.commit)}">${esc(f.commit)}</a></li>`).join("")}</ul>
<h2>Safety notice</h2>
<ul>${SAFETY_NOTICE.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
<p>Found a security problem? Write to <a href="mailto:${esc(BRAND.email)}">${esc(BRAND.email)}</a>. We post a short note within hours and a full write-up within 72 hours.</p>`,
  });
}

function docs(origin) {
  const done = PROGRESS.filter((p) => p[1]).length;
  const progress = PROGRESS.map(([item, ok]) => `<li><b>${ok ? "Done" : "Next"}</b> ${esc(item)}</li>`).join("");
  const built = BUILT_ON.map((b) => `<li><a href="${esc(b.href)}">${esc(b.name)}</a></li>`).join("");
  return textPage({
    title: "Docs",
    description: "How Munio works: what the Bot's key can and cannot do, setup in your own wallet, the proof, and the limits.",
    path: "/docs",
    origin,
    inner: `<p class="mono">Docs</p>
<h1>How Munio works</h1>
<p>Munio gives your Bot money without giving it your card or your keys. Your money sits in a Safe you own on Robinhood Chain. Your Bot gets a second key with hard limits, and the chain enforces them.</p>
<h2>What the Bot's key can do</h2>
<ul>
<li>Pay USDG to addresses you approved, including its own small spending pocket.</li>
<li>Up to your cap for one payment, and up to your daily limit. The daily limit refills at 00:00 UTC.</li>
</ul>
<h2>What it cannot do</h2>
<ul>
<li>Pay anyone you did not approve.</li>
<li>Withdraw, call any other function, or send ETH from your Safe.</li>
<li>Change its own rules, or act as the owner of your Safe.</li>
</ul>
<h2>If your Bot gets tricked</h2>
<p>A page or a message can try to talk your Bot into paying. Payments through Munio are checked first: payee, cap, today's limit, token and price. The verdict is pass, ask you, or block. Anything that still reaches the chain outside your rules is refused by the contracts themselves.</p>
<h2>If your Bot's key leaks</h2>
<p>The most that can leave your Safe is one day's limit, and only to addresses you approved. You can pause the Bot from your own wallet at any time: the role is taken away and the key can pay nothing.</p>
<h2>Setting up, in your own wallet</h2>
<ol>
<li>Create your Safe. You are its only owner.</li>
<li>Add the rules module (Zodiac Roles v2).</li>
<li>Install the rules in one Safe transaction.</li>
<li>Give your Bot a little ETH for network fees: 0.0003 ETH covers about 60 payments at today's fees.</li>
</ol>
<p>Munio prepares each transaction and simulates the whole setup on chain first. You sign each one in your own wallet. Munio never signs for you and never holds your money.</p>
<h2>Proof</h2>
<p>The rule set is tested against the contracts as deployed on Robinhood Chain, with eth_simulateV1: no keys, no funds, nothing sent. These are refused by the contracts, each for its own reason:</p>
<ul>
<li>Pay an address you never approved: ConditionViolation(OrViolation)</li>
<li>Pay $0.60 when the cap is $0.50: ConditionViolation(ParameterGreaterThanAllowed)</li>
<li>Call approve() instead of transfer(): ConditionViolation(FunctionNotAllowed)</li>
<li>Spend past $5.00 in one day: ConditionViolation(AllowanceExceeded)</li>
<li>Change its own rules: OwnableUnauthorizedAccount</li>
<li>Act as the Safe's owner: GS026</li>
</ul>
<p>Run it yourself: <a href="${esc(BRAND.github)}/blob/main/test/forge-sim.mjs">test/forge-sim.mjs</a> (npm run simulate). The contracts:</p>
<ul>${built}</ul>
<h2>Known limits, said first</h2>
<ul>
<li>Some services take payment by signature (x402), not by a plain transfer. Those payments come from the Bot's spending pocket. The chain caps how much reaches the pocket each day, not each payee inside it.</li>
<li>The check runs on Munio's server, so it only sees payments made through Munio. The on-chain rules apply to every payment.</li>
<li>When your Bot pays through Munio, its key passes through Munio's server for that one request. It is never stored or logged. The on-chain limits cap what any key can do.</li>
</ul>
<h2>Why this matters</h2>
<p>On 4 May 2026, a wallet tied to Grok's account on X lost about $150,000 in tokens after a reply written in Morse code was decoded and carried out as a transfer. Sources: <a href="https://oecd.ai/en/incidents/2026-05-04-4a73">OECD.AI</a>, <a href="https://www.giskard.ai/knowledge/how-grok-got-prompt-injected-an-x-user-drained-150-000-from-an-ai-wallet">Giskard</a>, <a href="https://www.makerchecker.ai/incidents/aid-2026-0004/">MakerChecker</a>.</p>
<h2 id="progress">Progress</h2>
<p>Forge: ${done} of ${PROGRESS.length} done. Nothing is live yet.</p>
<ul class="progress">${progress}</ul>`,
  });
}

function links(origin) {
  const rows = OFFICIAL.map(([label, value]) => {
    const shown = /^https?:/.test(value) ? `<a href="${esc(value)}">${esc(value.replace(/^https:\/\//, ""))}</a>` : /@/.test(value) && !/ /.test(value) ? `<a href="mailto:${esc(value)}">${esc(value)}</a>` : esc(value);
    return `<li><b>${esc(label)}</b> ${shown}</li>`;
  }).join("");
  return textPage({
    title: "Links",
    description: "Munio's official links. Anything else is not us.",
    path: "/links",
    origin,
    inner: `<p class="mono">Official links</p>
<h1>The only official links</h1>
<p>If a link is not on this page, it is not Munio. On launch day the token contract and the fee wallet appear here first.</p>
<ul>${rows}</ul>
<h2>Munio safety. Read before you click.</h2>
<ul>${SAFETY_NOTICE.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
<p>Don't trust us. Check.</p>`,
  });
}

function privacy(origin) {
  return textPage({
    title: "Privacy",
    description: "Munio stores nothing and tracks nothing.",
    path: "/privacy",
    origin,
    inner: `<p class="mono">Privacy</p>
<h1>Privacy</h1>
<p>No accounts, no cookies, no analytics, no tracking pixels, no scripts. This site loads nothing from other sites.</p>
<p>Munio's server does not store requests, keys or balances. Requests pass through Cloudflare, which hosts this site.</p>
<p>Questions: <a href="mailto:${esc(BRAND.email)}">${esc(BRAND.email)}</a>.</p>`,
  });
}

function terms(origin) {
  return textPage({
    title: "Terms",
    description: "Terms of use for Munio.",
    path: "/terms",
    origin,
    inner: `<p class="mono">Terms</p>
<h1>Terms</h1>
<p>Munio is provided as is, without warranties. Use it at your own risk and with small amounts.</p>
<p>Nothing here is financial advice. Munio does not hold your funds; your Safe and the services your Bot pays for run under their own rules.</p>
<p>${esc(BRAND.disclaimer)}</p>`,
  });
}

function shipLog(origin) {
  const items = LOG.map(
    (l) =>
      `<article><div class="mono">${esc(l.date)}</div><div><h3>${esc(l.title)}</h3><p>${esc(l.text)}</p>${l.href ? `<p><a href="${esc(l.href)}">${esc(l.link)}</a></p>` : ""}</div></article>`,
  ).join("");
  return textPage({
    title: "Log",
    description: "What Munio shipped, day by day, with links to check.",
    path: "/log",
    origin,
    inner: `<p class="mono">Ship log</p>
<h1>What shipped</h1>
<p>Every entry says what shipped and where to check it. Dates in UTC.</p>
<h2>Promises</h2>
<p>Every "Next" we post, with the day we said it and the day it was done. Kept: ${PROMISES.filter((p) => p.done).length} of ${PROMISES.length}${PROMISES.some((p) => !p.done) ? `, ${PROMISES.filter((p) => !p.done).length} open` : ""}.</p>
<ul class="promises">${PROMISES.map((p) => `<li><b>${p.done ? "Done " + esc(p.done) : "Open"}</b> ${esc(p.text)} <a href="${esc(p.href)}">Said ${esc(p.said)}</a></li>`).join("")}</ul>
<h2>Shipped</h2>
<div class="log">${items}</div>`,
  });
}

function llmsTxt() {
  const layers = LAYERS.map((l) => `- ${l.title} ${l.text}`).join("\n");
  const road = ROADMAP.map((r) => `- Phase ${r.n}, ${r.title} (${r.status}): ${r.text}`).join("\n");
  const built = BUILT_ON.map((b) => `- ${b.name}: ${b.href}`).join("\n");
  return `# Munio

> ${BRAND.tagline} ${BRAND.oneLiner}

Status: ${BRAND.status}

## How it works
${layers}

## Contracts it builds on (Robinhood Chain, chain id 4663)
${built}

## Roadmap
${road}

## Safety
${BRAND.safetyLine}

## Pages
- ${SITE}/ : overview
- ${SITE}/safety : how it stays safe and what can still go wrong
- ${SITE}/log : ship log
- ${BRAND.x} : updates
- ${BRAND.github} : code
`;
}

function notFound(origin) {
  return textPage({
    title: "Not found",
    description: BRAND.oneLiner,
    path: "/404",
    origin,
    inner: `<h1>Not here</h1><p><a href="/">Back to Munio</a></p>`,
  });
}

// no-transform: Cloudflare must not inject anything (analytics beacon, email rewriting) into our pages.
const HTML = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300, no-transform", ...SECURITY_HEADERS };
const PAGES = { "/": home, "/start": start, "/docs": docs, "/links": links, "/safety": safety, "/privacy": privacy, "/terms": terms, "/log": shipLog };

// Returns a Response for site paths, or null if the path is not a site page.
// Images, fonts, the favicon and the link preview are static files in public/, served before this Worker runs.
export function sitePage(url, method) {
  if (method !== "GET" && method !== "HEAD") return null;
  const origin = url.origin;
  const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, "") : url.pathname;
  if (PAGES[path]) return new Response(PAGES[path](origin), { headers: HTML });
  if (path === "/llms.txt")
    return new Response(llmsTxt(), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300" } });
  if (path === "/robots.txt")
    return new Response(`User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  if (path === "/sitemap.xml") {
    const urls = Object.keys(PAGES).map((p) => `<url><loc>${SITE}${p === "/" ? "/" : p}</loc></url>`).join("");
    return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, {
      headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
    });
  }
  if (path === "/.well-known/security.txt")
    return new Response(`Contact: mailto:${BRAND.email}\nExpires: 2027-06-01T00:00:00.000Z\nPreferred-Languages: en\nCanonical: ${SITE}/.well-known/security.txt\nPolicy: ${BRAND.github}/blob/main/.github/SECURITY.md\n`, {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  return null;
}

export function notFoundPage(url) {
  return new Response(notFound(url.origin), { status: 404, headers: HTML });
}
