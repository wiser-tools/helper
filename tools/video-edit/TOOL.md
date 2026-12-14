---
name: video-edit
description: Edits existing video with FFmpeg, including audio-correlated silent conform, exact decoded frame evidence, timed silent video composition, full-frame transparent composition, trim, resize, speed, text, audio removal, concatenation, sampled frames, GIF, narration mux, loudness and the final joined encode
version: 0.5.0
runs: local
asks:
  - trim the first five seconds off this recording
  - join these clips into one video
  - mute the original audio on this clip
  - add my recorded narration to the silent footage
  - turn this short video into a GIF
  - resize this video for a vertical frame
  - pull still frames from the interview footage
---

# video-edit

Video-edit runs only through Wiser’s local helper because FFmpeg reads and writes the person’s recordings on their machine. It produces edited video, a GIF, stills or a verified evidence bundle. Without the helper, name the blocked command and what it would have made, explain that it needs the helper (`helper/RUNNING.md`), and continue independent work. Produce no substitute file or receipt.

Use it on existing footage. The caller chooses cuts, policies, evidence ordinals, word associations, temporal neighborhoods and inset placement. Production studio uses this editor too, so it stays in core. For generated footage use `illustrator/media-generator`. Transcription, standalone audio edits, mixing music under narration and still-image editing are separate work.

## Quick start

Run these from the helper’s video-edit directory.

```bash
node scripts/edit.js help
```

Help prints usage before checking FFmpeg.

```bash
node scripts/edit.js edit \
  --input /path/to/a/work/directory/raw.mp4 \
  --output /path/to/a/work/directory/cut.mp4 \
  --trim-start 5 --trim-end 15 --width 1280 --height 720
```

```
{"output":"/path/to/a/work/directory/cut.mp4","operations":["trim","resize"],"audio":"kept","bytes":184320}
```

## Dependencies

The helper runs Node 18+ and system FFmpeg, with no npm dependencies or configuration. Help runs before dependency probes. Each media command checks what it needs before processing. Show the person the missing dependency and its check. Install only on their yes and obtain approval for machine-level changes, because they affect other work on the machine. Use the program’s current setup guidance and leave the person only the step requiring their access. See [setup checks](SETUP.md).

| Command | Additional requirement |
|---|---|
| All media commands | `ffmpeg -version` must succeed |
| `edit --text` | Working drawtext filter and a resolvable font |
| `mux`, `loudness`, `finish` and all four bundle commands | `ffprobe -version` must succeed |
| `finish` | libx264 and libopus encoders |
| `conform` | libx264 encoder and scale, format, setsar, setparams, aresample, asetpts filters |
| `exact-frames` | png encoder and scale, format, select, crop filters |
| `composite` | libx264 encoder and scale, setsar, setparams filters |
| `composite-alpha` only | libx264 encoder, png decoder, setsar and setparams filters and working POSIX `mkfifo`. Supported on macOS and Linux, refuses on Windows, run on macOS. Its preflight creates a temporary pipe and removes it before staging. |

## Commands

Run `node scripts/edit.js <command>`. `help`, no arguments, `--help` or `-h` prints usage without processing media. Use each value flag once, apart from repeated `--input` for joins. The four bundle commands reject any duplicate flag. Unknown, missing, repeated value flags, stray tokens and options belonging to another command are refused. No command takes `--env` or `--confirm`. Every processing command requires an explicit absolute `--output`.

**edit** — `edit --input <video> --output <new.mp4>` takes at least one operation. In one FFmpeg pass it trims, resizes, changes speed, draws text, then drops audio, in that order. It encodes H.264 yuv420p and AAC when keeping audio.

| Operation | Arguments and effect |
|---|---|
| Trim | `--trim-start S --trim-end E` accepts decimal seconds ≥0, E>S. This selects the input window. A 0–10 s trim at 2× yields about 5 s, subject to frame rounding and encoder padding. |
| Resize | `--width W --height H` takes two positive integer pixel dimensions and scales exactly to them, including a change of aspect ratio. |
| Speed | `--speed F` takes a positive decimal. Omit it if no change is requested. Ask for a missing factor. Audio follows 0.5–2.0 inclusive. Outside that range it drops to avoid drift. If audio must survive, ask for an in-range factor or agreement to drop it. Otherwise proceed and report `audio: removed`. |
| Text | `--text <line> [--text-position top\|center\|bottom]`. Use nonempty text without controls. The overlay is centered horizontally, white at 50 px with a black outline. Top starts 50 px down, bottom starts 100 px above the bottom, center is the default. The tool escapes text for both FFmpeg parsers so punctuation such as colon, apostrophe, comma, percent and brackets is drawn literally. Place a second line in a separate edit. |
| Remove audio | `--remove-audio` drops the track, off by default. |

**concat** — `concat --input <first> --input <second> [--input <more> …] --output <new.mp4>` joins whole clips in order and re-encodes H.264 yuv420p/AAC. Every input needs video and audio and the same frame size. Trim and resize are separate edits.

**frames** — `frames --input <video> --output <dir> [--fps N]` samples PNGs at a positive whole-number rate (default 10), named `frame_0001.png` onward. Use an extensionless empty directory or a fresh one if its contents cannot be checked. The returned count includes every matching file already there. For a specific displayed picture use exact-frames.

**gif** — `gif --input <video> --output <new.gif> [--fps N]` creates a looping GIF, Lanczos-scaled to 480 px wide with proportional height. FPS is a positive integer, default 10. If another width was requested, ask whether 480 is acceptable and wait for a yes before making it.

**mux** — `mux --input <silent-video> --audio <audio-only-file> [--audio-start S] --output <new.mp4>` copies the picture packets and timestamps, lays mono/stereo narration at an exact decimal offset ≥0 (default 0) from the first shown frame and pads the track to the end. Refuses narration that starts at/past or runs past the end. Writes 48 kHz 24-bit PCM. Read the sample placement and verification rules in `illustrator/references/video-edit-audio.md`.

**loudness** — `loudness --input <video> --output <new.mp4> --target LUFS --true-peak dBTP` copies the picture and adjusts one audible track, preserving timing and channels. The output is 48 kHz 24-bit PCM, within 0.5 LU of target and at or below the peak limit. For scene matching, use the same target on each. Read the measurements and limiter rules in `illustrator/references/video-edit-audio.md`.

**finish** — `finish --input <first> [--input <more> …] --output <new.mp4> --target LUFS --true-peak dBTP` encodes the ordered join once, to H.264 publish settings and 48 kHz stereo Opus at 384 kbps. Inputs share BT.709 TV yuv420p colour, frame size and constant rate. Silent scenes contribute silence. The joined program must have measurable sound. Verify loudness within 1 LU and peak on the encoded file. See `illustrator/references/video-edit-audio.md` for the join, read-back checks and limits. Both level commands require the caller’s target (−40 to −5 LUFS) and true peak (−9 to 0 dBTP), as decimals inclusive. Ask for missing levels. A platform name supplies neither.

**conform** — Create a checked silent segment by aligning the video’s own audio with the identified padded upload reference and selecting exact source pictures on the requested grid. Required once each: `--input`, `--sha256`, `--reference`, `--reference-sha256`, `--upload-receipt`, `--upload-receipt-sha256`, `--output`, `--frames`, `--rate`, `--width`, `--height`, `--origin`, `--correlation-floor`, `--max-offset`, `--drift-tolerance`, `--window`, `--max-hold-start`, `--max-hold-end`, `--source-colour bt709-tv`. Get missing policy from the caller. Read `illustrator/references/video-edit-conform.md` for bounds, lag sign, hold budgets, independent pixel checks and the receipt.

**exact-frames** — `exact-frames --input <video.mp4> --sha256 <hex> --requests '<JSON array>' --output <new-dir>` extracts and independently verifies specific zero-based displayed pictures and optional stored-pixel crops. The manifest preserves request order even when rows share a PNG. Read `illustrator/references/video-edit-exact-frames.md` for accepted media, request shape, conversion, manifest and completion checks.

**composite** — `composite --base <mp4> --base-sha256 <hex> --inset <mp4> --inset-sha256 <hex> --start S --end E --inset-start N --rect L,T,R,B --fit contain --border-colour Y,U,V [--border-width W] --output <new-dir>` lays one silent inset over a silent base for ordinals [S,E). Border defaults to zero. Base samples outside the interval or rectangle must survive exactly. Read `illustrator/references/video-edit-composite.md` for grid, geometry, planar verification and receipt.

## Full-frame alpha composition

`composite-alpha --base <mp4> --base-sha256 <hex> --layer <dir> --layer-manifest-sha256 <hex> --layer-first-index N --layer-alpha straight --layer-colour bt709 --output <new-dir>` applies a full-frame straight RGBA PNG sequence over a silent base. All eight flags are required once. It needs POSIX `mkfifo` on macOS and Linux, refuses on Windows, and has been run on macOS. Use first index 1 with the renderer’s sequence. Read `illustrator/references/video-edit-composite-alpha.md` for the exact blend/support, verification, receipt, operating bounds and refusal messages.

A kill can leave the staging sibling, which is never the bundle, even when it holds a completion marker that matches its files; only `--output` after the success JSON is the bundle.

## Publication and recovery

- Work offline. Pass absolute local files that already exist, never network addresses or media that load remote assets. There is no authentication, stdin or network step. FFmpeg runs with stdin closed. Raw decoder diagnostics are withheld because paths and container metadata can expose private material.
- Resolve a work destination in the owning root using its folder rules. The tool never chooses a fallback location. Keep media inputs and outputs outside protected `memory` directories and away from `.env`, `.env.*`, `*.env` and `credentials.json`, including resolved aliases. Every media command refuses an output inside the tool to protect its installed files. The four bundle commands also screen protected names and resolved inputs and require regular single-link source files. Older commands have fewer path checks. The editor accepts individual inputs and has no project-directory option.
- Use a fresh file name to preserve earlier work. If the person explicitly wants a replacement, retain the earlier version and confirm before writing. Older commands can create missing parents and overwrite an existing file. `edit`, `concat` and `gif` write directly and remove partial/empty output after FFmpeg failure. Sampled `frames` leaves the directory on failure and can replace matching PNGs. `mux`, `loudness` and `finish` use temporary audio/media scratch and a hidden sibling `.wiser-video-edit-<random>.mp4`. Only after read-back do they rename it to the requested output. A successful FFmpeg exit alone does not prove it wrote a file.
- Bundle commands require a fresh destination under an existing parent. An existing destination (even incomplete) or input alias refuses. Stage in a unique sibling, use forced local demuxers and file/pipe protocols, and never follow a path supplied by a receipt. Verify unchanged inputs, all outputs and staged records before publishing. No record contains its own hash. `complete.json` has `schema` (`video-conform-complete`, `video-exact-frames-complete`, `video-composite-complete` or `video-composite-alpha-complete`), `version: 1`, `complete: true`, and `files` mapping each PNG/segment and its manifest/receipt to `bytes` and `sha256`.
- Conform removes scratch, checks the marker and rechecks the destination immediately before rename. The other three bundles remove scratch, validate record/artifact/marker, reserve the destination with exclusive directory creation, then rename over their own empty reservation. These three refuse a late collision. Ordinary failures clean this run’s staging and any still-empty reservation. A kill can leave staging or an empty reserved name. Never deliver staging, resume into a partial directory, or remove someone else’s work.
- To reuse a completed final directory, verify every marker size/hash and compare receipt or manifest inputs and settings with the request. Existence alone proves nothing. Correct a refused input or check and choose a fresh destination for a new run. See [What it writes](#what-it-writes) for working files and outputs.

Where it is installed is listed in `helper/TOOLS.md`.

## What it writes

| What | Where |
|---|---|
| Dependencies | Node built-ins cover the editor. [Dependencies](#dependencies) lists FFmpeg and the other system programs each media command checks. The bundle commands install nothing. |
| `mux`, `loudness`, `finish` — decoded and prepared audio, joined picture, Opus probe and pending MP4 | `wiser-video-edit-<random>` in system temporary storage holds the working files and is removed on success or failure. [Publication and recovery](#publication-and-recovery) names the pending MP4 beside `--output` and its checked rename. Ordinary failure removes the pending MP4. A kill can leave either the temporary directory or the sibling. |
| `conform` — silent segment, receipt, completion marker and analysis scratch | A unique `.wiser-video-conform-<random>` sibling beside `--output` holds `segment.mp4`, `receipt.json`, `complete.json`, and analysis-only `reference.f64le`, `vendor.f64le`, `source.yuv`, `selected.yuv`. The identity, clock, pixel and completion checks precede the rename. A kill may leave incomplete staging. |
| `exact-frames` — decoded PNG evidence, manifest, completion marker and independent RGB scratch | A unique `.wiser-video-exact-<random>` sibling beside `--output` holds `image_<unique-index>_frame_<ordinal>.png`, `manifest.json`, `complete.json` and analysis-only `reference.rgb`. |
| `composite` — silent composite bundle and planar scratch for construction and independent read-back | A unique `.wiser-video-composite-<random>` sibling beside `--output` holds `segment.mp4`, `receipt.json`, `complete.json` and analysis-only `base.yuv`, `inset.yuv`, `composite.yuv`, `verify-base.yuv`, `verify-inset.yuv`, `verify-output.yuv`. |
| `composite-alpha` — silent full-frame alpha composite bundle and streaming FIFO | The temporary pipe probe in [Dependencies](#dependencies) uses a fresh `.wiser-video-alpha-mkfifo-<random>` directory in system temporary storage. A unique `.wiser-video-composite-alpha-<random>` sibling beside `--output` holds `composite.fifo`, `segment.mp4`, `receipt.json` and `complete.json`. No decoded samples are stored on disk. Encoding removes the FIFO before checked publication. A kill can leave the staging sibling, which is never the bundle, even when it holds a completion marker that matches its files; only `--output` after the success JSON is the bundle. A kill may also leave an incomplete empty destination. |
| `npm test` — offline synthetic conform fixtures, stand-in executables, private mutants and outputs | `wiser-conform-test-<random>` in system temporary storage. Other video-edit suites keep their own temporary directories. |
| `npm test` — offline numbered and colour-patterned evidence and compositor fixtures, private mutants, stand-in executables and outputs | `wiser-video-evidence-test-<random>` in system temporary storage, including conform, composite, exact-frames and the existing mux, loudness and finish integration artifacts. |
| `npm test` — offline full-frame alpha fixtures, independent arithmetic oracle, private mutants, stand-in executables and outputs | `wiser-video-alpha-test-<random>` in system temporary storage. |

For all four bundles, [Publication and recovery](#publication-and-recovery) describes the fresh destination and existing parent, scratch removal, verification, exclusive reservations for exact-frames and both composites, and what a kill can leave. Ordinary failure cleans only this run’s staging and any empty reservation it owns. Earlier destinations and abandoned staging are never reused, overwritten or removed. All three test directories are removed after ordinary success or failure. A kill can leave one.

## Output

Each successful media command prints one JSON object after publication and exits 0. Failures exit 1, write the cause to stderr and leave stdout empty. In a bundle, `tool_version` identifies the executable (0.4.0). The four bundle references above give their success fields and complete on-disk records. Other commands return:

| Field | Carries | Commands |
|-------|---------|----------|
| `output` | The absolute path written, or the directory filled | All |
| `operations` | What was applied, in the order it ran | All |
| `audio` | `kept` or `removed` | `edit`, `concat` |
| `bytes` | Size of the file written | All but `frames` |
| `sha256` | The written file's SHA-256 | `mux`, `loudness`, `finish` |
| `inputs` | How many videos were joined | `concat`, `finish` |
| `fps` | The sample rate used; for `mux` and `finish`, the video's frame rate as a fraction such as `30000/1001` | `frames`, `gif`, `mux`, `finish` |
| `frames` | For `frames`, how many `frame_NNNN.png` files sit in the output directory; for `mux` and `finish`, the video's frame count | `frames`, `mux`, `finish` |
| `width` | The GIF's width in pixels, or the finished video's | `gif`, `finish` |
| `height` | The finished video's height in pixels | `finish` |
| `firstFrameSample`, `audioStartSample`, `narrationSamples`, `samples` | The first shown frame's sample, the narration's first sample, the narration's length, and the track's length, each counted at 48 kHz | `mux` |
| `resampled`, `channels` | Whether the audio file was resampled to 48 kHz, and its channel count | `mux` |
| `offsets` | One entry per input: its `firstFrame`, `firstSample`, `frames` and `samples` in the join | `finish` |
| `audioDelaySeconds` | The first shown frame's time, where the program's audio begins | `finish` |
| `checks` | The read-back checks the file passed | `finish` |
| `before`, `after` | The audio's `integrated` loudness, `truePeak` and `loudnessRange`, before the change and as written | `loudness`, `finish` |
| `gainDB`, `limiterEngaged`, `maximumGainReductionDB` | The gain applied, whether the limiter ran, and its largest reduction | `loudness`, `finish` |
| `passes`, `maxPasses`, `target`, `truePeakLimit`, `ceilingDBTP` | The correction passes used and allowed, the level asked for, and the limiter's last ceiling, or `null` when it did not run | `loudness`, `finish` |

## Troubleshooting

Match stderr to the command. The full message lookup is `illustrator/references/video-edit-refusals.md`. Alpha’s message-by-message remedies are in `illustrator/references/video-edit-composite-alpha.md#refusals`.

| Symptom | Cause | Action |
|---|---|---|
| Missing FFmpeg, ffprobe, drawtext/font, encoder, decoder or filter | The requested operation lacks a dependency | Run its [setup check](SETUP.md). Only affected operations need fixing. |
| `missing mkfifo; composite-alpha needs a POSIX named pipe` | Windows, unavailable mkfifo or pipe creation failed | Use macOS or Linux with working mkfifo and writable temporary storage. |
| Path, extension, option or range refused | An input is missing, relative, unreadable or the wrong type, or an argument belongs to another command | Check the command’s usage. Supply local files, a writable destination of the right type, and both ends of a trim or dimensions of a resize. |
| FFmpeg cannot apply an edit or join N videos | Unreadable media, incompatible clips or unwritable output | Open the input in a player and check the parent. Concat needs picture and audio in each input at one size. |
| `audio` is removed after speed change, text is too small, or GIF width is unexpected | Speed, fixed 50 px text and 480 px GIF limits apply | Read the speed and GIF decisions above. Resize to delivery size before placing text. |
| Too many sampled frames | The count includes old matching PNGs | Use an empty or fresh directory. For a specific picture use exact-frames. |
| Mux runs past the end, or the wrong input carries picture/audio | Narration cannot fit or inputs were swapped | Supply silent picture and audio-only narration. Use an earlier start or a longer picture. Narration is never shortened automatically. |
| `Audio has no gated block`, `Loudness did not converge in 12 passes` or written loudness misses tolerance | No audible material above the −70 LUFS gate, or target and peak cannot both be met | Supply audible audio. Ask for a lower target or, for convergence, a higher true-peak allowance. |
| Finish refuses colour, geometry or timing | Untagged or mismatched inputs, a display matrix, excess audio or insufficient frame delay | Prepare upright pictures at one size/rate, yuv420p tagged BT.709 TV. Edit and concat do not write those tags. Shorten excess audio explicitly or extend the picture. If first-frame delay is smaller than Opus pre-skip, use a rate below 307 fps. |
| Bundle, decoded-sample or MP4 read-back fails | Input identity, evidence, storage or encoded output failed the named check | Keep the sources, inspect the named failure and any incomplete destination, correct the cause and retry to a fresh path. Report a repeated read-back failure. |

The offline `npm test` suites cover basic edits, audio read-back, synthetic conform and extraction, timed inset, alpha arithmetic, planted faults, refusal bounds and interruption/cleanup in temporary storage.
