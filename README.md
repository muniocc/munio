# Munio

A spending wallet of its own for a Grok Bot. The owner tops it up and sets a daily limit. The Bot pays a few cents per job from it, never sees the owner's card, and cannot raise the limit or withdraw. A wallet card shows inside the Grok Bot chat.

Munio builds things for Grok Bot owners. This is the first one. Status: v0, 2 Dec 2026. Live at https://munio.cc (site) and https://munio.cc/mcp (server). Not yet tested inside a real Grok Bot or with a real wallet key. Never put "Grok" or "Bot" in the public name.

![Wallet card, demo data](docs/wallet-card-demo.png)

Brand files (logo, avatar, banner, link preview) are in `brand/`; the site embeds them through `src/site/assets.js` (regenerate that file when a brand file changes). Site copy that describes the product lives in `src/site/copy.js`.

## How it works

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
