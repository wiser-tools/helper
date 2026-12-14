# Screen Capture setup

Use the [Quick Start](TOOL.md#quick-start) host decision before desktop work. System programs are needed once per Mac. Python packages belong to this helper's copy of the tool. Run the checks through Wiser's local helper from the tool directory. For the helper itself, see `helper/RUNNING.md`.

## 1. Interpreter and system programs

```bash
python3 -c 'import sys; print(sys.version.split()[0]); sys.exit(sys.version_info < (3, 9))'
python3 -m venv --help
python3 scripts/capture.py help
python3 scripts/capture.py check
```

Require Python 3.9+ (first check exits 0), venv usage and compatible wheels. Measured interpreters are 3.9.6, 3.11.15 and 3.14.7. Use one interpreter consistently. The `.venv` check looks only in that interpreter’s site-packages. `check` surveys the interpreter, package pins, programs and both permissions without installing, capturing, driving an app or requesting permission. Help and check work before package installation. Read each package's `installed`, each program boolean and each permission's `granted`. The survey exits 0 even with missing requirements.

Use the [system checks](TOOL.md#dependencies) for FFmpeg, ffprobe, Tesseract and macOS screencapture. The tool installs none of these system programs, including Python. Tesseract checks stills too. FFmpeg decodes recordings, and ffprobe reads back encoded colour tags. Video redaction refuses before package install unless `ffmpeg -hide_banner -encoders` lists `libx264`. For a missing program, use its current documentation, do what the host can do, and hand the person only the smallest step the host cannot do. Get their approval before changing the machine. Use the program’s own install walkthrough.

## 2. Packages

The first command needing missing packages reports the pins, source, size (about 100 MB) and destination (this tool's `.venv/`). Packages come from PyPI (`pypi.org` and `files.pythonhosted.org`). Without install consent it stops. Say the opening question verbatim. Use its technical details to act on the answer or if asked. A yes authorizes `--install` on the same command, or `WISER_ALLOW_INSTALL=1` unattended. The authorized run finishes the original work. Help and check reject the flag. Size accepts it because it reads the window back.

An explicit yes saves the helper's person-scoped `.wiser-consent` under `~/Library/Application Support/wiser/` and a matching-realpath marker at the helper root when available. A trusted person marker covers later tools and copies. If the person marker cannot be written (for example, its directory is linked, has the wrong owner or permits group/other writes), the run reports why on stderr. Consent then covers only this copy if its marker was saved, otherwise this run alone.

PyObjC core, Cocoa, Quartz, CoreML and Vision are pinned at 11.1, Pillow at 11.3.0, NumPy at 2.0.2 for Python below 3.11 and 2.3.5 from 3.11 onward. `NOTICE.md` records all three measured resolutions. Get their approval before changing the machine. Install walkthroughs belong in the program’s own documentation. The system Python receives no packages. Removing the environment means downloading again.

For a failed wheel install or unusable interpreter, remove the named incomplete `.venv`. Check `python3 -m venv --help`, pinned wheel support and directory permissions. Retry with install consent.

## 3. macOS permissions

Screen Recording and Accessibility belong to the launching app. Do not grant them to the app being captured. Screen Recording permits window inventory and capture. Pointer and key actions need both permissions. Sizing needs both before changing the window because it reads the window back. System Events may also need Automation for sizing. File-only redact and verify need neither screen permission.

`check` always returns `launching_app` (possibly `unknown`). It skips inner interpreter/helper app bundles in a framework unless it finds no outer launching app. For each missing grant it returns `granted:false`, the launching `app` (or `unknown` if unidentified) and its `pane`. The **person** grants that launcher the missing permission in System Settings → Privacy & Security → Screen Recording or Accessibility. Recheck from the same host using the Quick Start decision. If inventory succeeded but sizing or activation failed with the same app name, apply the [app-name decision](TOOL.md#inputs) before retrying or changing permissions.

## 4. Verify

Run the [success checks](TOOL.md#success). Even with missing requirements `check` exits 0. Read each program boolean, package `installed` and permission `granted`. Redact a synthetic PNG with supplied terms, then verify the written output with the same terms. Expect a new PNG, separate reports and zero matches from both engines. Check a synthetic recording too when video is needed. Use the readable positive control to confirm that verification can fail.

Test live desktop capture only when authorized, on the intended window in the person's prepared state. On every redaction, pass the person’s declared email addresses, names and short name parts as [Inputs](TOOL.md#inputs) requires. Keep raw artifacts private and apply the [visual and colour checks](TOOL.md#redaction-and-its-limits) before sharing. Missing permissions are the person’s step. The setup check never grants them.

## Troubleshooting

For `python3: command not found`, confirm Python is installed and on PATH using the system checks above. For a permission refusal, apply the host decision first, then have the person grant the launching app the named permission. For a sizing failure, apply the app-name decision if inventory succeeded with that name and check Automation for the launcher. For a specific error, load [Troubleshooting](commands.md#troubleshooting).
