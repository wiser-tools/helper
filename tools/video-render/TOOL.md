---
name: video-render
description: Renders one local HTML page whose motion answers the tool's seek to a picture-only MP4, a PNG sequence, or stills at named times, the same frames on every run at a set worker count, under one pinned HyperFrames, with a cache keyed over every input
version: 0.3.0
runs: local
gaps:
  - rendering on Windows or Linux, which no run has tested
asks:
  - render this HTML animation as a silent MP4
  - export my animated scene as a numbered PNG sequence
  - save stills at specific seconds of the animation
  - render this web animation for a player without JavaScript
  - capture every frame of this motion graphic at 30 fps
  - rerender the animation after I changed a scene asset
---

# video-render

Video-render runs only through Wiser’s local helper because HyperFrames 0.8.134, its pinned Chrome headless shell 152.0.7977.30 and FFmpeg render the person’s local HTML project on their machine. It produces a picture-only MP4, a numbered PNG sequence or stills at requested times. The pinned runtime, fixed worker count and cache keyed over every input let a conforming page produce the same decoded frames on repeat runs on this machine. Without the helper, name the blocked render and the output it would have made, explain that it needs the helper (`helper/RUNNING.md`), make no substitute and continue independent work.

Use it when an animation needs a frame clock, for example for a feed, email or slide player that cannot run scripts or a scene for a narrated video. A still of an ordinary page uses `documentor/render`. Existing recordings, joins, narration, music placement and loudness belong to the caller’s editing workflow (`illustrator/video-edit` handles edits and narration). Image generation uses `illustrator/media-generator`.

## The project

- Supply an absolute directory with `index.html` and every asset, including any animation, 3D or font library and its terms. Use regular local files. Linked entries, special files and protected paths refuse. The renderer makes a temporary copy so it can add its bridge and attributes without modifying the source.
- Mark exactly one element in `index.html` with `data-video-root`, sized to the frame in CSS pixels. Leave renderer attributes to the copy (`data-composition-id`, `data-start`, `data-duration`, `data-width`, `data-height`, `data-no-timeline`).
- For each frame n the tool dispatches a `CustomEvent` on `window` named `video-render:seek`, with `detail.time` = n/fps in seconds. The listener must set the entire frame from that time before returning. Each worker starts at its own first frame. The browser clock, timers, requestAnimationFrame and earlier seeks cannot supply state reliably.
- Freeze CSS transitions and animations into element styles before returning, as the two render clocks in `illustrator/animated-explainer` do. A library timeline such as GSAP can seek to time and write styles. Leave no running **or paused** CSS or Web Animation at load or after seeking. HyperFrames 0.8.134 re-times animations it finds. Browser capture forces reduced motion off so the motion rules apply.
- Avoid `will-change` on descendants of a scaling element. On Chrome 152 this changed up to three frames between two one-worker renders by up to 4 levels of 255. When extracting BT.709 video stills for a background, use `setparams=color_primaries=unknown:color_trc=unknown:colorspace=unknown` so inherited `cICP`, `cHRM` or `gAMA` do not darken the image in Chrome.
- Name fonts in a linked stylesheet or use `@font-face` with project-local files. For a family named in inline styles without a local face, HyperFrames may substitute its own font (including Inter for system-ui), or request Google Fonts. That request is blocked and logged. The same project works offline.

**External loads.** A loading value cannot name another origin, `//`, or a scheme other than `data:` or `blob:`. The tool screens `src`, `href`, `xlink:href`, `srcset`, `imagesrcset`, `poster`, `data`, `action`, `formaction`, `background`, `ping`, attribute and stylesheet `url(...)`, `@import` and `image-set()`, refresh URLs, iframe `srcdoc` and CSS/HTML/SVG inside data URLs (up to three levels). Malformed or over-nested embedded data refuses. A refusal identifies the file, loading rule/attribute and value. XML namespaces and script text are outside this static check. During rendering the browser sends HTTP to a dead proxy, restricts name resolution to this machine and sends no external UDP. HyperFrames’ Node process blocks outside connections and DNS. This keeps source files private and removes network availability from the result. The renderer authenticates to nothing, disables telemetry, update checks, self-install and agent skills, passes pinned Chrome by path, and removes its temporary home after the run.

## Quick start

From the helper’s video-render directory:

```bash
node scripts/video-render.js help
node scripts/video-render.js check
node scripts/video-render.js render --project /path/to/work/scene --output /path/to/work/scene.mp4 \
  --width 1920 --height 1080 --fps 30 --duration 11 --cache /path/to/work/render-cache
```

`check` reports readiness without installing or retaining files. If work stops for a download, read the opening question to the person verbatim. Use the remaining details to act on their answer or when asked. Install only on their yes, using the same command’s `--install` flag. Obtain approval for machine-level changes because they affect their other programs. See [setup checks](SETUP.md) and `helper/RUNNING.md`.

## Dependencies

Node 22+ (`node --version`), system FFmpeg (`ffmpeg -version`), the exact HyperFrames packages from the lockfile and its pinned Chrome are required for media work. MP4 read-back also requires `ffprobe -version`. Check `node_modules/hyperframes/package.json` for 0.8.134 and `chrome.launches` from a headless trial launch. Diagnose a present browser that fails rather than replacing it. `help` needs only a Node runtime. The survey can report missing parts. Packages live in the tool’s `node_modules/`, Chrome in `~/.cache/hyperframes/chrome/`. [Third-party notices](NOTICE.md) identify the locked packages.

## Commands

Run `node scripts/video-render.js <command>`. Pass each value flag once. Unknown commands, unknown, repeated, inapplicable or valueless flags refuse. Use `help [sequence|render|frames|check]`, `<command> help` or `--help` before dependency checks. Help writes usage and refuses `--install`. `check [--install]` surveys the machine and exits 0 even if it cannot render. Read `ready` and its components. A plain survey ignores install consent, launches only an available pinned browser and removes the trial profile. An authorized install and survey can finish on the same call.

All three media commands take `--project <dir> --output <path> --width W --height H --fps F --duration S`. Width and height are positive integers, fps and seconds are finite and positive. Frame count is round(S × F), a safe integer ≥1. Optional flags shared by all three are `--workers N|auto` (positive integer, default 1), `--gpu hardware|software` (default hardware), `--capture screenshot|fast` (default screenshot) and `--install`.

| Command | What to request and read |
|---|---|
| `sequence` | New directory with `frames/frame_000001.png` onward (first is frame 0), `frames/frames.sha256` and `render.log`. Each manifest line gives SHA-256 of decoded RGBA pixels, two spaces and the numbered filename. |
| `render` | New `.mp4` with even pixel dimensions. Optional `--profile publish\|intermediate`, `--frame-hashes <new-file>` for the decoded MP4 yuv420p framehash list, and `--cache <dir>`. Only the requested MP4 and optional list are deliverables. |
| `frames` | Add `--times T1,T2,...` (1–60 distinct finite nonnegative seconds) and optional `--select at\|after` (default at). Renders the whole temporary sequence and copies selected PNGs unchanged into a new directory with `frames.json`. |

Frame n is drawn at n/fps. `at` selects the last frame drawn at or before t, floor(t × fps) in exact arithmetic, clamped to the last frame. For example, 4.1 s at 30 fps gives frame 123. `after` takes the first frame strictly past t and refuses if there is none within the duration. Select ordinal n with `at` and midpoint (n+0.5)/fps, then check both frame number and filename in `frames.json`. Filenames here start at `frame_000000.png`. Distinct times may share a PNG while keeping a separate row in request order.

## Profiles

**publish** (default) encodes H.264 High at CRF 16, closed groups of round(fps/2) frames (at least 1, 15 at 30 fps, 13 at 25), two B-frames, conversion and tags to BT.709 TV range, square pixels, faststart and no edit list. Use this measured YouTube upload profile for a standalone video. **intermediate** uses H.264 CRF 0 in yuv420p, BT.709 TV range, for scenes joined before the final encode. It preserves the converted yuv420p samples exactly.

Verify the staged MP4 before giving it the requested name. The `checks` object records `true` for `videoOnly` (one video, no audio), `frameCount`, `h264`, `yuv420p`, `bt709TV`, `squarePixels`, `dimensions`, `noEditList`. Publish also checks `firstFrameKeyframe`, `keyframeSpacing`, `lastGroup` (may be shorter) and `keyframesIDR` against the actual packet NAL units. With frame hashes or caching, `decodedFrameHashes` requires one valid SHA-256 per decoded frame. Malformed MP4 box headers/sizes or invalid, empty or truncated AVC NAL data refuse. A failed read-back removes the pending file and names the check.

## The cache

A hit returns the same MP4 bytes. The key is SHA-256 of the canonical input record, including **every project file**. Its fields are `toolVersion` (the render engine’s version, currently `0.2.0`), `hyperframesVersion`, launched `chromeBuild`, `ffmpegVersion` (version line), `gpu`, `capture`, numeric `workers`, `width`, `height`, `fps`, `duration`, `frameCount`, `profile`, full `encoderArguments`, `browserSwitches`, seek bridge `bridgeSha256` and sorted `files` (relative `path`, `sha256`). Changing one scene invalidates just its project’s entry. Refuse `--workers auto` with cache because its count can change.

A pair named `<key>.mp4` and `<key>.json` is staged and published record-last. The record contains `key`, `inputs`, `bytes`, `sha256`, `frameHashes`, `sequenceHashesSha256`, `lintFindings` and `checks`. Reuse only regular single-link entries with matching key, inputs, required checks, valid hashes/counts and MP4 byte size and SHA-256. Unsafe, incomplete, unreadable, malformed or mismatching entries are misses. Replace just that pair and report `cacheReason`. Changed project files during a cached render or changed cached bytes while copying refuse publication.

## Same frames, and their scope

Compare renders on the same machine, with the same Chrome build, numeric worker count, GPU and capture mode. Regenerate comparison hashes when any changes. One worker (default) draws in order. At higher counts, browsers start at different frames, so identical seek times can rasterize differently by split. On Chrome 152, one versus three workers differed by up to 68/255 at settled zoomed glyph edges and 1/255 on labels fading over a zoom. Each repeated with one worker, and both measured Animated Explainer engines matched at one and three.

When speed matters and no reference comparison is needed, more workers or `auto` may help. HyperFrames times five spread frames on renders of ≥60 frames to choose the automatic count. A 1920×1080, 6.5 s scene took 6.7 s with auto and 12.8 s with one. A capture recovery (fresh browser, reduced workers or changed mode) invalidates the frame history and refuses the run.

Chrome uses CPU raster and full tile redraws. Without either, 119 of 150 frames of a counted 1280×720 figure differed between one and two or four workers. CPU raster alone left differences on each worker’s first mid-count frame. Disabling partial redraws alone did not improve it. Together, one, two, four and auto matched on that figure. Hardware GPU compositing and screenshot capture are the measured defaults. Software GPU and fast capture have different frame hashes.

## Output

Success prints one JSON object and exits 0 (help prints text). A work failure writes to stderr with empty stdout and exits 1. A survey returns its status in JSON.

| Command | Fields |
|---|---|
| `check` | `node` (version, ok, check), `ffmpeg` and `ffprobe` (present, version, check), `hyperframes` (present, version, ok, optional error), `chrome` (expectedBuild, build, launches, executablePath when resolved, failure and remediation when available), `ready`, and `error` on a caught setup failure. |
| `sequence` | `hyperframesVersion`, `chromeBuild`, `gpu`, `capture`, `lintFindings`, `frameCount`, `hashesPath`, `hashesSha256` (the manifest bytes), `logPath`, elapsed `seconds`. |
| `render` | Sequence fields, plus `output`, `profile`, `bytes`, `sha256`, `checks`, `sequenceHashesSha256`, `cache` (hit/miss/off), `key` (null when off) and, for an invalidated pair, `cacheReason`. `logPath` is null. `hashesPath` and `hashesSha256` identify the optional MP4 hash list and are null when omitted. |
| `frames` | Sequence fields plus `output`, `select` and `frames`. Both `logPath` and `hashesPath` are null. Each row, also in `frames.json`, gives `requestedTime`, zero-based `frame`, its displayed `time`, `file`, and `sha256` of decoded RGBA pixels. |

## Paths and publication

Use absolute canonical paths. Keep outputs, including hashes and cache, outside the tool and project to preserve both. Keep project, assets and destinations away from any `memory` directory and `.env`, `.env.*`, `*.env`, `credentials` and `credentials.json` (case-insensitive). The tool checks all project entries for protected paths, symbolic links and non-regular files before reading asset contents. Unresolvable links refuse. Cache parents must be directories and cannot contain credential files. Cache and output paths must be separate and cannot contain one another. MP4 and hashes must be distinct, new files.

Sequence and stills reserve a new directory exclusively. Stills removes its own failed destination and temporary sequence. Sequence can leave its diagnostic log or partial output after a failure, removing untrusted frames when the log fails verification. MP4 work removes the temporary sequence and stages a hidden MP4 beside the requested file. It rechecks the final name and creates any hash file exclusively before renaming. On failure it removes its own pending MP4 and newly written hashes. Choose a fresh destination for a retry to preserve earlier work. The cache record is its own completion check. See [What it writes](#what-it-writes) for install, temporary and output files.

## What it writes

| What | Where |
|---|---|
| Node packages | The locked packages go from `registry.npmjs.org` to the directory in [Dependencies](#dependencies). npm also uses its configured cache and logs. |
| HyperFrames’ pinned `chrome-headless-shell` | With consent, HyperFrames’ `browser ensure` installer fetches the pinned build named above once from `storage.googleapis.com` (Google’s Chrome for Testing storage). It takes about 200 MB on disk in the Chrome cache named in [Dependencies](#dependencies). |
| HyperFrames settings and install record | `~/.hyperframes/config.json` holds the default telemetry switch and a random install id. `~/.hyperframes/install-state.json` records installation. The installer writes them once when it installs Chrome. Each render uses its own temporary home, leaves both files alone and sends no telemetry. |
| Install consent | Installs follow `helper/RUNNING.md`, which says what consent records. |
| Temporary project copy, per-run HyperFrames home, PNG frames, bridge script, browser wrapper and trial launch profile | System temporary storage, in `wiser-video-render-<random>`, `wiser-video-frames-<random>` or `wiser-video-encode-<random>`, and `wiser-video-probe-<random>` for the trial launch. Each is removed on success or failure. A kill can leave one. |
| MP4 awaiting verification | A `.wiser-video-render-<random>.mp4` sibling beside `--output`. See [Paths and publication](#paths-and-publication) for the checked rename and failure cleanup. A kill can leave it. |
| Cached MP4 and its record | In the caller’s `--cache` directory, `.wiser-video-cache-<random>.mp4` and `.wiser-video-cache-<random>.json` are renamed once complete, as described in [The cache](#the-cache). |
| Render outputs | [Commands](#commands) lists the requested MP4, frame hashes, sequence files and stills. |

## Troubleshooting

| Symptom | Action |
|---|---|
| `Node … is too old; video-render requires Node >=22`, `FFmpeg is missing or cannot run` or `ffprobe.present: false` | Check the named runtime in [setup](SETUP.md). MP4 read-back needs ffprobe. |
| Package version missing, unreadable, wrong or resolved outside this tool | Check the pinned install. If an approved install fails, read its cause and clean only the failed package tree before retrying. |
| `chrome-headless-shell … failed during launch` or other trial failure | Read `failure` and `remediation`. Causes include packages, missing, permission, host, launch, protocol and version. Only a missing executable warrants a download. Linux ARM64 has no pinned shell for this installer. |
| `Project file … references …`, `… is a protected memory or credential path`, link or special file | Supply the local regular asset in a clean project. For `video-render refused a connection to fonts.googleapis.com:443` in the log use a linked stylesheet or local face. |
| `index.html has N data-video-root elements` | Mark exactly one element at frame size. |
| `HyperFrames render failed`, `HyperFrames recovered from a failed capture …`, missing or wrong logged Chrome build | Inspect the sequence log when retained. Fix the page or runtime, use a new path and reduce workers or close other heavy work for repeated capture failures. |
| `HyperFrames wrote N frames; expected …`, unnumbered or missing frame, wrong RGBA geometry or invalid hash | Check the requested grid and page load. A verified sequence must have the expected number of same-size four-channel frames. |
| `MP4 check … failed` | Correct the named encoder, packet, metadata or decoded-frame check and retry to a fresh file. Report a repeat. |

`lintFindings` repeats HyperFrames’ lint output. A seek-driven page can legitimately draw `css_transition_used` because its listener freezes transitions at the frame time. The renderer does not enable strict lint.

### Reading a failed verification

A failed FFmpeg encode, ffprobe read-back or hash pass names the stage and its exit or signal. Inspect the input and `-version` check before retrying. A missing or non-numbered PNG, wrong width/height/channel count or sequence index other than 1 at the start cannot prove the requested grid. For a cache miss after copying, `Cached MP4 changed while copying` requires fresh paths. `Project files changed during rendering` requires stable inputs.

- `MP4 check keyframesIDR failed` can identify an invalid AVC NAL length size, empty packet data, truncated AVC length or truncated AVC NAL unit. Every keyframe and packet key flag must agree with the IDR data.
- `MP4 check noEditList failed` can identify a truncated box header, truncated extended box header, invalid box size or an edit list. Inspect the staged file’s source or encoder settings.
- `video-render refused a lookup of <host>` and `video-render refused a connection to <host>:<port>` identify blocked network activity. Replace a remote asset with its local copy.
