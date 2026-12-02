# Security

Munio is pre-launch (Phase I, Forge). Munio holds no user funds, and the public `/mcp` endpoint and the signing page are closed until launch.

Munio writes no contracts. Your money sits in Safe and Zodiac Roles, unmodified and audited ([Safe audits](https://docs.safe.global/advanced/smart-account-audits), [Zodiac Roles audits and versions](https://docs.zodiac.eco/developers/roles/deployments)). Munio uses Zodiac Roles 2.1.1 only. Munio's own code is not audited.

Machine-readable contact: [munio.cc/.well-known/security.txt](https://munio.cc/.well-known/security.txt). Official links: [munio.cc/links](https://munio.cc/links).

## Report a vulnerability

- Preferred: [GitHub private vulnerability reporting](https://github.com/muniocc/munio/security/advisories/new).
- Or email hello@munio.cc.

Please do not open a public issue for a security problem. We reply as fast as we can and credit reporters who want credit. If something goes wrong, we post a short note within hours and a full write-up within 72 hours. There is no paid bounty: we credit, we do not promise money.

## In scope

- munio.cc and the Worker in this repository.
- Munio's rule templates for Safe and Zodiac Roles, from Phase I on.
- The check that runs before payments.

## Out of scope

- The Safe and Zodiac Roles contracts themselves: please report to their teams.
- Robinhood Chain, USDG, Grok Bot and X.
- Social engineering and denial of service.

## What Munio never does

- Never asks for your keys, seed phrases or card.
- Never DMs first.
- Has no token yet. Any token using our name is not ours.
