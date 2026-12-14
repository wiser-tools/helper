# Browser Control Setup

Run these commands from the installed tool's directory. On Windows use Git Bash for the quoting shown here. If `node scripts/browser.js session status` already answers after a successful `session start` on this host, or `npm run check:chromium` exits 0, you can skip setup.

## Check Node and Chromium

```bash
node --version
```

Use Node 18 or newer. If it is missing or older, install the current LTS from nodejs.org and open a new shell. For `node: command not found` after installation, check the new shell's PATH.

```bash
npm run check:chromium
```

Exit 0 with `"chromiumLaunch":true` means Chromium launched. On failure, follow the `remediation` field. On macOS, a refusal of automation permission may require allowing the terminal under System Settings, Privacy & Security, Automation.

System dependencies are shared per machine. Browser packages and install consent are shared per person across copies. The runtime can reuse a cached browser build and userspace stub. The Chromium install uses the same consent. See `helper/TOOLS.md` for installed locations and `helper/RUNNING.md` for consent. No manual package command or `--env` is needed.

## Verify the session

```bash
node scripts/browser.js help
```

Help prints usage without configuration. For a first session, create an empty profile directory in the owning project's folder, outside the tool. Use its absolute path. The profile keeps that root's cookies and sign-ins.

```bash
node scripts/browser.js session start --profile [absolute dir]
node scripts/browser.js session status
node scripts/browser.js session stop
```

Status should report the live host you started.
