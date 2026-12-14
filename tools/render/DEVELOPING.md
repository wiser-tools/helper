# Maintaining render

## Refresh the carried Mermaid file

In a development checkout staged in helper layout, run `npm ci` in `tools/render/`. From the helper folder run:

```bash
node tools/lib/build/copy-assets.mjs render
node tools/lib/build/copy-assets.mjs render --check
```

`--check` recreates and compares every carried byte, SHA-256 and file name. Member commands never run this script.

Mermaid's package declares MIT, but the npm archive omits its standalone licence. The pinned upstream MIT text is carried beside the copy, with its source and SHA-256 recorded in `vendor/manifest.json`, along with the available third-party notices. See `NOTICE.md` before distribution.

## Comparing with the old repository

`tests/local-compat.test.js` compares this tool's output with the program at the old plugin repository's commit `1f810776`. Set `WISER_TEST_BASELINE_ROOT` to an old plugin checkout with that commit, `tools/lib` and `tools/render/node_modules` to run it. Without one it skips and says why.
