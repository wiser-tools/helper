---
name: form
description: Show a form in chat or in a local window and return the person's choices, typed answers and selected action.
runs: both
asks:
  - display the finished questionnaire in this chat
  - open this form in a local window
  - check my form template for invalid fields
  - fill this questionnaire template with the supplied values
  - collect the submitted choices and the button they clicked
  - show this board in a window without a submit button
---

# Form

The service draws a form with `show_form` in apps that display it. Give the tool the completed `form` object. A returned form acknowledges display. The answers arrive when the person submits. The helper shows the same questions on their computer. See `helper/RUNNING.md` for running a helper tool and [Form file format](format.md) for writing questions or filling a template.

## Local commands

Run `node scripts/form.js` from this tool's directory, followed by one of the commands below. File arguments are absolute paths to JSON files of at most 262,144 bytes each. Put inputs in a new temporary directory for this form. The program refuses input under a directory named `memory` or from a file named `.env` or beginning with `.env.`.

| Command | What it writes |
| --- | --- |
| `help` or `--help` | Usage text on stdout. With no command it also prints help. |
| `sample` | JSON containing the example under `form`. |
| `schema` | JSON containing `schema`, `limits` and `fontHosts`. |
| `check --form FILE` | JSON with `kind` (form or template), `ok` and `problems` (path and message). A validation refusal still exits 0. Inspect `ok`. |
| `fill --template FILE --values FILE` | On success, JSON with `ok: true` and the filled `form`. A refusal prints the problems to stderr and exits 1. |
| `serve --form FILE [--ttl N]` | Starts a loopback listener. Prints `status: serving` with `url`, `port`, `code`, `closes` (epoch milliseconds) and a ready-made `wait` command. Opens no window. |
| `ask --form FILE [--ttl N] [--seconds N] [--install] [--headless]` | Starts the listener, opens the form through Browser Control, waits and cleans up. Prints the answer or a status below. |
| `wait --port N --code CODE [--seconds N]` | Prints `answered` with the result, `waiting` with the URL, or `gone`. |
| `stop --port N --code CODE` | Closes this listener. Prints `stopped` or `gone`. |

For `serve` and `ask`, supply exactly one of `--form FILE` or `--sample`. The listener lifetime `--ttl` is 1–86,400 seconds, default 1,800. The answer timeout `--seconds` is 1–3,600 for `ask` (default 900) or 0–3,600 for `wait` (default 50). Zero polls once. The port is 1–65,535 and the code is 32 lowercase hexadecimal characters. Keep the listener URL and code local. Bad arguments or unreadable input print an error to stderr and exit 1.

## Open and collect

For a questionnaire, `ask` combines the local steps below when the helper supplies its browser integration. Its browser step needs `research-expert/browser-control` on this computer. A `needs-install` result includes a `question` explaining the download and the scope of consent. Show it verbatim. Add `--install` only on their yes. Reserve `--headless` for checks. If the person interrupts, return to their chat. On `unanswered` offer to reopen or ask in chat. On `no-window`, `no-listen` or a missing helper dependency, tell the caller which step could not run. If the separate local commands below are available, use them. Otherwise return to chat.

Use `serve` for a display-only board, when the window must stay open, or when the helper offers Browser Control separately. On `serving`, use `research-expert/browser-control` on the person's computer. Check `session status`, start a local window with `session start --profile DIRECTORY` if needed, then `navigate --url URL` to the listener and `emulate set --viewport 480x900`. Use a fresh temporary profile for a window you start. If the browser needs a download, show its question before using its install flag. An ordinary questionnaire needs the printed `wait` command while the person answers. Repeat on `waiting`. If the listener is gone, use the still-open window only if it shows submission succeeded and you can recover the complete response, including any action and mode. Otherwise ask whether to reopen. A display-only board has no Send button. Let the caller proceed as soon as it is visible.

An `answered` result holds the form title in `form`, its `id` if supplied, an `answers` object keyed by question id, and ordered `shown` entries with `id`, `question` and readable `shown` text. Action forms also return the chosen `action`. A page mode switch returns `mode`. Answers live in the listener's memory. After collection, one replay is available for up to 60 seconds. With `serve`, stop the listener and close the window you started when the caller is done. Remove this run's temporary files and profile.
