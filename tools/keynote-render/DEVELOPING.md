# Maintaining keynote-render

The public entry is `scripts/render.js`. For branded build, sync, update and insert commands it uses source when the installed YAML dependency matches the lock and loads successfully. Otherwise it dispatches to `dist/render.mjs`, which includes YAML. A version mismatch is reported on stderr without changing JSON output. Unbranded commands and help/check use built-ins. If both routes lack the dependency, the source retains the consented install path.

In a development checkout staged in helper layout, run `npm ci` in `tools/keynote-render/`. From the helper folder run:

```bash
node tools/lib/build/one-file.mjs keynote-render
node tools/lib/build/one-file.mjs keynote-render --check
```

The builder generates the bundle and `NOTICE.md`. The check reproduces them in temporary storage. Run `npm test` from the staged tool to compare source and bundled output, arguments to osascript, archive behavior and package fallback with a simulated Keynote runtime.
