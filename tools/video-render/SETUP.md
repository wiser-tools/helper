# Video-render setup

Run checks in the helper’s video-render directory. System programs are shared by the machine. Packages belong to one tool copy. Get the person’s approval before installing anything or changing system programs because those changes affect their machine. For the helper itself see `helper/RUNNING.md`.

## Check the machine

```sh
node --version
ffmpeg -version
ffprobe -version
node scripts/video-render.js check
```

Use Node 22 or later. FFmpeg and ffprobe should exit 0. The JSON survey checks the installed HyperFrames version and trial-launches its pinned Chrome. It fetches nothing and removes the temporary browser profile. Read `ready` and its parts. For a missing system program, use its current documentation and leave the person only the step their access requires.

## Authorize the pinned runtime

When setup is needed, present the install report’s opening question verbatim. It gives the footprint before a decision. HyperFrames 0.8.134 and its dependencies come from the npm registry into this tool’s `node_modules/` using the committed lockfile. The package manager also writes its configured cache and logs. HyperFrames’ installer obtains its pinned Chrome for Testing headless shell 152.0.7977.30 from Google into `~/.cache/hyperframes/chrome/`. Measured on macOS ARM64 on 2026-10-25, the packages occupied 137646080 bytes and Chrome 202039296 bytes on disk.

On a yes, `--install` on the same command authorizes setup and completes the original work. The report explains that this consent also covers later Wiser downloads, including updates. `WISER_ALLOW_INSTALL=1` conveys approval for unattended work commands. Plain `check` surveys even with existing consent. `check --install` permits installation before the survey. The helper records consent as described in `helper/RUNNING.md`. Installation is the only step needing outside downloads.

A failed package install names its cause. Remove only the failed tool-local `node_modules/` tree before retrying so a partial install cannot mask the result. A browser already present that fails its trial launch needs the reported remediation. A fresh download is justified only by a missing browser.

## Verify a first render

```bash
node scripts/video-render.js render --project /path/to/work/scene --output /path/to/work/scene.mp4 \
  --width 1920 --height 1080 --fps 30 --duration 4
```

Use [the project specification](TOOL.md#the-project) and a new output outside it. Success returns the MP4’s SHA-256, frame count and passed checks.
