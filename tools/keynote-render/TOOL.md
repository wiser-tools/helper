---
name: keynote-render
description: Builds and edits native Keynote decks from JSON or markdown SSOT, with zArchive safety before every in-place mutation
version: 0.3.0
runs: local
local-only: drives Keynote on the member's Mac
asks:
  - build an editable Keynote file from my Markdown slides
  - sync revised slide text without moving my Keynote shapes
  - convert this Keynote presentation to PowerPoint
  - export slide images using Keynote
  - render a PDF from my native Keynote deck
  - turn this slide JSON into a Keynote file
---

# keynote-render

Use this tool for an editable `.key` file or Keynote's own PDF, PowerPoint, HTML or slide-image export. Use `sync` for ongoing Markdown edits so hand-placed shapes and masters survive. Use `build` for a new deck from JSON. The caller supplies the slide content. For an HTML presentation use `documentor/create-presentation`.

## Run locally

Call `run_tool` with tool `keynote-render`, script `render.js` and an argument array. For example, `["inspect", "--deck", "/work/Review.key", "--slide", "2"]`. Find the installed folder in `helper/TOOLS.md`. Shell equivalents run from that folder with absolute paths:

```bash
node scripts/render.js help
node scripts/render.js check
node scripts/render.js themes
node scripts/render.js sync --md /work/slides.md --deck /work/Review.key --brand /work/brand.yaml --confirm
node scripts/render.js build --spec /work/deck.json --brand /work/brand.yaml --out /work/New.key
node scripts/render.js snapshot --deck /work/New.key
node scripts/render.js export --deck /work/New.key --format pdf
```

## Dependencies

Use Node 18 or newer. `help` (also `-h` or `--help`) needs no packages. `check` tests osascript and looks for Keynote without opening the app. Read `osascript`, `keynote` and `keynoteApp` in its JSON. Commands that reach Keynote require a Mac with working JXA (`osascript -l JavaScript -e 'JSON.stringify(true)'`) and either `/Applications/Keynote.app` or `/Applications/Keynote Creator Studio.app`. Run `themes` to verify that macOS permits the calling app to control Keynote. See `helper/RUNNING.md` for install consent, exit codes and shared stops.

## What it writes

| Command | Destination |
|---|---|
| `help`, `check`, `themes`, `layouts`, `inspect` | Results go to stdout. `layouts` opens a temporary Keynote document to read its masters and closes it without saving. The CLI creates no staging file for these commands. |
| `build` | Saves a new deck at `--out`, defaulting to the spec path with `.json` replaced by `.key`. Creates missing parent directories. Replacing an occupied output needs `--confirm`. Choose a fresh name to keep the previous file. |
| `sync` | Builds at `--deck` if missing. For an existing deck, saves changes in place and makes an archive as described below. On a patch, optional `--out` also writes a snapshot directory. The patch is saved before snapshotting. If snapshotting fails, inspect the deck before retrying. Build and no-op modes return `archivePath: null` and skip that snapshot. |
| `update-slide`, `insert-slide`, `delete-slide` | Archive the existing `--deck` file, edit it and save it at the same path. |
| `snapshot` | Keynote writes one image per slide into `--out` or a sibling directory named `<deck basename>-slides`. |
| `export` | Keynote writes the requested format at `--out` or beside the deck using its basename plus `.pdf`, `.pptx`, `.html` or `-images`. The images format writes a directory. |

Before a patch or single-slide mutation, the tool copies the saved deck into sibling `zArchive/`, creating the directory as needed. `--archive-dir` selects another absolute directory. The name is `YY-MM-DD Vn - <original filename>`, e.g. `26-08-05 V1 - Review.key`. For that date and filename the next number is the highest existing version plus one, starting at 1. An archive failure stops the edit. Use the returned `archivePath` to locate the pre-edit copy. Replacing a `build`, `snapshot` or `export` destination also needs `--confirm` but has no archive step. Keep outputs and archives outside the tool directory. See `wiser-expert/references/conventions.md`.

Keynote supplies the renderer. Deck operations need no browser build, browser cache or tool-managed temporary render files. The installed tool includes its YAML reader. Only a branded command with both the bundled reader and usable locked packages missing needs an install. On approval, `--install` (or `WISER_ALLOW_INSTALL=1` for unattended runs) allows npm to install into `node_modules/` under the installed keynote-render folder from `registry.npmjs.org` and use its configured cache (normally `~/.npm`, located with `npm config get cache`). Explicit install consent can write `.wiser-consent` via a temporary sibling under `~/Library/Application Support/wiser/`.

## Commands

Prefix each row with `node scripts/render.js`.

| Command | Arguments and result |
|---|---|
| `themes` / `layouts` | List installed theme names, then use `layouts --theme "Theme Name"` to list its masters. |
| `sync` | `--md <markdown> --deck <key>`, optional `--brand <yaml>`, `--theme <name>`, `--out <snapshot dir>`. A new deck needs a theme from the flag or brand. An existing deck requires `--confirm` even if inspection later finds no changes. |
| `build` | `--spec <json>`, a theme from `--theme` or `--brand`, optional `--out <key>`. The theme flag overrides the brand. |
| `inspect` | `--deck <key> --slide N`. Reports master layout, placeholders, text items and notes. Slide numbers start at 1. |
| `update-slide` | `--deck <key> --slide N --confirm` and one or more of `--title`, `--body`, `--notes`, `--texts`, `--image`, `--layout`. Pass `--layout` only to change the master. |
| `insert-slide` | `--deck <key> --confirm` with optional content fields, `--layout <master or intent>` and `--after N`. Zero inserts at the front. Omitting the index appends. |
| `delete-slide` | `--deck <key> --slide N --confirm`. Later slides are renumbered. |
| `snapshot` / `export` | `--deck <key>`, optional `--out <path>`. For `export`, pass `--format` with `pdf`, `pptx`, `html` or `images`. Select a fresh destination or confirm replacement. |

For single-slide edits, `--body` takes a string or a JSON array of lines. `--texts` takes a JSON object mapping semantic keys or numeric text-item indices to strings. Use `--brand` to map keys or layout intents. `--image` takes one absolute image path. On update it replaces the slide's existing images.

```bash
node scripts/render.js update-slide --deck /work/Review.key --slide 2 \
  --title "Decision" --body '["Approve the budget","Name an owner"]' --confirm
```

## Markdown deck format

```markdown
## Slide 1. Budget decision

layout: bullets
texts.subtitle: Two requests

On slide:
- Approve the budget
- Name an owner

Presenter notes:
Ask for a decision before moving on.
```

Use one `## Slide N. Title`, `## Slide N: Title` or ordinary `## Title` per slide. File order determines order. Before `On slide:`, optional `layout:`, `image:` and `texts.<key>:` lines select a layout, image paths and secondary text. Relative images resolve beside the Markdown. The numbered course format also accepts `**Visual (full slide):** path` and ignores introductory `**Purpose:**` metadata.

`On slide:` or `On-slide:` introduces body lines. A repeated heading title is consumed once. A short initial non-list line ending in a colon supplies `texts.subtitle` unless set explicitly. List markers are stripped, inline emphasis and code markers are removed from body text, and ordinary prose stays. `Presenter notes:` or `Notes:` starts the notes.

**Sync matches by position.** It reports title mismatches, patches changed fields on existing slides, appends extra Markdown slides, and keeps deck-only trailing slides as `keep-extra`. Use `--allow-delete` only when those trailing slides should go. A reordered Markdown file can put content on the wrong hand-designed slide. To preserve custom shapes during a reorder, move the slides in Keynote first. On existing slides, sync keeps the master and leaves omitted body/notes alone. Named images replace all existing images on that slide. A layout applies to an insertion or new build.

## JSON deck and YAML brand

The only top-level spec key is `slides`, a nonempty array. A slide accepts optional `layout`, `title`, `body` (string or array of lines), `texts`, `notes` and `images`. Each image needs a path, absolute or relative to the spec, with optional numeric `x`, `y`, `width` and `height` in points. Unknown fields are refused so misspellings do not silently drop content.

```json
{"slides":[{"layout":"bullets","title":"Budget","body":["Approve the budget"],"texts":{"subtitle":"Decision"},"notes":"Name an owner.","images":[{"path":"assets/chart.png","x":100,"y":140,"width":400}]}]}
```

The brand's optional `layouts` maps intents to masters, `texts` maps master names and semantic keys to zero-based indices, and `logo` places an image during a build. The logo path resolves beside the YAML file and uses the same position and size fields as slide images. `slides` accepts `all` (default), `first`, or a list of slide numbers starting at 1. Omit a slide layout for the theme's default.

```yaml
theme: Basic Color
layouts:
  bullets: Title & Bullets
texts:
  Title & Bullets:
    subtitle: 1
logo:
  path: assets/logo.png
  x: 880
  y: 28
  width: 110
  slides: [1, 3]
```

## Results and recovery

Help prints usage. Other successful commands print one JSON object. Errors go to stderr with exit 1.

- For `build`, verify `outputPath`, `theme`, `slideCount`, the per-slide results and `warnings`. A new Markdown build reports `mode: "build"` and the `deck` path.
- For an existing deck, check `mode` (`patch` or `noop`), `ops`, `summary`, `applied` and `archivePath`. A patch reports `verify` for the first updated slide, when present, and `snapshot` when requested. Inspect other changed slides when their appearance matters.
- Single-slide edits report their operation and archive path. A snapshot reports `slideCount` and `outDir`. An export reports `exported`, `format` and `outPath`. Inspect these files before delivery.

| Symptom | Recovery |
|---|---|
| Missing osascript or Keynote | Run on a Mac with the JXA interpreter and a recognized Keynote app in Applications. Recheck presence, then use `themes` to test access. |
| Automation denied | Enable Keynote under the calling app in System Settings → Privacy & Security → Automation. If Keynote times out, check for an open dialog. |
| Change requires `--confirm` | Review the intended edit before confirming. For an occupied output choose a new `--out` to keep the old one. |
| Archive copy failed | Ensure the saved deck is a regular file and the archive directory is writable. Correct the path or use `--archive-dir` before retrying. |
| `keep-extra` | Review the trailing slides. Pass `--allow-delete` only if their removal is intended. |
| Invalid spec or brand, unknown option/command | Correct the named fields or use `help` for accepted arguments. Use `themes` and `layouts` for installed names. |
| Output resolves inside the tool | Choose a work directory so edits or reinstalls cannot interfere with the deliverable. |
| Missing/hidden placeholder, missing item or unmapped key | Read `warnings` even after exit 0. Inspect the slide's text-item indices, map the content via `texts` in the brand or use a numeric index, then rerun from the corrected source. |
