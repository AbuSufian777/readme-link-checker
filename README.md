# README Link Checker

**Live demo:** https://royaldeveloper-rajgiri.github.io/readme-link-checker/ <!-- placeholder until GitHub Pages is enabled -->

Paste a GitHub repository URL and check every link in its README — which ones work,
which redirect, which are broken, and which are slow. Built as a small 7-day
collaboration project: one person builds, a partner guides the UI and spots mistakes.

## Features

- Fetches `README.md` from GitHub (`main` branch first, then `master`)
- Extracts Markdown links, images, HTML `href`/`src`, and autolinks
- Resolves relative links (e.g. `docs/guide.md`) against the repository
- Checks links gently: limited concurrency + timeout, servers are not hammered
- Clear loading, progress, and error states (empty input, private/missing repo, no README)
- Results grouped **OK / Redirect / Broken** with HTTP status and a pass/fail summary
- Slow links (over 3 seconds) are flagged
- No backend, no sign-up, no tracking — plain HTML, CSS, and JavaScript

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
npx serve .
```

## Tests

```bash
node tests/logic.test.js
```

## Limitations

- Some websites block browser-based checks (CORS); those links may show as
  broken even though they open normally in a tab.
- Only the README on `main`/`master` is checked.

## Credit

Built by [Raj Giri](https://github.com/royaldeveloper-rajgiri) — Royal Web Service, Gorakhpur.
UI guidance and review: collaboration partner (to be credited here).

## License

MIT — see [LICENSE](LICENSE).
