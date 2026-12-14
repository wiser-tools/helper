---
name: timeline
description: Cuts silent recordings to exact planned frames and writes a BT.709 video, an OpenTimelineIO timeline and processing records
version: 0.2.0
runs: local
requires-python: ">=3.11,<3.14"
gaps:
  - Cutting a recording that carries audio
  - Slowing a segment down or changing its speed by other than a whole number
  - Cutting a segment longer than 18,000 output frames
asks:
  - cut this silent recording at the exact frame numbers
  - speed up the waiting section of this screencast
  - assemble these silent clips in the order on my cut list
  - export my frame cuts as an OpenTimelineIO timeline
  - check the rendered frames against the source recording
  - render the planned cuts as a silent BT.709 video
---

# Timeline

Wiser's local helper cuts the person's silent recordings on their machine with Python, FFmpeg and ffprobe. Without the helper the app can prepare the frame plan. Say the render needs the helper (`helper/RUNNING.md`) to produce the video, timeline, receipt and record. Make no substitute and continue independent work.

Capture and redact first with `producer/screen-capture/TOOL.md`. Timeline cuts integer source frames from one or more recordings. The calling skill sets loudness and makes the delivery encode afterward with `illustrator/video-edit/TOOL.md`. Timeline renders no HTML or HyperFrames composition. It reaches no account. Its only network use is the consented wheel install.

## Inputs

Keep the requested cut and destination in `<cut_request>` and the supplied plan and recordings in `<source_material>`. Ask before render if the source, frame range or destination is ambiguous. Use the person's production project (`projects/<slug>/`, or its existing location in an older `work/` folder).

Pass an absolute plan path and a new absolute output directory with an existing parent. Source paths may be absolute or relative to the plan directory. Open only screened, resolved paths. Refuse private configuration and `memory` by resolved spelling (including symlinks), credential storage by device and inode (including hard links), and output inside the tool. A hard link carries no other spelling for a name-only check.

Each source must have one fixed-size video stream, no audio and a constant rate equal to the plan's positive integer fps. All dimensions must match and be positive and even. Require `yuv420p`, TV range and identity display matrix. Refuse full range (`color_range=pc`), rotation and flips, including flips that report rotation 0. Decode with `-noautorotate` to preserve stored samples. Declared primaries, transfer and matrix must be BT.709. Treat unknown or absent colour fields as BT.709 and absent range as TV. Record source tags as read and report assumptions by source id.

## Quick Start

Run from this directory. Through Wiser's local helper every command, help and check included, needs Python 3.11 to 3.13: the helper runs the newest `python3.N` on PATH in that range, then `python3` if it is in range. If none is, it refuses with `This tool needs Python >=3.11,<3.14, and no interpreter on PATH matches: …`, naming what it tried, and the person needs a Python 3.11 to 3.13 on PATH. Run directly, help and check work on Python 3.9 or newer without packages. On Python 3.9 or 3.10, render stops with `render refuses Python <version>; requires Python 3.11 to 3.13 only` and check reports `python.supported: false`.

Run directly, use the same interpreter for check and render. If the default Python is outside the render range, repeat the version check with a supported interpreter (for example, `python3.11`) and use it in the commands below.

```bash
python3 scripts/timeline.py help
python3 scripts/timeline.py check
python3 scripts/timeline.py render --plan /absolute/project/plan.json --output /absolute/project/cut
```

Read the survey fields even on exit 0. If render reports `packages missing`, show the full report to the person. With their consent, repeat the same render with `--install` to finish the cut. `WISER_ALLOW_INSTALL=1` permits unattended installation. A consent marker matching this copy's realpath also authorizes it.

## Dependencies

Timeline installs no system program. See [setup](SETUP.md) for a failed check and [NOTICE.md](NOTICE.md) for package metadata.

| Dependency | Needed for | Presence check |
|------------|------------|----------------|
| Python 3.11 to 3.13 only, with venv and compatible binary wheels | Render and its pinned packages | `python3 -c 'import sys; print(sys.version.split()[0]); sys.exit(not (3, 11) <= sys.version_info[:2] <= (3, 13))'` prints the version and exits 0 |
| Python venv | Tool-local wheel environments | `python3 -m venv --help` prints usage |
| FFmpeg with libx264 | Frame selection, H.264 encoding, Kinocut operations and tag remux | `ffmpeg -hide_banner -encoders` lists `libx264` |
| ffprobe, supplied with FFmpeg | Source validation and output readback | `ffprobe -version` succeeds |

`check` reports the Python version and whether it is 3.11–3.13. It reports the platform and machine, with `platform.supported` false for a macOS Python without pinned wheels (any machine other than arm64) and true otherwise. It also reports FFmpeg/ffprobe paths and versions, libx264 availability, and this interpreter's environment directory and 35 pin checks. It installs nothing and writes no consent marker. Read `ok` and `state` (`absent`, `incomplete`, `complete`). Exit 0 means the survey completed, even with missing requirements.

Kinocut 1.16.1 needs Python 3.11+. OpenTimelineIO 0.18.1 has binary wheels for 3.9–3.13 on Apple Silicon macOS, Linux x86_64 and aarch64, and Windows. Render needs the intersection, 3.11–3.13, with compatible wheels. On Intel or Rosetta Python on macOS, render refuses before reading the plan. The survey runs and reports `platform.supported: false`.

## Configuration

Render takes no account, credential or configuration file. It refuses `--env`. Installation uses the helper's install consent (`helper/RUNNING.md`). When pins are missing, the report names all 35, the hosts `pypi.org` and `files.pythonhosted.org`, the size (about 95 MB) and the tool-local destination `.venv/python<major>.<minor>/`. Only on consent, repeat the same render with `--install` to install and finish it. `WISER_ALLOW_INSTALL=1` authorizes unattended installation. Existing install consent bound to this helper copy's realpath also suffices. Ignore consent for another copy.

| Install write | Destination and limits |
|---|---|
| 35 binary wheels, exactly as pinned in `requirements.txt` | This tool's `.venv/python<major>.<minor>/`, one environment per interpreter. No machine-Python install or compilation. Refuse an unavailable wheel and never substitute versions. |
| Install consent record | When an authorized install starts in a helper copy, Timeline writes `.wiser-consent` in the helper folder, the one holding `TOOLS.md`. It records that folder's realpath, the install date and the tool name `Timeline`. Help and check write nothing. |
| pip download cache | None survives. Installer flags and the sanitized child environment disable caching and version checks. |

## Usage

Prefix with `python3 scripts/timeline.py` using the checked interpreter. Pass each allowed flag once, with separate values and no positional extras. Importing the entry script runs nothing.

| Command | Purpose and arguments |
|---------|-----------------------|
| `help` | Complete usage, before dependency checks; no arguments |
| `--help` | Top-level alias for help; no arguments |
| `check` | Read-only survey, one JSON object; no flags |
| `render` | Validate and render one plan; requires `--plan` and `--output`; accepts `--install` |

| Flag | Command and effect | Default and bounds |
|------|--------------------|--------------------|
| `--help` | Top-level only: print usage | No other arguments |
| `--plan <path>` | render: JSON plan | Required, absolute existing file; resolved before reading |
| `--output <path>` | render: new directory for the four files | Required, absolute, parent exists, outside this tool; existing destinations refused |
| `--install` | render: authorize the pinned install and finish this render | Off; refused by help and check |

### Plan JSON

```json
{
  "fps": 30,
  "sources": [{"id": "rec", "path": "rec.mp4"}],
  "segments": [
    {"id": "open", "source": "rec", "start": 120, "end": 300, "speed": 1},
    {"id": "work", "source": "rec", "start": 300, "end": 480, "speed": 2},
    {"id": "answer", "source": "rec", "start": 480, "end": 1110, "speed": 1}
  ]
}
```

These are exactly the required keys at each level. Unknown and duplicate JSON keys are refused by name. `sources` and `segments` are nonempty lists. At most 63 segments are accepted: one Kinocut trim per segment plus the merge fits its 64-step workflow limit. A segment gives at most 18,000 output frames, ten minutes at 30 fps, so its Kinocut trim stays well inside Kinocut 1.16.1's 600-second limit per FFmpeg step; split a longer one. Ids are unique across both lists and use only lowercase ASCII letters, digits and hyphens. Every segment names a declared source. `fps`, `start`, `end` and `speed` are integers, never booleans or numeric strings. `fps` is positive. `0 <= start < end <= source frame count`, with `end` exclusive. `speed >= 1`, and `end - start` must be divisible by speed. Segments may reuse or overlap a source. List order is cut order.

Each segment contributes `(end - start) / speed` frames. Output frame `j` within it comes from source frame `start + j * speed`. FFmpeg declares BT.709 TV range with `setparams` before trimming, avoiding conversion of assumed BT.709. Use `trim=start_frame:end_frame` and new timestamps, plus frame-number `select` at speeds above 1. Kinocut 1.16.1's `kino speed` uses setpts alone and misses exact frames.

## Output

On success, render prints one JSON object with `files` (each filename maps to `path` and `sha256`), `frame_count`, MP4 read-back `duration` in seconds, `tags` (all four read-back colour tags), and `assumed_bt709` source ids. Exit is 0. On failure the diagnostic goes to stderr, stdout stays empty and exit is 1.

The new caller-named `--output` directory contains exactly four files.

| File | Contents |
|------|----------|
| `cut.mp4` | H.264 libx264, yuv420p, plan rate, BT.709 primaries, transfer and matrix, TV range, in H.264 VUI and MP4 colr metadata |
| `cut.otio` | OpenTimelineIO timeline of the same plan, global start 0, one video track, one clip per segment, original source URI and full available frame range; clip source start is the planned first frame and duration the output length, with LinearTimeWarp for speeds above 1 |
| `kinocut-receipt.json` | Unmodified Kinocut cutfile receipt with each trim and the merge and their input/output hashes |
| `record.json` | Original plan object and file hash; resolved source paths, hashes, full frame counts, sizes, rates, duration, tags and assumptions; ordered direct subprocess arguments, working directories, exit statuses and hashes of their input/output data files; cutfile contents and hash; encode counts and Python, Kinocut, OpenTimelineIO and FFmpeg versions; checked output metadata and hashes |

Each segment gets two encode passes and zero lossy generations, using CRF 0, medium preset, one thread, yuv420p and the same colour settings. Kinocut 1.16.1 exposes no trim-quality parameter. A child adapter uses the arguments in `scripts/encoding.py` without editing the package. Timeline cuts by frame number to one MP4 per segment. One cutfile trims those generated MP4s from zero for their full lengths and merges them. Kinocut reads only these generated MP4s, never a caller recording. Final tagging remuxes without re-encoding. Lossless files can be large.

**Scratch and isolation.** All flags, plan fields, source paths and preflight media constraints are validated before install or work-directory creation. Preflight sorts video packet timestamps into presentation order to check constant rate and count frames. It reads dimensions from the stream without decoding. Timeline creates a hidden `.timeline-work-<random>` sibling of the requested output for hard-linked sources (copies if linking fails), intermediate clips, cutfile and isolated home, cache and temporary files. Record which staging method was used. Every child, including probes, uses the allow-listed environment in `scripts/processes.py`. Paid vision credentials stay out and an empty `MCP_VIDEO_HYPERFRAMES_COMMAND` blocks local HyperFrames execution.

**Verification.** Require a completed Kinocut receipt. Decode the candidate and each source once to frame MD5s, without automatic scaling. Check frame byte sizes for mid-stream dimension changes, compare each output frame to its planned source, and read back frame count, rate, codec, pixel format and colour tags. A mismatch withholds output; the first unequal frame names segment, zero-based output frame and source frame. `frame_comparison` records `frames_compared` and `all_equal`. Repeats on the same stack decode identically.

**Publication.** Complete and verify all four files before creating the destination. Never replace an existing output. `record.json` hashes the other three files; stdout includes its own hash too. The receipt covers Kinocut's internal steps. The record covers direct processes, including any install, and their declared data-file reads and writes. It does not trace runtime library or operating-system file accesses. Paths inside scratch are relative to it, `output/<name>` and `tool/<relative path>` identify final and tool files, and other paths stay absolute and readable after cleanup. Scratch is removed on success and failure, so intermediate hashes describe temporary files. After a forced kill, remove only this run's identified abandoned directory.

## Troubleshooting

| Refusal message | Cause and action |
|---|---|
| `missing command`, `unknown command [name]`, `unknown argument [name]`, `repeated flag [name]`, `missing value for [name]`, `missing flag [name]` | Use help for the closed command and flag set. Pass each required flag once. |
| `render refuses Python [version]; requires Python 3.11 to 3.13 only` | Use a checked 3.11–3.13 interpreter with compatible pinned wheels. |
| `[path] must be a nonempty path without control characters`, `[path] must be absolute` | Use absolute plan and output paths. Only source paths may be plan-relative. |
| `path cannot be resolved`, `path cannot be screened` | Repair permissions or the symlink loop. |
| `[path] names the connector key`, `[path] is in the credential directory`, `[path] identifies a file in the credential directory`, `[path] cannot screen the credential directory` | Choose a path outside credential storage, including hard-link aliases. Repair access if screening failed. |
| `[path] names private configuration or memory` | Choose ordinary work files outside private configuration and memory. |
| `[path] resolves inside the tool`, `[path] already exists`, `[path] parent is absent`, `[path] is not a readable file` | Use a readable source and a fresh destination outside the tool with an existing parent. |
| `plan is not readable JSON`, `duplicate key [name]` | Repair the plan JSON, giving each key once. |
| `[level] must be an object`, `unknown key [level.name]`, `missing field [level.name]` | Supply exactly the documented objects and keys. |
| `[field] must be an integer >= [n]`, `sources must be a nonempty list`, `segments must be a nonempty list`, `source.path must be a nonempty path` | Supply the plan's stated types and bounds. Integers exclude booleans. |
| `[id] must use lowercase letters, digits and hyphens`, `duplicate id [name]`, `segment.source is unknown` | Use unique lowercase ASCII ids and declared sources. |
| `segment [id] is empty or reversed`, `segment [id] length is not divisible by speed`, `segment [id] is outside its source` | Correct start, exclusive end or whole-number speed. |
| `plan has more than 63 segments` | Use at most 63 segments to leave the 64th workflow step for merge. |
| `segment [id] has more output frames than the at most 18000` | Split the segment to stay within Kinocut's 600-second trim limit. |
| `render refuses a [machine] Python on macOS` | Use arm64 Python 3.11–3.13. The pinned OTIO has no wheel for Intel or Rosetta. |
| `source [id] pixel format [format] is not yuv420p`, `source [id] color_range pc is full range`, `source [id] has a rotation, flip or unreadable display matrix` | Supply unrotated, unflipped TV-range yuv420p so stored frame samples survive. |
| `source [id] has an audio stream` | Supply a silent recording. |
| `source [id] must have one video stream`, `source [id] has unreadable frame metadata` | Supply one readable constant-rate video stream. |
| `source [id] rate differs from fps or is variable`, `source [id] is variable frame rate` | Supply constant-rate media at the plan rate. |
| `sources have different frame sizes`, `source [id] frame size changes`, `source [id] size must be positive and even for yuv420p` | Use fixed, positive, even dimensions, identical across recordings. |
| `source [id] [colour tag] is not BT.709` | Supply BT.709 or untagged media. Relabeling another colour space would misrepresent it. |
| `missing ffmpeg`, `missing ffprobe`, `ffmpeg has no libx264 encoder` | Repair the named system dependency in [setup](SETUP.md). |
| `requirements must be exact pins`, `requirements contain a duplicate pin` | Restore the exact pin manifest. |
| `packages missing` | Show the install report and follow the consent procedure under Configuration. |
| `wheel install failed at [cache]` | Check venv, wheel compatibility and permissions. Ask before removing that interpreter's incomplete cache and retry only with consent. |
| `process could not start: [program]`, `process failed: [program] exit [status]`, `ffprobe returned invalid JSON` | Check program availability, readable inputs, permissions and space. |
| `Kinocut [class] code=[code]`, `Kinocut child exit [status]` | Kinocut or its bridge failed. Output is withheld. Check the cutfile, inputs and pinned environment. |
| `frame mismatch at segment [id], output frame [j], source frame [n]`, `frame size changes in [file]`, `frame decode failed for [file]`, `unreadable frame hashes` | Output is withheld. Check fixed frame sizes, planned frame selection and decoder. |
| `Kinocut receipt is not completed` | Output is withheld. Check the cutfile and pinned environment. |
| `output frame count differs from plan`, `output BT.709 tags are missing`, `output codec is not H.264 yuv420p` | Output is withheld. Check FFmpeg, libx264 and the pinned environment. |
| `processing failed or was interrupted` | Check inputs, interpreter cache, permissions and space. Retry at a fresh output. |

For an incomplete install, restore the tool through the helper.

## Success

Check prints one read-only survey and writes no consent marker. Render validates the whole plan before installing or writing work files.

Read back the four files in the new directory. The video must match every planned source frame at the plan rate with BT.709 TV-range tags. Check the OTIO source references, ranges and speeds, completed receipt, record and all four reported hashes.
