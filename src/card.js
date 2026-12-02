// The Munio card shown inside the chat (MCP Apps: a ui:// resource, spec 2026-01-26).
// One card, two faces: the Safe (munio_status) and the check verdict (munio_check).
// No outside requests: data arrives from the host as the tool's result. Every value is written with textContent.
export const CARD_URI = "ui://munio/card.html";
export const CARD_MIME = "text/html;profile=mcp-app";

export const CARD_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Munio</title>
<style>
:root{color-scheme:light dark;--bg:var(--color-background-primary,#ffffff);--fg:var(--color-text-primary,#141210);--muted:var(--color-text-secondary,#6b655d);--line:var(--color-border-primary,#e6e0d6);--ember:#FF5B1F;--ok:#2f9e5b;--ask:#c98a12;--bad:#d14343}
@media (prefers-color-scheme:dark){:root{--bg:var(--color-background-primary,#0E0C0A);--fg:var(--color-text-primary,#F6F1E7);--muted:var(--color-text-secondary,#a39b8f);--line:var(--color-border-primary,#2a2622)}}
html,body{margin:0;background:var(--bg);color:var(--fg);font:14px/1.45 var(--font-sans,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif)}
.card{padding:16px 18px}
.top{display:flex;justify-content:space-between;align-items:center;gap:8px}
.brand{display:flex;align-items:center;gap:8px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}
.coin{width:18px;height:18px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffb38a,var(--ember) 55%,#b8380c);display:inline-block}
.pill{font-size:12px;padding:2px 10px;border:1px solid var(--line);border-radius:999px;text-transform:uppercase;letter-spacing:.06em}
.pill.ok{color:var(--ok);border-color:var(--ok)}.pill.ask{color:var(--ask);border-color:var(--ask)}.pill.bad{color:var(--bad);border-color:var(--bad)}
.big{font-size:30px;font-weight:650;margin:6px 0 10px;font-variant-numeric:tabular-nums}
.bar{height:8px;border-radius:4px;background:var(--line);overflow:hidden}
.fill{height:100%;width:0;background:var(--ember);transition:width .3s}
.row{display:flex;justify-content:space-between;gap:8px;margin-top:7px;color:var(--muted);font-size:12px;font-variant-numeric:tabular-nums}
ul{list-style:none;margin:10px 0 0;padding:0}
li{display:flex;gap:10px;align-items:baseline;padding:5px 0;border-top:1px solid var(--line)}
li b{width:16px;text-align:center}
li.ok b{color:var(--ok)}li.ask b{color:var(--ask)}li.bad b{color:var(--bad)}
.foot{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:12px;color:var(--muted);font-size:12px}
button{font:inherit;font-size:12px;color:var(--fg);background:transparent;border:1px solid var(--line);border-radius:6px;padding:3px 10px;cursor:pointer}
.hide{display:none}
.error{color:var(--bad)}
</style>
</head>
<body>
<div class="card">
  <div class="top"><span class="brand"><i class="coin"></i><span id="title">Munio</span></span><span class="pill" id="pill">loading</span></div>
  <div id="safe" class="hide">
    <div class="big" id="balance">...</div>
    <div class="bar"><div class="fill" id="fill"></div></div>
    <div class="row"><span id="spent">Spent today</span><span id="limit">Daily limit</span></div>
    <div class="row"><span id="cap">Per payment</span><span id="payees">Approved payees</span></div>
  </div>
  <div id="check" class="hide">
    <div class="big" id="amount">...</div>
    <ul id="lines"></ul>
  </div>
  <div class="foot"><span id="note">Rules live on-chain. The Bot can't raise them or withdraw.</span><button id="refresh" type="button" class="hide">Refresh</button></div>
</div>
<script>
(function () {
  var nextId = 1, pending = {}, lastSafe = null;
  function post(msg) { window.parent.postMessage(msg, "*"); }
  function request(method, params) {
    var id = nextId++;
    post({ jsonrpc: "2.0", id: id, method: method, params: params || {} });
    return new Promise(function (resolve, reject) { pending[id] = { resolve: resolve, reject: reject }; });
  }
  function notify(method, params) { post({ jsonrpc: "2.0", method: method, params: params || {} }); }
  function $(id) { return document.getElementById(id); }
  function usd(v) { return typeof v === "number" && isFinite(v) ? "$" + v.toFixed(2) : "n/a"; }
  function show(id, on) { $(id).className = on ? "" : "hide"; }
  function pill(text, tone) { $("pill").textContent = text; $("pill").className = "pill " + (tone || ""); }
  var MARK = { ok: "\\u2713", ask: "!", bad: "\\u2715" };
  var VERDICT = { pass: ["pass", "ok"], ask: ["ask you", "ask"], block: ["block", "bad"] };

  function renderSafe(s) {
    show("safe", true); show("check", false);
    $("title").textContent = "Munio Safe";
    pill("active", "ok");
    $("balance").textContent = usd(s.balance_usd);
    $("spent").textContent = "Spent today " + usd(s.spent_today_usd) + " of " + usd(s.daily_usd);
    $("limit").textContent = usd(s.left_today_usd) + " left";
    $("cap").textContent = "Up to " + usd(s.per_payment_usd) + " per payment";
    $("payees").textContent = (s.payees ? s.payees.length : 0) + " approved payees";
    var pct = s.daily_usd > 0 ? Math.max(0, Math.min(100, (s.spent_today_usd / s.daily_usd) * 100)) : 0;
    $("fill").style.width = pct + "%";
    lastSafe = s.safe || null;
    $("refresh").className = lastSafe ? "" : "hide";
  }

  function renderCheck(s) {
    show("check", true); show("safe", false);
    $("title").textContent = "Munio check";
    var v = VERDICT[s.verdict] || [String(s.verdict), ""];
    pill(v[0], v[1]);
    $("amount").textContent = usd(s.amount_usd);
    var ul = $("lines");
    while (ul.firstChild) ul.removeChild(ul.firstChild);
    (s.checks || []).forEach(function (c) {
      var li = document.createElement("li"), b = document.createElement("b"), span = document.createElement("span");
      li.className = c.result;
      b.textContent = MARK[c.result] || "?";
      span.textContent = c.label;
      li.appendChild(b); li.appendChild(span); ul.appendChild(li);
    });
    $("note").textContent = s.verdict === "ask" ? "Above your line: approve it with your own wallet." : s.verdict === "block" ? "Nothing left your Safe." : "Inside your rules.";
  }

  function render(result) {
    result = result || {};
    var s = result.structuredContent || {};
    $("note").className = "";
    if (result.isError) {
      pill("error", "bad");
      $("note").textContent = (result.content && result.content[0] && result.content[0].text) || "Munio could not read the chain.";
      $("note").className = "error";
    } else if (s.verdict) {
      renderCheck(s);
    } else if (typeof s.balance_usd === "number") {
      renderSafe(s);
    }
    reportSize();
  }

  function applyHostStyles(ctx) {
    var vars = ctx && ctx.styles && ctx.styles.variables;
    if (!vars) return;
    Object.keys(vars).forEach(function (k) {
      if (k.indexOf("--") === 0 && typeof vars[k] === "string") document.documentElement.style.setProperty(k, vars[k]);
    });
  }

  function reportSize() {
    notify("ui/notifications/size-changed", { height: Math.ceil(document.documentElement.getBoundingClientRect().height) });
  }

  window.addEventListener("message", function (ev) {
    if (ev.source !== window.parent) return;
    var d = ev.data;
    if (!d || d.jsonrpc !== "2.0") return;
    if (d.id !== undefined && d.id !== null && pending[d.id] && (d.result !== undefined || d.error !== undefined)) {
      var p = pending[d.id];
      delete pending[d.id];
      if (d.error) p.reject(d.error); else p.resolve(d.result);
      return;
    }
    if (d.method === "ui/notifications/tool-result") render(d.params);
    else if (d.method === "ui/notifications/host-context-changed") applyHostStyles(d.params);
  });

  $("refresh").addEventListener("click", function () {
    if (!lastSafe) return;
    pill("refreshing", "");
    request("tools/call", { name: "munio_status", arguments: { safe: lastSafe } }).then(render, function () {
      render({ isError: true, content: [{ type: "text", text: "Refresh failed. Ask the Bot to show the Safe again." }] });
    });
  });

  request("ui/initialize", {
    appInfo: { name: "munio-card", version: "1.0.0" },
    appCapabilities: { availableDisplayModes: ["inline"] },
    protocolVersion: "2026-01-26"
  }).then(function (res) {
    applyHostStyles(res && res.hostContext);
    notify("ui/notifications/initialized", {});
    reportSize();
  }, function () {
    notify("ui/notifications/initialized", {});
  });

  if (window.ResizeObserver) new ResizeObserver(reportSize).observe(document.body);
})();
</script>
</body>
</html>`;
