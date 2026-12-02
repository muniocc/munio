// munio.cc/sign: passes each prepared transaction to the owner's own wallet, one click per step.
// It never signs, never holds a key, never loads anything from another site, and writes text only.
(function () {
  "use strict";
  var plan = JSON.parse(document.getElementById("plan").textContent);
  var eth = window.ethereum;
  var account = null;
  var next = 0;
  var buttons = Array.prototype.slice.call(document.querySelectorAll("button[data-step]"));
  function $(id) { return document.getElementById(id); }
  function status(text, cls) { var p = $("status"); p.textContent = text; p.className = cls || ""; }
  function enable() { buttons.forEach(function (b, i) { b.disabled = !account || i !== next; }); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  async function ensureChain() {
    try {
      await eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId: plan.chainId }] });
    } catch (e) {
      if (!e || e.code !== 4902) throw e;
      await eth.request({
        method: "wallet_addEthereumChain",
        params: [{ chainId: plan.chainId, chainName: "Robinhood Chain", nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }, rpcUrls: ["https://rpc.mainnet.chain.robinhood.com"], blockExplorerUrls: ["https://robinhoodchain.blockscout.com"] }],
      });
    }
  }

  $("connect").addEventListener("click", async function () {
    if (!eth) { status("No wallet found in this browser.", "err"); return; }
    try {
      var accounts = await eth.request({ method: "eth_requestAccounts" });
      account = accounts && accounts[0];
      if (plan.owner && account && account.toLowerCase() !== plan.owner.toLowerCase()) {
        status("This wallet is not the owner named in this link: " + plan.owner, "err");
        account = null;
        enable();
        return;
      }
      await ensureChain();
      $("account").textContent = account;
      status("Connected. Sign each step in order.");
      enable();
    } catch (e) {
      status((e && e.message) || "Could not connect.", "err");
    }
  });

  buttons.forEach(function (button, i) {
    button.addEventListener("click", async function () {
      var step = plan.steps[i];
      button.disabled = true;
      try {
        var hash = await eth.request({ method: "eth_sendTransaction", params: [{ from: account, to: step.to, data: step.data, value: step.value || "0x0" }] });
        status("Sent. Waiting for the chain...");
        var receipt = null;
        for (var t = 0; t < 120 && !receipt; t++) {
          receipt = await eth.request({ method: "eth_getTransactionReceipt", params: [hash] });
          if (!receipt) await wait(1000);
        }
        if (!receipt || receipt.status !== "0x1") throw new Error("The transaction did not go through.");
        button.textContent = "Done";
        button.className = "done";
        next = i + 1;
        status(next < plan.steps.length ? "Step " + (i + 1) + " done. Next step." : "All done. You can close this page.", "done");
        enable();
      } catch (e) {
        status((e && e.message) || "Cancelled.", "err");
        button.disabled = false;
      }
    });
  });
})();
