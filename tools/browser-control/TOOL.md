---
name: browser-control
description: Returns the page state after each action in a persistent Chromium session when a task needs a real browser.
runs: local
local-only: drives a persistent browser on the member's machine, including its saved sign-ins
asks:
  - open the dashboard and show me what loads after sign-in
  - check how this page looks at phone width
  - click the filter and show the updated results
  - fill out this form in the browser
  - take a screenshot after the menu opens
  - read the table that appears after JavaScript runs
---

# Browser Control

Use the person's helper for forms, signed-in workflows, JavaScript-rendered content and layout checks. If the helper is absent, tell the person which browser work could not run. For a static page, fetch it directly. If the question needs no page, answer directly.

Prefer a connector that covers the platform and declares the action. It is faster, survives redesigns and needs no window. A platform's own web route can take precedence only when the calling skill expressly declares it, the person selects it, and the skill defines eligibility, approval, recovery after submission and evidence of the result. A denied action, declined spend or unresolved submission still bars that route. Otherwise use the connector for actions it declares. For an action it lacks, the platform's site is a last resort.

## Quick Start

Find the installed tool and the shell that can reach it in `helper/TOOLS.md`. Help works before installation and without a session.

```bash
node scripts/browser.js help
```

```bash
node scripts/browser.js session start --profile [absolute dir]
node scripts/browser.js navigate --url [address]
node scripts/browser.js snapshot --format interactive
node scripts/browser.js session stop
```

On first use, `session start` describes the install and stops for consent. The person can authorize it with `--install` on that run. Later tools and copies share that person's consent. A successful page command prints one JSON object, for example

```
{"url":"[address]","title":"[page title]"}
```

## Driving a Session

- Check `session status --port [n]` on the port you intend to use. Start your own host there with `session start` on its own unpiped line so its exit code is visible. Pass that `--port` on every command and stop only your own host.
- Read `snapshot --format interactive` before acting and after each action that could change the page. Choose the element by its current index. A redraw can assign the same index to a different element. For `select option`, the snapshot does not supply the selector the command needs.
- After a failure, inspect a fresh snapshot before trying a different route. Stop when it shows no untried route or three routes have failed.
- The person signs in in the visible window. Hand CAPTCHAs, second factors and operating-system dialogs to them there too. The profile retains the sign-in.
- If the owning root has a site playbook, read it before improvising. Report what the page showed, where you found it and what changed. Prove a vendor route in this browser before naming it in a guide. If a bot check blocks it, have the person use their own browser, which may work on the same machine.

## Dependencies

The helper installs `documentor/browser-runtime` as the shared `lib` folder beside this tool, and the host loads its `documentor/browser-runtime/browser-runtime/browser-runtime.js`. Run `npm run check:chromium` for a trial launch. Exit 0 with `"chromiumLaunch":true` means the browser can launch. If Playwright's own build is missing, the runtime tries the newest complete build of the same artifact in its cache before an authorized download. It can shim a missing OS library when a compiler is present. Otherwise follow its `remediation`. The runtime forwards `HTTPS_PROXY` / `HTTP_PROXY` to Chromium. See `helper/TOOLS.md` for install locations and writes.

## Session State

Pass an absolute `--profile [absolute dir]` in the owning project's folder, outside the tool. The profile holds live cookies, storage and sign-ins. Each root needs its own, and there is no fallback that could pool sign-ins across roots. The tool takes no `--env`. Use `cookies set` for page state such as consent or locale. Never inject a sign-in.

Before launch the profile suppresses native prompts such as save-password, autofill, translate and session restore, which page actions cannot dismiss. Use `dialog` for JavaScript dialogs. Attended runs leave site permission defaults in place. `--unattended` denies geolocation, microphone and camera so prompts cannot stall the run.

`session restart` checks the profile before stopping the host. A missing argument, relative path or file leaves the session running. For a different profile, a throwaway headless launch checks that Chromium can open it. For the live profile, the host has to stop first. If the replacement fails, the error includes the last lines of `host-stderr.log` in the profile.

## Usage

| Command | Purpose |
|---------|---------|
| `session start\|stop\|status\|restart` | Manage the browser host; `start` and `restart` need `--profile` |
| `navigate` | Go to `--url`, or `back`, `forward`, `reload`; `--wait` sets what counts as arrived. A URL differing only by `#fragment` jumps within the page without reloading; use `navigate reload` to read a new build |
| `snapshot` | Read the page: `--format accessibility\|text\|html\|interactive` |
| `click` | Click by `--index`, `--selector`, `--text`, or `--coords`; `--button`, `--count`, `--delay`, `--force` |
| `type` | Enter `--text` into a target, or press `--key`. The default replaces the field |
| `wait` | Block on `--selector`, `--text`, `--time`, or `--network` |
| `scroll` | `--to top\|bottom\|[selector]`, `--by [px]`, or `--infinite` |
| `mouse hover\|move\|drag\|wheel` | Pointer actions a click cannot express |
| `select list\|option` | Read or set a dropdown |
| `frame list\|switch\|main\|current` | Move in and out of an iframe |
| `tabs list\|new\|switch\|close` | Manage tabs |
| `dialog accept\|dismiss\|prompt\|off\|status` | Standing answer for JavaScript dialogs |
| `check` | Assert element state; the verdict is `passed` |
| `console start\|stop` | Capture page console output |
| `network start\|stop\|block\|unblock` | Capture requests, or abort ones matching `--pattern` |
| `emulate set\|reset` | Viewport, device viewport, geolocation, or reduced motion |
| `execute` | Evaluate one `--code` expression in the page; a returned Promise is awaited to its result |
| `screenshot` | Write a PNG to `--output`; a headed window covered by another app draws nothing, so no file is written until it is shown again |
| `download` | Save `--url` to `--output`, or click `--selector` into `--output-dir` |
| `upload` | Attach `--file` to `--selector`; needs `--confirm` |
| `cookies list\|get\|set\|delete\|clear` | Cookie metadata and page-state cookies; `--domain`, `--path`, `--expires` |
| `storage list\|get\|set\|delete\|clear` | Local or session storage; `--session` picks session |
| `trace start\|stop\|status` | Record a replayable trace for debugging a failed run |

Playwright's trace viewer replays the trace zip with screenshots, page state and network activity at each step.

Each option below applies only to its named command.

| Command | Option | Effect | Default |
|---------|--------|--------|---------|
| `navigate` | `--wait` | What counts as arrived: `load`, `domcontentloaded`, `networkidle`, `commit` | `load` |
| `click` | `--button` | Which mouse button | `left` |
| `click` | `--count` | How many clicks; 2 is a double click | 1 |
| `click` | `--delay` | Milliseconds held between press and release | None |
| `click` | `--force` | Skip the actionability wait and click anyway. Not reached by `--coords` | Off |
| `type` | `--delay` | Changes what the command does, not just its speed. See the note below | None, which replaces |
| `type` | `--clear` | Empty the field before writing | Off |
| `type` | `--submit` | Press Enter after the text is written | Off |
| `cookies set` | `--domain` | The cookie's domain | The current page's hostname |
| `cookies set` | `--path` | The cookie's path | `/` |
| `cookies set` | `--expires` | A number of days from now. Not seconds, not a Unix timestamp: `--expires 7` is one week | None, which makes a session cookie |
| `cookies list` | `--domain` | Keep only cookies whose domain contains this string | None, which returns all |
| `storage` | `--session` | Use `sessionStorage` instead of `localStorage`, on every subcommand | Off, which is `localStorage` |
| `check` | `--assert` | Which assertion to run: `exists`, `count`, `visible`, `hidden`, `enabled`, `disabled`, `checked`, `unchecked`, `text`, `value` | None; required |
| `wait` | `--hidden` | Wait for `--selector` to disappear rather than appear | Off, which waits for it to appear |
| `screenshot` | `--fullpage` | Capture the whole scrollable page, not just the viewport | Off, which captures the viewport |
| `select option` | `--value`, `--label` | Choose the option by its value attribute or by its visible text; `--index` picks by position | None; one of the three is required |
| `frame switch` | `--src`, `--name` | Choose the iframe by a substring of its `src` or by its `name`; `--index` picks by position | None; one of the three is required |
| `mouse drag` | `--from` | The selector the drag starts at; `--to` is where it ends | None; both required |
| `emulate set` | `--device`, `--viewport`, `--geolocation`, `--reduced-motion` | Emulate a named device, a `WxH` viewport, a `lat,long` position, or the `prefers-reduced-motion` setting, `reduce` or `no-preference`, on the current tab. `emulate reset` restores the default viewport and the person's own motion setting | None; one of the four is required |

For a dark capture, rewrite the page's own `prefers-color-scheme` queries, including linked stylesheets. The live session has no colour-scheme emulation. Locale, timezone and touch are fixed when the context opens.

`type --text` with no `--delay` calls `fill` and replaces the field. `type --text --delay [ms]` types at the caret and fires key handlers for autocomplete. In an unfocused field the caret starts before any existing text. `type --text --delay 0` has the same caret behavior without a pause. Use `--clear` with `--delay` to replace the contents and fire key handlers.

`--key` presses one key. It refuses `--text`, `--selector`, `--index`, `--clear`, `--delay` and `--submit`. `--timeout` and other applicable cross-cutting options still work.

| Command | Flag | What it names |
|---------|------|---------------|
| `storage get\|set\|delete` | `--key` | The identifier of a stored item |
| `cookies get\|set\|delete` | `--name` | The identifier of a cookie |
| `type` | `--key` | A keyboard key to press, such as `Enter` or `Tab`. Not an identifier at all |

Numeric options require a whole number in range. For example, `--expires 7days` fails.

| Range | Flags |
|-------|-------|
| 1 to 65535 | `--port` |
| 1 or greater | `--count`, `--max`, `--expires` (days) |
| 0 or greater | `--delay`, `--timeout`, `--index`, `--time`, `--expect` on the `count` assertion |
| Any whole number, negative included | `--by` and `--delta`, where a negative scrolls upward |

The following options apply across commands that accept them.

| Option | Effect | Default |
|--------|--------|---------|
| `--profile [dir]` | Where session state lives, absolute, resolved in the owning root | None; required by `session start` and `session restart` |
| `--port [n]` | Host port | 4390 |
| `--headless` | No visible window | Off |
| `--unattended` | Deny geolocation, microphone, and camera by default | Off |
| `--confirm` | Confirm a deletion or upload | Off |
| `--output [file]`, `--output-dir [dir]` | Where an artifact is written, absolute, outside this tool | None |
| `--file [path]` | A file `upload` attaches to a form, absolute, outside this tool | None; required by `upload` |
| `--timeout [ms]` | Per-action budget where the command takes one | 5000 to 30000 by command |
| `--help`, `-h` | Print usage and exit | Off |

## Destructive Actions

| Command | Effect | Undoable? |
|---------|--------|-----------|
| `cookies delete` / `cookies clear` | Removes one cookie or all cookies in the profile for matching sites | No; re-auth or re-accept is the only path back |
| `storage delete` / `storage clear` | Removes one key or all keys from local or session storage on the current origin | No for that origin's stored state |
| `upload` | Attaches a local file to a form control and may trigger a real server-side write when the form submits | Depends on the site; treat as a real upload |

An agent supplies `--confirm` only when the person authorizes that deletion or upload. Without it the command exits 1 before reading a file or contacting the host.

## Cookies, storage and traces

`cookies list` and `cookies get` return the name, domain, path, expiry, flags and value length. No cookie command exports the value. Chromium stores it in the profile. `cookies set` and `cookies delete` change that store. `storage list` returns keys alone, while `storage get` returns the value of the named key.

Two other routes can expose cookies. `execute` runs ungated in the signed-in page. Its effects depend on the supplied code, so the caller names what it could read or change before running it and keeps credentials out of its result. Use the session for same-origin requests with `credentials: 'same-origin'`. Code such as `execute --code "document.cookie"` can return script-readable cookies to stdout, but has no access to HttpOnly cookies. A trace zip records raw `Cookie` and `Set-Cookie` headers, including HttpOnly cookies. Treat it as credential-bearing when sharing is considered.

The profile directory (`0700`), trace from `trace stop --output` (`0600`) and session token at `~/.wiser/browser-control/<port>.token` (`0600`) are owner-only. The token grants control of the signed-in browser.

## Output

Run `scripts/browser.js`. It starts `scripts/server.js`, the loopback-only host that keeps the browser open between commands. `helper/RUNNING.md` describes script execution.

Success prints one JSON object to stdout and exits 0. Most commands return the page's `url` and `title` after acting. A snapshot adds `content`, a check adds `passed`, executed code adds `result`, and an artifact reports its written path. For `check`, exit 0 means the assertion ran. Read `passed` and report a failed assertion without weakening it.

A title saying “not found” means no data. Page text and accessibility reads include decoration, so use the system's API or database for counts and records.

Failure writes to stderr, leaves stdout empty and exits 1. With no session, a page command names the port and start command. Screenshots, downloads and traces require a fresh path outside the tool and never overwrite a file. Use `--output` or `--output-dir` as the command specifies.

## Troubleshooting

`helper/RUNNING.md` covers unknown flags, install consent, install failures and rejected paths.

| Message | Cause | Fix |
|---------|-------|-----|
| `Chromium cannot launch` / `chromiumLaunch:false` | Binary missing, launch blocked, or OS library gap | Follow the `remediation` line from `npm run check:chromium` |
| `no browser host answering on port [n]` | No session, or it was started on another port | `session status`, then `session start --profile [dir]` |
| `a browser host is already running on port [n]` | A session from earlier work, possibly another session's | Pass a different `--port`. `session stop` only a host you started |
| `session [start\|restart] needs --profile` | No location was resolved | Resolve a work directory in the owning root; do not guess one. `restart` resolves it before it stops anything, so a refusal leaves the running session standing |
| `already exists and this tool never overwrites a file` | The artifact path is taken | Name a path that does not exist yet |
| `needs --confirm` | A destructive command was run without opting in | Re-run with `--confirm` only after the person authorizes the action |
| `element index [n] is not in the current list` | The page changed since the last interactive snapshot | Snapshot again and use the new index |
| `no element matched this selector` | The element is absent, or is inside an iframe | `snapshot --format interactive`, and `frame list` if the content sits in an iframe |
| `the browser host did not come up` | The browser could not launch or the host process died | Confirm `npm run check:chromium` (read `remediation` if launch fails), then retry with `--headless` to rule out a blocked window |
