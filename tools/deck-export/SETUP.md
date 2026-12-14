# Set up deck-export

Run these commands from the installed tool folder. Find it in `helper/TOOLS.md`.

```bash
node --version
node scripts/deck.js help
node scripts/deck.js check
```

Use Node 18 or newer. If the shell cannot find Node, check its PATH or install Node, open a fresh shell and retry.

Template mode copies the caller's files. Starter mode uses the carried reveal.js assets. Both work without installing packages. PDF and PNG require Playwright and a working Chromium build. Read all three booleans from `check`. If `reveal.js` is false, restore the installed tool. If the browser is missing, follow the consent procedure in `helper/RUNNING.md` and run `node scripts/deck.js check --install` once authorized.

For proxy-only networks, set `HTTPS_PROXY` or `HTTP_PROXY` for installation. npm needs access to `registry.npmjs.org` and Chromium downloads use `cdn.playwright.dev` or `playwright.download.prss.microsoft.com`. To share the build cache, set `PLAYWRIGHT_BROWSERS_PATH` to a writable directory for both install and render. Exports themselves run offline.

If Chromium still fails its trial launch, follow the `remediation` field. It identifies a missing library, permission or damaged build. Verify setup by scaffolding into a fresh work directory and exporting the HTML. Compare the PDF page count and PNG list with the respective JSON results.
