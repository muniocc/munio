# Notes for AI agents working on this repository

- Read README.md first. Product copy for the site lives in `src/site/copy.js`; keep every claim true and sourced, and never describe something as live before it is live.
- Pages carry no scripts and load nothing from other sites. Motion is CSS only, and it must stop under `prefers-reduced-motion`.
- No packages. Use only what Node and the Workers runtime ship with.
- Run `npm test` after every change. Add a test when you add a route or a page.
- Never write keys, tokens, seed phrases, wallet addresses of people, or `.dev.vars` into the repository.
- English only in code, comments, pages and commit messages. Commit as the project identity configured in this repository.
- Deploys are done by the maintainers. Do not deploy from an agent session unless asked.
