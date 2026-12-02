# Contributing

Thanks for looking. Munio is small and moving fast, so short issues and small pull requests work best.

- **Bugs and ideas:** open an issue with the form. Security problems go through [private reporting](https://github.com/muniocc/munio/security/advisories/new), not issues.
- **Code:** no packages. The server and the tests use only what Node and the Workers runtime ship with. Run `npm test` before you open a pull request.
- **Site:** all product copy lives in `src/site/copy.js`. Pages carry no scripts, load nothing from other sites, and must pass the strict CSP in `src/site/pages.js`.
- **Never** commit keys, tokens, seed phrases or `.dev.vars`. Secret scanning and push protection are on.
- English only in code, comments, pages and commit messages.
