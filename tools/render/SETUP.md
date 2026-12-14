# render Setup

Once per machine. Skip it if packages are installed and the Chromium check named in TOOL.md Dependencies already passes.

System dependencies are once per machine, shared browser packages once per person (`helper/RUNNING.md`).

Run every command from this tool's directory.

## 1. Node

```bash
node --version
```

18 or newer.

## 2. Packages

Nothing to run by hand. Consent is once per person (`helper/RUNNING.md`). Mermaid's browser file is carried with this tool; no command installs it. Every subcommand that launches a browser uses the active browser runtime, installed once per person where none is installed yet. This tool holds no credentials.

## 3. Chromium

```bash
node scripts/render.js check
```

Expect `"chromiumLaunch":true`. Presence is a trial launch through the shared runtime. On failure, follow the `remediation` line, never a hard-coded install recipe here.

The Chromium build installs under the same consent. Where it goes is in `documentor/deck-export#what-it-writes`, since the two tools share the runtime.

## 4. Verify

```bash
node scripts/render.js help
```

Usage text, then a short successful command from TOOL.md Success when you want a full proof.
