# Timeline setup

Use Wiser's local helper for the render. System programs are needed once per machine, and the pinned packages once per interpreter in this copy of Timeline. Run the checks from the tool's directory.

## 1. Interpreter and system programs

```bash
python3 -c 'import sys; print(sys.version.split()[0]); sys.exit(not (3, 11) <= sys.version_info[:2] <= (3, 13))'
python3 -m venv --help
python3 scripts/timeline.py help
python3 scripts/timeline.py check
```

Through Wiser's local helper every command needs Python 3.11–3.13, which the helper finds on PATH. Run directly, help and check work with Python 3.9+. Render requires Python 3.11–3.13 with venv and compatible binary wheels. If the default interpreter fails the version check, repeat it with a supported interpreter. Use the same interpreter for check and render. Render on macOS requires arm64. See [Dependencies](TOOL.md#dependencies) for the wheel platforms, FFmpeg/libx264 and ffprobe checks.

Read the survey's fields. It exits 0 even for missing requirements and never installs or writes consent. If a system check fails, consult that dependency's current documentation and do what the app can do locally. Obtain the person's approval before machine-level changes and leave them only steps the app cannot perform. Timeline installs no system programs.

## 2. Packages

If render reports `packages missing`, show the person its full report. It lists 35 pinned wheels, about 95 MB from `pypi.org` and `files.pythonhosted.org`, into this tool's `.venv/python<major>.<minor>/`. With their consent, repeat the same render with `--install` to install and finish the cut. `WISER_ALLOW_INSTALL=1` authorizes unattended installation. A matching record in the helper's install consent (`helper/RUNNING.md`) also authorizes it. The record is written when an authorized install starts and is valid for this helper copy's realpath. Help and check refuse install flags.

Use every exact pin in [requirements.txt](requirements.txt), including `kinocut==1.16.1` and `OpenTimelineIO==0.18.1`. Binary wheels only. Refuse an unavailable compatible wheel and never substitute another version. Each interpreter uses its own environment. Nothing compiles or installs into machine Python, and pip caching is disabled by flags and child environment. [NOTICE.md](NOTICE.md) records inspected metadata.

If installation fails, check venv, wheel support and permissions. Ask before removing the named incomplete interpreter cache, then retry the authorized render. Preserve other interpreter environments.

## 3. Verify

From this tool's directory, run `python3 -B -m unittest discover -s test` with the chosen interpreter. Leave `WISER_TEST_SCRATCH` unset to generate test media with FFmpeg in OS temporary directories. The tests remove the media afterward. No media ships. Tests that need unavailable pins skip visibly. Skips cannot establish render readiness.

To verify a render, use a silent constant-rate recording and a new output directory. Inspect the reported frame count, duration, all four colour tags, assumptions and file hashes. Read `cut.otio` with OpenTimelineIO and check the [output contract](TOOL.md#output). For `packages missing`, follow the consent decision in step 2. For `wheel install failed`, follow its incomplete-cache repair and binary-wheel rule. For a path, media, plan or readback refusal, use [Troubleshooting](TOOL.md#troubleshooting).
