---
name: scene-render
description: Renders a local three.js scene bundle at named scroll states and measures repeatability and the canvas-to-still handoff in pixels
version: 0.4.0
runs: local
asks:
  - render our three.js scene at specific scroll positions
  - save PNGs of the scroll scene from start to finish
  - does the final animation frame match the fallback image?
  - check whether two renders of this scene match
  - test how our embedded scene behaves with reduced motion
  - check the scroll scene bundle for missing files
---

# scene-render

## Context

This tool runs only through Wiser's local helper. It validates a four-file bundle, renders local PNGs at named scroll states, measures repeatability and the canvas-to-still handoff, and checks host clearance, fallback and scrolling. It serves the preview on loopback and launches headless Chromium through `documentor/browser-runtime`, using SwiftShader at device scale factor 1. Inspect the renders for quality, test phone GPUs on physical devices, and measure weight in the site build.

## The bundle

Pass an absolute directory containing exactly four regular files. The validator reads `scene.html`, `scene.css` and `scene.js` as UTF-8. For `record.json` it checks presence and file type only.

- `scene.html` has one top-level `[data-scene]` root. Its first class token names the scene. It starts without `data-scene-motion` and contains exactly one `<canvas data-scene-canvas aria-hidden="true">`, one `[data-scene-still]` and one `[data-scene-description]` containing text.
- `scene.css` scopes every selector to the scene class and shows the still by default. The `scene.js` ES module sets `data-scene-motion` when running. The producer supplies `record.json`.

## Static validation

- **HTML.** Parsed with scripting enabled and disabled. Checks parse errors, the root and descendants above. Forbids `h1`, `script`, `link`, `style`, `noscript`, `iframe`, `object`, `embed`, `frame`, `frameset`, `base`, `meta` and `template`. It forbids `on…` attributes, `srcdoc` and any attribute value starting with the `javascript:` scheme after URL whitespace normalization.
- **CSS.** Every style selector must stay within the first class on the root. Supported at-rules are `@media`, `@supports`, `@container`, `@layer`, `@starting-style`, `@keyframes` and `@scope (.<scene class>)` with optional `to (…)` limit. Keyframe steps use their own selectors. A selector targeting the still element's own box may use a literal opacity below 0.01, `visibility: hidden`, `visibility: collapse`, `content-visibility: hidden` or `display: none` only when it requires `[data-scene-motion]`. The still's pseudo-elements are exempt.
- **JavaScript.** Imports and re-exports with a module specifier must name `three` or a file under `three/addons/` without traversal segments or query, fragment, percent or backslash characters. Dynamic imports accept quoted strings and template literals without expressions. Validation refuses `import.meta`, computed imports, calls to `Function` and `eval` (including indirect and member calls), and member calls to `constructor`, `setTimeout` or `setInterval`. Direct timer calls can take a callback. Literal strings and concatenations of string literals are refused as timer arguments. A call to a member named `createElement` requires a quoted literal element name other than `script`. Validation also refuses strings, template literal prefixes and chains joined with `+` from string literals that start with `http:`, `https:` or `//`.
- **Copy slot.** Validation refuses a second `[data-scene-copy]`, a non-`div` slot, any slot children other than whitespace text, a slot outside the root, and a slot on or within the canvas, still or description. It refuses stylesheet selectors whose subject is inside `[data-scene-copy]`, and selector literals in the module that follow `[data-scene-copy]` with a descendant, child or sibling combinator and another compound.

For a bundle with a copy slot, validation refuses a stylesheet selector whose subject uses a type, universal or attribute selector without a class selector, ID selector or attribute carried by an element in `scene.html`. The attribute selectors `[class]` and `[id]` do not qualify the subject on their own. This applies to each nested subject in `:is()`, `:where()`, `:not()`, `:has()` and selector lists after `of` in `:nth-child()` and `:nth-last-child()`. For those bundles the module check folds string literals, template literals with foldable string expressions, literal string arrays joined with `.join()` and a literal string separator, `.concat()` on a string literal with literal string arguments, and `+` chains of those forms.

Review DOM writes, runtime-built addresses, `atob`, selectors built through variables, other ways of reaching copy nodes, and classes shared with page copy. Static checks do not cover deliberate evasion. Inspect the renders for the copy slot and canvas sharing one pinned box. Runtime results describe the reported state and sampled frames. A marker can precede the first pose, two equal crops establish stability only for those captures, and a script can falsify the evidence.

## Quick Start

From the tool directory, run `check` to survey pinned packages and shared Chromium without installing. Read `ready` and the individual statuses. Retry a consent request with `--install` only on the person's yes.

```bash
node scripts/scene-render.js help
node scripts/scene-render.js check
node scripts/scene-render.js validate --bundle /path/to/bundle
node scripts/scene-render.js render --bundle /path/to/bundle --output /path/to/new-captures
node scripts/scene-render.js checks --bundle /path/to/bundle --host /path/to/host.html --output /path/to/new-checks
node scripts/scene-render.js handoff --bundle /path/to/bundle --output /path/to/new-handoff --progress 0.9
```

## Commands

Paths are absolute. Output directories and diff files must be new, outside the tool, with existing parent directories. Existing destinations are refused even on retry, so earlier evidence remains recoverable.

| Command | Flags and result |
|---|---|
| `help`, `--help`, `-h` | Print usage with nothing installed. |
| `check` | Report the installed version of each pinned direct package and whether shared Chromium launches. `--install` authorises installation followed by a survey. |
| `validate` | `--bundle <dir>`. Print the static report, including all detected violations. Invalid bundles exit 1 with the report on stderr. |
| `render` | `--bundle <dir> --output <new dir>`. Repeat `--viewport WxH` to choose sizes. `--states top,25,50,75,end` accepts those named endpoints and percentages from 0 to 100. `--runs N` defaults to 3. `--reduced-motion`, `--no-webgl` and `--no-javascript` may be combined to exercise the still. Use `--host <absolute .html file>` for a placement preview. |
| `checks` | `--bundle <dir> --output <new dir>` with optional `--host <absolute .html file>` and repeated `--viewport WxH`. Report runtime measurements at each viewport in `checks.json`. |
| `compare` | `--a <png> --b <png>`. Both PNGs must have the same dimensions. Optionally pass `--region x,y,w,h` in whole pixels and `--diff <new png>`. |
| `handoff` | `--bundle <dir> --output <new dir> --progress <0..1>`, an optional `--host <html>`, and optional repeated `--viewport WxH`. Capture the canvas and still separately at the requested progress. |

The default viewports for capture are `1440x900`, `390x844` and `390x664`. All commands that need packages accept `--install`. The helper asks once for download consent, which includes later updates. Keep package versions and lockfile checksums pinned so an install uses the reviewed dependencies. See [NOTICE.md](NOTICE.md) and `helper/RUNNING.md`.

## What it writes

| What | Where |
|---|---|
| Node packages | `node_modules/` in this tool’s directory, from `registry.npmjs.org`. npm also uses its configured cache. If shared Playwright is missing, the same registry supplies it for the person’s browser runtime under `runtimes/browser-<lockfile-hash>` in Wiser’s user-config directory. |
| Headless Chromium | The shared Playwright browser cache, from `cdn.playwright.dev` with `playwright.download.prss.microsoft.com` as fallback. |
| Install consent | Installs follow `helper/RUNNING.md`, which says what consent records. |
| Captures, reports and optional diff PNG | See [Commands](#commands) for the caller’s `--output` and `--diff` destinations, [Output](#output) for capture files and [Runtime measurements](#runtime-measurements) for the checks report. |

## Host page

`render`, `checks` and `handoff` accept a local HTML file with exactly one `<div data-scene-slot></div>` in the same place with scripting enabled and disabled. Slots inside templates count toward the limit and the insertion slot must be outside a template. Supply surrounding copy, actions and styles. The harness replaces the slot with the fragment and adds the installed three.js import map, bundle stylesheet and module to the head. Loopback serves the composed page, stylesheet, module and three.js assets. The default host has an empty 100vh spacer after the fragment.

With `[data-scene-copy]`, the harness moves all host slot children into it in order, including comments and whitespace, preserving markup. A host slot containing an element or non-whitespace text requires a bundle copy slot and fails with a usage error when the bundle has none.

Mark headings and actions with `data-scene-keep-clear`. For marked elements outside the root, each shot records viewport rectangles in `keepClearRects`. A positive-area intersection with the root or the viewport-aligned bounding rectangle of the visible canvas or still sets `overlapsKeepClear`. These rectangles reflect transforms and may include clipped or occluded areas.

## Output

Capture writes the composed `index.html`, a viewport PNG and JSON per shot, and a report.

- **Settling.** Each run starts a fresh browser and each state a fresh page. A normal shot has six seconds for two animation-frame ticks after `data-scene-motion` and two consecutive screenshots whose decoded root crops, clipped to the viewport, match byte for byte. Still mode requires the motion marker absent and computed display, visibility, content visibility and positive opacity showing the still at capture. An unsettled shot keeps its last PNG and reports `settled: false` with `settledReason`.
- **Scroll.** Progress is `clamp(-rect.top / (rect.height - innerHeight), 0, 1)`, or 1 at scroll 0 for a root that fits the viewport. The harness scrolls the nearest scrollable ancestor or the document. `top` scrolls to zero, numeric states seek the nearest whole pixel and `end` seeks the first whole pixel reaching 1. Each shot records observed scroll, progress, scroll target, whether motion ran, root, canvas and still rectangles, both layer opacities, page and console errors and refused other-origin requests.
- **Host copy.** With a copy slot, `copyFilled` is true if the host supplied an element or non-whitespace text, false otherwise. `drawnUnderCopy` has one `{ rect, canvas, still }` entry per marked element inside the copy in document order. With copy shown, `rect` includes each outer box shadow's offset, blur and spread, clipped to the viewport. Extra captures pause animations, disable scene transitions and hide the copy. The harness waits two frames per capture, first with both layers hidden (base), then with each visible layer alone. Each measured layer records `{ exact, colour, aa, below }` from `compare`, base first. A layer records null when neither it nor any descendant passes the rectangle visibility check. Zero sampled area yields null for both. Either layer with `colour + aa` above 0 sets `overlapsKeepClear` true. Both copy fields appear in `shots.json` and each shot JSON.
- **Repeatability.** `shots.json` compares each subsequent run to run 1 for that viewport and state, counting pixels centred inside run 1's root rectangle clipped to the screenshot.
- **Handoff.** `handoff.json` compares canvas-only and still-only shots within the still-only shot's still rectangle, rounded to nearest whole pixels and clipped to the screenshot. Isolation hides other branches under the root and its `::before` and `::after`, disables scene animation and transitions, and resets visibility, clip path, filter and transform along the shown layer's ancestor chain. Hidden ancestors or the layer take their motion-absent display, with block display if still hidden. If no canvas draw is observed, the tool reports the shot as unmeasured with a reason and exits 1 without comparing that pair. A comparison rectangle with zero area is an error. If both crops are uniform, the tool records their RGBA colours and an error in the report and exits 1 with the report on stderr. Rows with more than 10 colour differences get counts in full-screenshot coordinates.
- **Pixel counts.** Both reports and standalone `compare` return `exact`, `colour`, `aa` and `below`. Exact counts RGBA changes. Pixelmatch uses its default threshold and excludes anti-aliasing from the colour count. Classification sees the full screenshot to include neighbours across the region edge. A diff PNG marks colour changes red, anti-aliasing yellow, below-cutoff changes blue and pixels outside the region transparent.

## Runtime measurements

`checks` writes the composed `index.html` and `checks.json`. Each viewport check starts from a fresh page in normal motion mode. Each result records whether the page settled before the measurement.

- `contextLoss` seeks progress 0.5. It records `motionBeforeLoss` and attempts `WEBGL_lose_context.loseContext()` only when motion is active and the scene canvas has a WebGL context already created by the page. A dispatched event yields `measured: true`, `progressAtLoss` and `defaultPrevented` after event dispatch. Other results distinguish a missing prerequisite, an unavailable extension or a timeout. The row also records the final motion marker, still opacity and page errors.
- `motionPreferenceChange` seeks progress 0.5 and records `motionBeforeSwitch`. When motion is active, it switches the preference to reduced motion and records the same scroller's height before the switch, after two animation frames in `scrollHeightAfterTwoFrames` and after 500 ms in `scrollHeightAfter`. The row records `measured`, the final motion marker and still opacity.
- `keyboardPageStep` focuses the scroller (or the body for document scroll) and presses PageDown once from a confirmed zero scroll position. It records `measured`, `scrollYBefore`, `progressBefore`, `scrollY`, `progress` and `scrollChange`. A zero delta records a step that did not scroll.
- `layoutShift` sums all buffered `layout-shift` entries from navigation to settle in `total` and sums entries with at least one source inside the scene root in `value`.

## Troubleshooting

| Result | Next step |
|---|---|
| `ready: false` from `check` | Read the package versions and Chromium remediation in the result. |
| Invalid bundle | Read the JSON violations on stderr and fix the named file or rule. |
| A still-mode shot shows motion or an empty page | Inspect its layer opacities and diagnostics, then fix the scene's fallback. |
| A capture stopped partway | Inspect the files written to that output directory. Use a fresh destination on retry. |
