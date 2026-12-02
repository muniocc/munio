<p align="center">
  <img src="docs/assets/readme-hero.jpg" alt="Munio: Fortify your Bot. A Grok Bot chat with a Munio check card and a Munio Safe card, over An Iron Forge by Joseph Wright of Derby." width="100%">
</p>

<p align="center">
  <a href="https://munio.cc"><img src="docs/assets/btn-site.svg" alt="munio.cc" height="40"></a>&nbsp;
  <a href="https://x.com/muniocc"><img src="docs/assets/btn-x.svg" alt="Follow @muniocc on X" height="40"></a>&nbsp;
  <a href="https://munio.cc/safety"><img src="docs/assets/btn-safety.svg" alt="How it stays safe" height="40"></a>&nbsp;
  <a href="https://munio.cc/log"><img src="docs/assets/btn-log.svg" alt="Ship log" height="40"></a>
</p>

<p align="center">
  <strong>Fortify your Bot.<br>Give your Grok Bot money, not your card or your keys.</strong>
</p>

<div align="center">

[![status](https://img.shields.io/badge/status-forging%20phase%20I-FF5B1F?style=flat-square&labelColor=0E0C0A)](https://munio.cc/log)
[![chain](https://img.shields.io/badge/chain-Robinhood%20Chain-F6F1E7?style=flat-square&labelColor=0E0C0A)](https://robinhoodchain.blockscout.com)
[![built on](https://img.shields.io/badge/built%20on-Safe%20%2B%20Zodiac%20Roles-F6F1E7?style=flat-square&labelColor=0E0C0A)](#built-on-audited-contracts)
[![license](https://img.shields.io/badge/license-MIT-F6F1E7?style=flat-square&labelColor=0E0C0A)](LICENSE)

</div>

> **Status: Phase I (Forge) is being built in public. Not live yet.** Nothing here asks you for money or keys, and the public `/mcp` endpoint answers "not live" until v1 ships. Follow [@muniocc](https://x.com/muniocc) for the day it opens.

---

## What Munio is

A Grok Bot can do real work now. To let it spend money, you hand it your card. Munio is the other way round: the Bot spends from a Safe you own on Robinhood Chain, inside a spending limit the chain enforces. It can't withdraw, it can't raise its own limit, and a separate check looks at every payment that goes through Munio. Cards inside the Grok Bot chat show what is left and ask you when a payment is above your line.

## How it works

<p align="center"><img src="docs/assets/how-it-works.jpg" alt="Four layers between your Bot and your money: Safe, Rules, Check, Proof" width="100%"></p>

| Layer | What it does |
|---|---|
| **Safe** | Funds sit in a Safe 1.4.1 smart account you own. Munio never holds funds or your main key. |
| **Rules** | The Bot gets a limited key, scoped by a Zodiac Roles v2 role: allowed payees, a per-payment cap, a daily allowance that refills, no withdraw, no rule changes. The chain enforces it. |
| **Check** | Before a payment goes out through Munio, a separate check looks at the payee, the token and the price: pass, ask the owner in the chat, or block. The Bot never approves its own payment. |
| **Proof** | Open source code, numbers read from the chain, a ship log, and a small Open Vault with a public Bot key. |

## What happens if...

<p align="center"><img src="docs/assets/what-happens-if.jpg" alt="Try to make it lose money: four cases and which layer stops each one" width="100%"></p>

- **An everyday job.** The Bot pays 0.01 USDG for a rug-risk check. Payee on your list, under the cap, inside today's limit: paid.
- **Your Bot gets tricked.** A page tells it to send 500 USDG to an unknown address. The check blocks it, and so does the chain if the Bot goes around Munio.
- **The Bot's key leaks.** The call goes straight to the chain, around Munio. Withdraw is not in the role. The most that can ever leave is what sits in the Bot's spending pocket, never more than one day's limit.
- **A payment above your line.** A card asks you in the chat. Nothing moves until you approve it with your own wallet.

## Built on audited contracts

Checked on Robinhood Chain (chain id 4663) on 2 Dec 2026: the deployed code is byte-for-byte the same as on Ethereum mainnet. Munio writes no new contracts and holds no funds.

| Contract | Address on Robinhood Chain |
|---|---|
| Safe 1.4.1 (L2) | [`0x29fcB43b46531BcA003ddC8FCB67FFE91900C762`](https://robinhoodchain.blockscout.com/address/0x29fcB43b46531BcA003ddC8FCB67FFE91900C762) |
| Zodiac Roles v2 | [`0x9646fDAD06d3e24444381f44362a3B0eB343D337`](https://robinhoodchain.blockscout.com/address/0x9646fDAD06d3e24444381f44362a3B0eB343D337) |
| USDG | [`0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168`](https://robinhoodchain.blockscout.com/address/0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168) |

<p align="center"><img src="docs/assets/rules.jpg" alt="Rules your Bot can't break: an example rule set" width="100%"></p>

### Known limits, said first

- Some services take payment by signature (x402 "exact"), not by a plain transfer. Those payments come from a small spending pocket that the Safe refills up to the daily limit. The on-chain rules cap the pocket, not each payee inside it. A session-key module can close this gap later.
- The check runs on Munio's server, so it only sees payments made through Munio. The on-chain rules apply to every payment.

## The Open Vault

<p align="center"><img src="docs/assets/open-vault.jpg" alt="The Open Vault: a key anyone can use, money nobody can take" width="100%"></p>

A small vault with a few dollars and a public Bot key. Its rules only let money move between Munio's own vaults, a little each day. It opens in Phase II, and every number about it will be read straight from the chain.

## Roadmap

<p align="center"><img src="docs/assets/roadmap.jpg" alt="Proof first. Token after." width="100%"></p>

Proof first, token after. Every phase ends with something you can check yourself. What shipped, day by day: [munio.cc/log](https://munio.cc/log) and [CHANGELOG.md](CHANGELOG.md).

## This repository

```
src/worker.js         Cloudflare Worker entry: site pages, /health, /mcp (closed until v1)
src/site/             pages, all product copy in one file, one stylesheet (CSS only, no scripts)
src/mcp.js, tools.js  v0 MCP server on Raeto rails, kept and tested, not served
public/               static files: painting, fonts and their licenses, favicon, link preview
brand/                brand images and the HTML templates that render them
test/smoke.mjs        protocol and site tests: no network, no real keys
```

Run the tests with `npm test` (Node 20 or later, nothing to install). Run the site locally with `npm run dev` (Wrangler).

## Security

Please report problems privately through [GitHub private vulnerability reporting](https://github.com/muniocc/munio/security/advisories/new) or hello@munio.cc. See [SECURITY.md](.github/SECURITY.md).

munio.cc is our only site and @muniocc our only account. We never DM first and never ask for keys or seed phrases. Munio has no token yet; any token using our name is not ours.

## Credits

Painting: *An Iron Forge*, Joseph Wright of Derby (1772), public domain, via Wikimedia Commons. Fonts: Cinzel, Inter, Inter Tight and IBM Plex Mono, under the SIL Open Font License (licenses in `public/assets/fonts/`).

<p align="center"><sub>MIT · <a href="https://munio.cc">munio.cc</a> · <a href="https://x.com/muniocc">@muniocc</a> · Independent project. Not affiliated with X or the makers of Grok Bot.</sub></p>
