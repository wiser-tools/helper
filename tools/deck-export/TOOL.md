---
name: deck-export
description: Writes a new reveal.js deck project on disk, from a brand template or as a self-contained starter, and renders a finished deck to a PDF or to one PNG per slide
version: 0.3.0
runs: both
hosted:
  - pdf 8MiB 60s
  - png 8MiB 60s
asks:
  - export my finished slide deck as a printable PDF
  - save each slide as a separate PNG
  - start an offline slide deck with the runtime bundled
  - set up a reveal.js project from our brand template
  - give me slide images from this HTML presentation
  - create a blank deck I can present without internet
---

# deck-export

Use `scaffold` to start a reveal.js project, `pdf` for a printable deck and `png` for an image of each slide. For slide content and design, use `documentor/create-presentation`. For a single HTML page, use `documentor/render`. Long-form print documents and EPUBs need a document layout.

## Run locally

Call `run_tool` with tool `deck-export`, script `deck.js` and an argument array. For example, `["pdf", "--input", "/work/Board/Board.html", "--output", "/work/exports/Board.pdf"]`. The equivalent shell commands below run from the installed folder listed in `helper/TOOLS.md`. Use Node 18 or newer. Pass absolute file paths because the helper starts in the tool directory.

```bash
node scripts/deck.js help
node scripts/deck.js check
node scripts/deck.js scaffold --output "/work/Board" --title "Board"
node scripts/deck.js pdf --input "/work/Board/Board.html" --output "/work/exports/Board.pdf"
node scripts/deck.js png --input "/work/Board/Board.html" --output "/work/exports/images" --scale 1
```

## Dependencies

`help`, `-h` and `--help` print usage without packages. `check` reports the integrity of the carried reveal.js files, the presence of Playwright, and whether Chromium actually launches. Read the verdict even on exit 0, e.g. `{"reveal.js":true,"playwright":true,"chromium":false,"remediation":"…"}`.

Scaffolding needs no installation. For a first render that needs a download, give the person the install question. After approval, repeat the command with `--install`. To prepare and survey in one call, use `check --install`. Without explicit authorization on that call, `check` only surveys. `WISER_ALLOW_INSTALL=1` also authorizes installation for unattended runs. See `helper/RUNNING.md` for consent, exit codes and shared stops.

## What it writes

| Command | Files and locations on the person's machine |
|---|---|
| `help` / `check` | Help writes only to stdout. A survey writes no deck and downloads nothing. If the driver is present, its trial launch can use a temporary Chromium profile in the system temp directory and create the Linux compatibility files described below. |
| `scaffold` | Creates the project directory as needed, then `<title>.html` and sibling `<title> Assets/` under `--output`. An existing deck file or assets directory stops the run to preserve previous work. |
| `pdf` | Writes the PDF at `--output`, creating missing parents. An existing file at that path is replaced. |
| `png` | For a `.zip` destination, writes or replaces one ZIP there. For a directory, creates it as needed and writes `slide-001.png` upward. Matching names are replaced. Other files, including surplus images from an older, longer export, remain. Use a fresh directory when the folder itself is the deliverable. |

The CLI assembles the input ZIP and rendered files in memory. It creates no temporary upload ZIP or extracted deck on disk. It checks the complete export against the limits below before writing the deliverables. Browser launches use Playwright's temporary files. Hosted exports return file bytes to the caller.

**Packages and caches.** The helper installs `documentor/browser-runtime` in the `lib/` folder beside the tool. The tool reuses a complete Playwright installation in `browser-runtime/node_modules/` under that library or a matching per-user runtime. A new install writes `runtimes/browser-<lock-hash>/node_modules/` under the Wiser configuration directory, with the runtime manifests alongside. Installation stages in a sibling `browser-<lock-hash>.tmp-*` directory and cleans up on ordinary failure. A hard kill can leave staging behind. The installer clears matching staging directories older than an hour on a later install. On Linux a survey or launch can compile missing headless-compatible libraries in the active runtime's `node_modules/.wiser-lib/`.

The Wiser configuration directory is `~/Library/Application Support/wiser` on macOS, `%APPDATA%\wiser` on Windows, and `$XDG_CONFIG_HOME/wiser` or `~/.config/wiser` on Linux. Explicit install consent can write `.wiser-consent` there via a temporary sibling. npm fetches Playwright from `registry.npmjs.org` and writes its configured cache (normally `~/.npm` or `%LOCALAPPDATA%\npm-cache` on Windows. `npm config get cache` prints the location).

**Browser build.** Playwright keeps Chromium under `~/Library/Caches/ms-playwright` on macOS, `%LOCALAPPDATA%\ms-playwright` on Windows or `$XDG_CACHE_HOME/ms-playwright` (default `~/.cache/ms-playwright`) on Linux. A directory set with `PLAYWRIGHT_BROWSERS_PATH` overrides the default. The special value `0` selects `.local-browsers/` under the installed playwright-core package. The runtime tries a complete cached build of the same artifact when its expected one is missing. If a download is needed, Playwright uses `cdn.playwright.dev` with fallback to `playwright.download.prss.microsoft.com`. A failed launch can indicate permissions or missing OS libraries even with a complete download. Use the remediation from `check` to distinguish those cases.

## Scaffolding

Pass `--output <project directory>` outside the installed tool so the new deck lives with the person's work. `--title` defaults to the directory's name. Unsafe filename characters are removed from the HTML and assets names. The visible title keeps them.

- **From a template.** Pass `--template <absolute HTML path>`. The template requires a sibling folder named for the HTML basename plus ` Assets`. The tool copies that folder, rewrites its references, and replaces `{{TITLE}}` and the HTML title. The deck inherits the template's layouts, fonts and network dependencies. If a requested template is missing, correct the path. If offline presentation is required and the named template's dependencies are remote or unknown, resolve that choice with the person before substituting a starter.
- **From the starter.** Omit `--template`. The HTML has three placeholder slides between `<!-- SLIDES START -->` and `<!-- SLIDES END -->`. Its assets include reveal.js 5.2.1, styles, syntax highlighting, speaker notes, the selected theme, applicable fonts and their licences. The project opens offline without a build step. Remote font imports in the theme are stripped. `fontsStripped: true` signals that the host's fallback faces may be used.

| Starter option | Values | Default |
|---|---|---|
| `--theme <name>` | A carried reveal.js theme. An unknown name prints the available list. | `white` |
| `--ratio <ratio>` | `16/9` (1920 × 1080), `4/3` (1024 × 768), `1/1` (1024 × 1024) | `16/9` |
| `--transition <name>` | `slide`, `fade`, `convex`, `concave`, `zoom`, `none` | `slide` |

## Rendering

Local `pdf` and `png` require `--input` and `--output`. Supply a ZIP or the HTML file itself. For HTML, the CLI includes only that file and its sibling `<HTML basename> Assets/` tree. It skips hidden entries and refuses symbolic links in the assets tree so the upload stays within the named project. The local collection is limited to 1,000 files and 8 MiB. For a different folder structure, supply a ZIP that preserves the relative paths.

**Hosted calls.** Only `pdf` and `png` can run hosted. Send one ZIP containing the HTML and all referenced files. The upload has `name` ending in `.zip`, `mediaType` and `bytes`. Use the JSON options below and optionally `output`, a simple filename ending in `.pdf` or `.zip` (defaults `deck.pdf` and `slides.zip`). The response holds `answer` and `files`. Each file has `name`, `mediaType` and `bytes`. PDF returns one PDF, PNG one ZIP of numbered images. Scaffolding writes a local project, and checking surveys the local machine.

| CLI option | Hosted JSON key | Effect |
|---|---|---|
| `--entry <name>` | `entry` | HTML path inside the ZIP. Defaults to root `index.html` or the sole HTML file. Name the entry when ambiguous. |
| `--width N`, `--height N` | `width`, `height` | Override either dimension in whole pixels. Otherwise each uses the initialized deck's numeric dimension, falling back to 1920 wide or 1080 high for nonnumeric settings. A PNG export under 88 pixels tall does not finish on Wiser's hosted service, whose browser captures nothing from so short a window. |
| `--scale N` | `scale` | PNG pixel density, integer 1–4. Default 2. A 1920 × 1080 slide yields 3840 × 2160 pixels at scale 2. |
| `--timeout MS` | `timeout` | Load/initialization timeout in whole milliseconds, 1–45,000. Default 30,000. |

The browser resolves GET requests against the uploaded entry with networking disabled. The runtime uses the pinned `reveal.js`, `reveal.css`, `reset.css`, `highlight.js` and `notes.js` by basename, even for matching CDN references. An inline runtime cannot replace the pinned constructor. Uploaded scripts can attempt connections, but the context blocks external traffic, service workers and sockets. Missing font files and missing relative CSS imports can fall back. Other missing assets or external references fail the export. Bundle assets if the final appearance depends on them.

PDF uses reveal.js print layout (`?print-pdf`) at slide size, including backgrounds. Fragment expansion can add printed pages. PNG captures every horizontal or vertical slide in order, at rest with transitions and responsive scrolling disabled. It uses `?export=png` so a slide's own script can display an animation's finished state.

**Both routes enforce the same limits.** JSON and ZIP input each allow up to 8 MiB. The ZIP allows at most 1,000 entries and 32 MiB expanded. Unsafe paths, links, encryption and unsupported archive formats are refused. A deck needs 1–24 slides and a PDF can contain at most 24 printed pages. Each dimension after scaling must fit 8,192 pixels and the image must fit 16,777,216 pixels. The whole browser job has 60 seconds. The serialized answer must be under 48,000 characters and the total file payload under 4 MiB, including PNG ZIP framing. A render over a limit returns no partial result. Reduce scale, dimensions, assets or slide count according to the refusal.

## Results and success checks

Successful commands other than help print one JSON object to stdout. Errors and per-image directory progress go to stderr. A failed command exits 1.

| Command | What to verify |
|---|---|
| `check` | Read `reveal.js`, `playwright` and `chromium`. Only a successful trial launch makes `chromium` true. Restore the installed tool if the carried runtime is incomplete. |
| `scaffold` | Open `deck` with the returned `assets` folder beside it. Verify `title` and `source`. A template result names the template. A starter reports theme, size, transition and `fontsStripped` and opens offline. |
| `pdf` | Open the named `output`. Page count should equal `slides`. Check the reported `width` and `height` against the requested size or deck configuration. |
| `png` | Check `output`, `format`, size and `scale`. The `files` list should have `slides` entries in order. Directory output gives absolute image paths, ZIP output gives entry names. |

## Troubleshooting

| Symptom or message | Recovery |
|---|---|
| `--output is required`, relative path or path inside the tool | Name an absolute destination in the owning work folder. Use a `.pdf` filename for PDF and a directory or `.zip` filename for PNG. An existing non-ZIP file cannot be an image directory. |
| `a deck already exists` or assets folder already exists | Choose another title or project directory to protect the existing project. |
| `no assets folder at` | Place the template HTML beside its matching `<name> Assets` folder. |
| Unknown theme, ratio or transition | Choose one of the values in the error. Scaffold validates these starter choices before writing. |
| `Chromium cannot launch` or `chromium:false` | Read the single `remediation` from `check`. It distinguishes a missing build, an executable permission, a crash and a host library gap. For an unwritable browser cache, select a writable `PLAYWRIGHT_BROWSERS_PATH`. |
| `the deck did not initialize within the requested timeout` | Check the ZIP entry, assets and reveal.js initialization. Increase the timeout within the 45,000 ms limit if initialization needs longer. |
| `an asset is missing from the upload or uses an external address` | Include or embed the asset. Check the named assets folder for local HTML and relative paths inside ZIPs. |
| `deck must contain 1 to 24 slides.` or PDF expands beyond 24 pages | Choose the deck entry with its slide sections. Split an oversized deck or disable separate fragment pages. |
| `the browser could not export this deck` | Open the same HTML locally and inspect the failing slide. The CLI withholds browser error text because it can quote the person's deck. |
| White PDF pages hide a dark deck's white text | In `@media print`, paint `--deck-bg` on reveal.js's `.pdf-page` wrapper. Keep each slide's own background colour (`data-background-color`), gradient (`data-background-gradient`) or image visible above it. A rule that clears slide backgrounds erases that artwork. |
| Arrows or slide numbers appear in PNGs | Disable those controls in the deck configuration before rendering. |
| A progressive reveal shows only its first state | Capture advances slides, not fragments. Split states into separate slides for one image per state, or remove fragments for a final-state image. Clarify the intended result if needed. |
| Fonts look wrong | Include the font files in the uploaded assets and reference them relatively. If the font is unavailable, identify the fallback in the handoff. Do not download the webfont as a substitute: it is an outside fetch the person did not ask for, of a file whose licence the deck does not carry. |

## Licences

The licence terms of the carried reveal.js files, and of the highlight.js and font files among them, are in [NOTICE.md](NOTICE.md).
