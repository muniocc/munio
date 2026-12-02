# Changelog

What shipped, newest first. Dates in UTC. The same log, with links, lives at [munio.cc/log](https://munio.cc/log).

## 2 Dec 2026

- **Docs page.** [munio.cc/docs](https://munio.cc/docs): what the Bot's key can and cannot do, what happens if the Bot is tricked or its key leaks, setup in your own wallet, the simulated proof with each refusal's reason, the limits said first, and the Forge progress (6 of 10 done, nothing live yet).
- **munio_setup and munio_pay (not served yet).** Setup creates a spending key for the Bot (returned once, never stored) and the owner's signing link, which now also gives the Bot a little ETH for network fees. Pay runs the check first: block and ask send nothing (ask returns the owner's approval link); a pass is dry-run on chain, signed with the Bot's key inside the Workers runtime, and sent once. The key is never stored, logged or echoed. Signing has no dependencies (`src/forge/sign-tx.js`) and is checked against Node's Keccak, OpenSSL and the EIP-155 vector.
- **The signing page (closed until launch).** Where the owner, in their own wallet, creates the Safe, installs the rules, approves a payment above the line, or pauses the Bot. The server prepares each transaction and simulates the whole setup on chain first; a small script from munio.cc only hands each one to the wallet after a click. Its policy allows our own script and nothing else, and it calls no server. `/sign` answers 404 until launch, so every public page stays script-free until then.
- **The in-chat card.** One MCP Apps card with two faces: the Safe (balance, today's spend against the limit, cap per payment, approved payees) and the check verdict (pass, ask you, block, with each line). No outside loads; every value is written as text. `src/card.js`.
- **MCP server v1, first two tools (not served yet).** `munio_status` and `munio_check` read a Safe's rules from the Roles module's ScopeFunction event and today's spend from its allowance, then run the check. No database: the chain is the record. `/mcp` stays closed until launch.
- **The check.** Before a payment goes out through Munio: payee on the owner's list, within the per-payment cap, inside today's limit, only USDG, price near the service's listed price. Verdict: pass, ask the owner in the chat, or block. In the simulation it agrees with the chain on all 14 Bot payments: what it passes, the chain accepts; what it holds back, the chain refuses. `src/forge/check.js`.
- **The rules, tested against the real contracts.** A simulated Safe with Munio's rule set on Robinhood Chain (`npm run simulate`, eth_simulateV1, no funds): payments to an approved address within $0.50 go through; an unknown payee, $0.60 in one payment, spending past $5.00 in a day, `approve()`, the Bot changing its rules, and the Bot posing as the owner are all refused by the contracts. Rule builders in `src/forge/`.
- **Roadmap: product and token launch together.** Munio opens to every Grok Bot and its token goes live on the same day, never before the product works. The Open Vault is off the roadmap for now; the home page shows a Proof section instead, every claim with a link.
- **Pages are script-free for browsers too.** Cloudflare had started adding its analytics script to pages served to browsers; our security policy kept it from running. It is switched off, and pages now send `Cache-Control: no-transform` so Cloudflare does not change them.
- **v0 code removed.** The first server, built on Raeto rails, is gone from the repository. The v1 server lands with Forge.
- **Code is public** under the MIT license: the site, the server, the tests and the brand templates.
- **munio.cc v1 site:** the plan for Munio v1 in public (Safe, rules, check, proof). Motion in CSS only; no scripts, no cookies, no trackers.
- **The contracts are already on Robinhood Chain:** Safe 1.4.1 and Zodiac Roles v2, byte-for-byte the same code as on Ethereum mainnet.
- **USDG accepts Safe signatures:** it checks smart-account signatures (ERC-1271). Tested with a simulated call, no funds moved.
- **/mcp closed until v1:** the v0 server stays in the repo and in the tests, not on the public endpoint.
