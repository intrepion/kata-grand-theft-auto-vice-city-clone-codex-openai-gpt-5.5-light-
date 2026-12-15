# Neon Harbor authored coverage

From the repository root, with Node, npm, and Chromium available:

```sh
npm ci --ignore-scripts
npm ci --prefix .github/coverage-local --ignore-scripts
CHROMIUM_EXECUTABLE=/path/to/chromium node .github/coverage-local/coverage.cjs
```

Omit the environment variable when the browser for the root lockfile's
Playwright is installed. The report combines unit tests and real
browser scenarios against instrumented source served only on loopback. It
includes all three authored runtime modules, never opens file URLs, and
does not write the shipped game. Pull requests also run this report as a
non-blocking CI step; no coverage gate is added.
