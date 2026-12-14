# Video-edit setup

Run checks in the helper’s video-edit directory. On Windows use Git Bash for shell checks. Node and FFmpeg are system programs. The editor uses only Node built-ins and fetches no packages. If a program is missing, explain which operation is blocked, consult its current documentation and get the person’s yes before installation or other machine-level changes. These changes affect their other work. If the helper itself is missing, see `helper/RUNNING.md`.

## Check the machine

```sh
node --version
ffmpeg -version
node scripts/edit.js help
```

Use Node 18 or later. If an older Node is first on PATH, use a current LTS and check again in a new shell. A successful FFmpeg probe and help output suffice for a basic edit. Help does no media probing. Check only what the requested command needs.

| Command | Check |
|---|---|
| `edit --text` | `ffmpeg -f lavfi -i color=c=black:s=32x32:d=1 -vf drawtext=text=x -frames:v 1 -f null -` must exit 0. Failure means the build lacks drawtext/freetype or a resolvable font. Other operations can proceed. |
| `mux`, `loudness`, `finish`, `conform`, `exact-frames`, `composite`, `composite-alpha` | `ffprobe -version` must exit 0. If missing, check PATH and the FFmpeg build. Sampled frames, ordinary edits, concat and GIF can still run. |
| `finish` | `ffmpeg -hide_banner -encoders` must list both libx264 and libopus. |
| `conform` | Require libx264 in the encoder list and scale, format, setsar, setparams, aresample, asetpts in `ffmpeg -filters`. |
| `composite` | Require libx264 and the scale, setsar, setparams filters. |
| `exact-frames` | Require the png encoder and scale, format, select, crop filters. |

## Check full-frame alpha composition

Only `composite-alpha` needs the libx264 encoder, png decoder, both setsar and setparams filters and a usable POSIX named pipe. It runs on macOS and Linux and refuses on Windows. It has been run on macOS. Before the first alpha composition, confirm the eight required flags and bounds in help, run the ffprobe check above and run:

```bash
ffmpeg -v error -encoders
ffmpeg -v error -decoders
ffmpeg -v error -filters
command -v mkfifo
(
  probe="$(mktemp -d)" || exit 1
  trap 'rm -rf "$probe"' EXIT
  mkfifo "$probe/probe.fifo" && test -p "$probe/probe.fifo"
)
```

The lists must contain the named encoder, decoder and both filters. The last check must create a pipe in writable temporary storage. It removes the temporary directory when done. A failed check blocks alpha composition alone.
