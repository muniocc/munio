# Munio

Fortify your Bot. Munio gives a Grok Bot a vault its owner controls on Robinhood Chain: the Bot can spend inside rules the chain enforces (who it may pay, how much per payment, how much per day), it can't withdraw, and a separate check looks at each payment that goes through Munio. Cards inside the Grok Bot chat show the vault and ask the owner when a payment is above the line.

Status, 2 Dec 2026: **Phase I (Forge) in progress.** The site at https://munio.cc describes v1 and says it is not live yet. The server in `src/` is still v0: a remote MCP server on Raeto rails (below), kept running but not linked from the site. Never put "Grok" or "Bot" in the public name.

v1 plan: a Safe 1.4.1 vault owned by the Bot's owner, a Zodiac Roles v2 role for the Bot's limited key (allowed payees, per-payment and daily limits, no withdraw), a small refillable pocket for services that take x402 signatures, and a check before payments. Both contracts are already deployed on Robinhood Chain (chain id 4663) with the same bytecode as on Ethereum mainnet; Munio writes no new contracts and holds no funds.

Site: `src/site/` (pages, copy, one stylesheet). Static files are in `public/` (images, fonts and their licenses, favicon, link preview) and are served by Workers static assets. Brand images are in `brand/`, with the HTML templates that render them in `brand/templates/`. The hero painting is "An Iron Forge" by Joseph Wright of Derby (1772), public domain, from Wikimedia Commons. Fonts: Cinzel, Inter, Inter Tight, IBM Plex Mono (SIL Open Font License).

![Wallet card, demo data](docs/wallet-card-demo.png)

## v0 server: how it works

- A remote MCP server (Streamable HTTP, stateless, plain JSON) on Cloudflare Workers, Free plan: no monthly cost.
- Account rail: Raeto (raeto.cc). The owner creates an agent wallet with a daily limit on Raeto and gives the Bot its agent key. Raeto enforces the limit on its side: the agent key "can't change its policy, unpause itself or move credits out".
- The key arrives on every request as `Authorization: Bearer <key>` (Grok Bot keeps it in its secure secret store and sends it as a connector header). This server passes it to Raeto and nothing else. It stores no keys and no money, and it does not log the key.
- The `wallet` tool links to the `ui://munio/wallet.html` card (MCP Apps, spec 2026-01-26). The card gets its data from the tool result through the host, makes no outside requests, and writes values with `textContent` only.

## Tools

| Tool | What it does | Cost to the Bot's wallet |
|---|---|---|
| `wallet` | Balance, spent today, daily limit, status, with the card | free |
| `web_search` | Raeto `web_search` | about $0.01 |
| `read_page` | Raeto `fetch_page` | about $0.002 |
| `token_price` | Raeto `get_token_price` | about $0.001 |
| `token_builder_check` | Raeto `builder_check` (HEY Research builder card) | free |

Prices are Raeto's list prices from `GET https://api.raeto.cc/v1/tools` on 2 Dec 2026.

## Run

```
npm test            # protocol test against a fake Raeto: no network, no real keys
npm run dev         # local Workers runtime on http://127.0.0.1:8799
```

`test/card-host.html` is a fake chat that loads the card in a sandboxed iframe and sends it demo data, to check the card by eye.

## Owner setup (v0)

1. Sign in at raeto.cc, add a few dollars, create an agent wallet with a daily limit, copy its agent key.
2. Send the Bot the sentence on this server's home page (or open its `grokbot://app/v1/prompt` link). It asks for the key through a secure secret card and adds the connector with the header `Authorization: Bearer ${RAETO_AGENT_KEY}`.

## Repo conventions

- Commit as the project: `user.name` "Munio", `user.email` the GitHub noreply address of the `muniocc` account, both set in this repo's local git config.
- Commit times in UTC: `TZ=UTC git commit ...`.
- English only in code, comments, pages and commit messages.
- No packages: the server and its tests use only what the runtime ships with.

## Not done yet

- First real test: a Grok Bot call to `/mcp`. If the host blocks or challenges it, serve `/mcp` from the workers.dev address instead.
- One-link install with OAuth: Raeto offers dynamic client registration and a page where the owner approves and sets the daily limit; then no key copying.
- A 1-cent token safety check on Robinhood Chain (Autonomo, paid in USDG through x402).
- Never tested inside a real Grok Bot.
- Raeto's `GET /v1/me` field names are not fully documented; `src/wallet.js` reads the likely names. Check against a real agent key.
