// The wallet card shown inside the chat (MCP Apps, ui:// resource, spec 2026-01-26).
// No outside requests: data arrives from the host as the wallet tool's result.
// Every value is written with textContent, never as HTML.
export const WALLET_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Munio wallet</title>
<style>
:root{color-scheme:light dark;--bg:var(--color-background-primary,#ffffff);--fg:var(--color-text-primary,#111111);--muted:var(--color-text-secondary,#6b6b6b);--line:var(--color-border-primary,#e4e4e4);--ok:#16a34a;--warn:#d97706;--bad:#dc2626}
@media (prefers-color-scheme:dark){:root{--bg:var(--color-background-primary,#141414);--fg:var(--color-text-primary,#f2f2f2);--muted:var(--color-text-secondary,#a0a0a0);--line:var(--color-border-primary,#2c2c2c)}}
html,body{margin:0;background:var(--bg);color:var(--fg);font:14px/1.45 var(--font-sans,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif)}
.card{padding:16px 18px}
.top{display:flex;justify-content:space-between;align-items:center;gap:8px}
.label{color:var(--muted);font-size:12px;letter-spacing:.04em;text-transform:uppercase}
.pill{font-size:12px;padding:2px 9px;border:1px solid var(--line);border-radius:999px}
.big{font-size:30px;font-weight:650;margin:4px 0 12px;font-variant-numeric:tabular-nums}
.bar{height:8px;border-radius:4px;background:var(--line);overflow:hidden}
.fill{height:100%;width:0;background:var(--ok);transition:width .3s}
.row{display:flex;justify-content:space-between;gap:8px;margin-top:7px;color:var(--muted);font-size:12px;font-variant-numeric:tabular-nums}
.foot{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:12px;color:var(--muted);font-size:12px}
button{font:inherit;font-size:12px;color:var(--fg);background:transparent;border:1px solid var(--line);border-radius:6px;padding:3px 10px;cursor:pointer}
.error{color:var(--bad)}
</style>
</head>
<body>
<div class="card">
  <div class="top"><span class="label">Munio wallet</span><span class="pill" id="status">loading</span></div>
  <div class="big" id="available">...</div>
  <div class="bar"><div class="fill" id="fill"></div></div>
  <div class="row"><span id="spent">Spent today: ...</span><span id="limit">Daily limit: ...</span></div>
  <div class="foot"><span id="note">The owner sets the limits. This Bot cannot raise them or withdraw.</span><button id="refresh" type="button">Refresh</button></div>
</div>
<script>
(function () {
  var nextId = 1, pending = {};
  function post(msg) { window.parent.postMessage(msg, "*"); }
  function request(method, params) {
    var id = nextId++;
    post({ jsonrpc: "2.0", id: id, method: method, params: params || {} });
    return new Promise(function (resolve, reject) { pending[id] = { resolve: resolve, reject: reject }; });
  }
  function notify(method, params) { post({ jsonrpc: "2.0", method: method, params: params || {} }); }
  function $(id) { return document.getElementById(id); }
  function usd(v) { return typeof v === "number" && isFinite(v) ? "$" + v.toFixed(v < 1 ? 3 : 2) : "n/a"; }

  function render(result) {
    result = result || {};
    var s = result.structuredContent || {};
    if (result.isError) {
      var t = (result.content && result.content[0] && result.content[0].text) || "The wallet could not be read.";
      $("status").textContent = "error";
      $("available").textContent = "-";
      $("note").textContent = t;
      $("note").className = "error";
      reportSize();
      return;
    }
    $("note").className = "";
    $("status").textContent = s.status || "active";
    $("available").textContent = usd(s.availableUsd);
    $("spent").textContent = "Spent today: " + usd(s.spentTodayUsd);
    $("limit").textContent = "Daily limit: " + usd(s.dailyLimitUsd);
    var pct = 0;
    if (typeof s.spentTodayUsd === "number" && typeof s.dailyLimitUsd === "number" && s.dailyLimitUsd > 0) {
      pct = Math.max(0, Math.min(100, (s.spentTodayUsd / s.dailyLimitUsd) * 100));
    }
    var fill = $("fill");
    fill.style.width = pct + "%";
    fill.style.background = pct >= 100 ? "var(--bad)" : pct >= 80 ? "var(--warn)" : "var(--ok)";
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
    $("status").textContent = "refreshing";
    request("tools/call", { name: "wallet", arguments: {} }).then(render, function () {
      render({ isError: true, content: [{ type: "text", text: "Refresh failed. Ask the Bot to show the wallet again." }] });
    });
  });

  request("ui/initialize", {
    appInfo: { name: "munio-wallet", version: "0.1.0" },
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
