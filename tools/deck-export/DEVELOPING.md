# Maintaining deck-export

## Refresh the carried assets

In a development checkout staged in helper layout, run `npm ci` in `tools/deck-export/`. From the helper folder run:

```bash
node tools/lib/build/copy-assets.mjs deck-export
node tools/lib/build/copy-assets.mjs deck-export --check
```

The checker compares the installed reveal.js package with the locked archive and reproduces the carried bytes, hashes and names. Preserve the reveal.js MIT licence, the highlight BSD 3-Clause licence, and the fonts' full OFL texts and copyright notices. League Gothic also carries its original licence link stub. See `NOTICE.md` and `vendor/manifest.json`.

## Hosted adapter

Use `exportPdf(input, files, capabilities)` or `exportPng(input, files, capabilities)` from `scripts/export-core.js`. The portable core uses the archive module installed at `tools/lib/archive-core.js`. It reads one uploaded ZIP in memory. The CLI packages a local HTML project into the same interface.

Supply an open Playwright-compatible `browser`, `revealAssets` (a map of basenames to pinned reveal.js 5.2.1 bytes) and `responseBody`. The package adapter in `scripts/package-assets.js` reads and verifies the local runtime, styles, highlighting and speaker notes. The core seeds the pinned constructor before uploaded scripts run and uses pinned package bytes for matching requests. For Node or a compatible Worker, pass `bytes => Buffer.from(bytes)` as `responseBody`. Without it only text responses work. No external fetch or lookup capability is used.

The host owns the browser. Each job opens and closes a context. On a deadline or failed close, retain the `browser_abandoned` error's `cleanup` promise with `waitUntil(error.cleanup)` or await it outside the request lifetime. This includes contexts whose creation completes after the deadline. Discard the browser if cleanup hangs or reports `closed: false`.

## Compatibility and measurements

Use `npm test` in the staged tool. The shared fixtures compare CLI and portable exports. For the historical comparison, `WISER_TEST_BASELINE_ROOT` must name an old plugin checkout containing commit `1f810776`, `tools/lib` and `tools/deck-export/node_modules`. The test compares PNG bytes, stdout and progress, and rasterized PDF pages when Poppler is available (otherwise page count).

`tests/measure.mjs` exercises the 24-slide job on the local browser. Local timings and page pixels describe that host. Browser Rendering needs its own verification with the shared ZIPs and options. See `tests/README.md` for fixtures and measurement inputs.
