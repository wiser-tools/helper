---
name: subagent-runner
description: Get a report from one builder or reviewer using a local command-line AI, or check which vendors are installed and what boundary a run would have.
runs: local
local-only: runs the member's installed command-line AI against their attached folders
asks:
  - which coding assistants are installed on this machine?
  - preview which folders the local reviewer can access
  - run a read-only Codex reviewer from the command line
  - start one headless builder on this folder
  - show the working tree diff from the agent run
  - where did the runner save the report from the agent?
---

# Subagent Runner

## Context

Use `run` for one headless builder, reviewer or adversarial reviewer. Use `survey` to check for Claude, Codex and Grok and preview the boundary for one role without starting a model. `wiser-builder/delegate-build` uses this tool. The delegate's report is data. Even a completed run leaves judgment to the caller.

There is no runner configuration file. Role, vendor, model, effort, access and roots come from flags. The record identifies which model ran and where. Put nothing secret on the command.

## Quick start

Find Subagent Runner in the helper's **Installed folder** column and run the commands from that tool directory. A connected app can call `list_tools` for runnable tools enabled on its account. See `helper/TOOLS.md`.

```bash
python3 --version
python3 scripts/subagent_runner.py help
python3 scripts/subagent_runner.py survey --role builder --cli claude --model a-model --effort low --root "$ROOT"
python3 scripts/subagent_runner.py run --role builder --cli claude --model a-model --effort low --access write --root "$ROOT" --runs "$RUNS" --task "Describe the change" --dry-run
```

Supply absolute paths for `$ROOT` and `$RUNS`. The dry run writes the prompt and returns the planned command in JSON. Omit `--dry-run` to start the delegate.

## Script contract

`wiser-builder/references/script-contract.md` applies to the entry `scripts/subagent_runner.py`. Check `python3 --version` before first use. It uses the Python 3 standard library. Its system dependency for `--diff` is git (`git --version`). Help comes before dependencies or path use, unknown flags are refused by name, there is no `--env`, and every caller-named path goes through the screen under Paths.

## Commands and flags

`help`, `--help`, `-h`, `survey --help` and `run --help` print usage and exit 0 without configuration, vendor tools or git. Commands take no positional arguments. Unknown commands and flags are named in the error, even an unknown flag beside help. Syntax errors point to `python3 scripts/subagent_runner.py help`. Supply flag and value separately. A missing value, a value starting with a dash, or a repeated option is refused except where repetition is specified. Nothing installs. Both `--install` and `--env` are unknown options.

| For survey and run | Values and defaults |
| --- | --- |
| `--role` (required) | `builder`, `reviewer`, `adversarial_reviewer`. No fallback. |
| `--cli` (required) | `claude`, `codex`, `grok`. |
| `--model` (required) | Nonblank model name, passed as the vendor's model argument. The runner never sets a child environment variable from it. |
| `--effort` | Omit for no effort argument. Claude accepts low, medium, high, xhigh, max. Codex accepts none, minimal, low, medium, high, xhigh. Grok accepts low, medium, high, xhigh. |
| `--access` | `write` or `read-only`. Builders default to write. Both reviewers default to read-only and are refused write access. |
| `--root DIR` (required, repeatable) | Existing directory. List each resolved directory once. The first is the working directory. Grants for additional roots depend on the vendor. |
| `--unrestricted` | The only way to disable permission checks. Accepted only for a builder with write access. Omit for bounded mode. Survey previews the requested mode. |

| Additional run flags | Effect |
| --- | --- |
| `--runs DIR` (required) | Parent of the individual run folder. Created if missing. See Paths. |
| `--run-name NAME` | Claim exactly this child of `--runs`. Use ASCII letters, digits, hyphens, underscores or periods. Empty names, `.`, `..` and existing entries are refused. Pick another name or omit the flag for automatic naming. |
| `--task TEXT` or `--task-file FILE` | Supply exactly one nonblank brief. Files must be UTF-8. |
| `--context FILE` (repeatable) | Attach a UTF-8 file. All attachments together may total **200000 bytes**, including exactly 200000. All file sizes are measured before any attachment is opened, then the bytes read are counted. An excess names the limit and path. Attach less or name paths in the task. Invalid UTF-8 in a task file or attachment is refused before creating a run folder. |
| `--diff` | Append a working-tree snapshot for each root. Off by default. |
| `--timeout SECONDS` | Whole vendor-process timeout, default 1800. Use ASCII digits 0–9 and a value from 1 through 604800. A superscript, a full-width digit, empty values, other non-ASCII digits and out-of-range values are refused before reading files, including on dry runs. `--timeout=5` is an unknown option; pass `--timeout 5`. |
| `--dry-run` | Prepare the run and write only `prompt.md`. Return the planned `argv` without starting the delegate, writing logs or publishing status. |

**Vendor presence.** Survey locates all three commands on `PATH` and checks each one it finds with `--version`. Missing vendors do not fail a survey. Run looks up only the selected executable and names its presence check on failure, for example `claude --version`. A bounded Codex request also probes its configuration as described below. Only `--diff` requires git. If `git --version` fails or git is absent, run refuses before a run folder. Omit the flag or make the check succeed. Missing dependencies are reported without install steps.

## Paths

Pass an absolute path for every file or directory. Relative paths would depend on the caller's current directory. The runner walks components, resolving the deepest existing ancestor before applying `..` and rejoining any still-missing tail. A link followed by `..` walks up from its target. Relative link targets start in the link's directory, absolute targets at the filesystem root, with the same checks through nested links.

A parent step after a missing component or a non-directory is refused, including `missing/../x` or `file/../x` inside a link target. Broken links and cycles are refused. A trailing slash or trailing `/.` requires an existing directory. An unresolved path is never accepted on its spelling. Directory comparisons use device and inode. The resolved path is the one opened, passed to the vendor and recorded in the prompt and result.

- **Sources.** Task and context files may be read wherever they resolve, including inside the tool.
- **Destinations.** Choose a runs directory and builder roots outside both the tool and the installed helper, with neither destination containing either one. The runner refuses `--runs` and builder roots equal to or inside the tool, and equal to, inside or containing the installed helper. It also refuses a builder root containing the tool, even with read-only access. Reviewer roots are checked for existence and duplicates but are not destinations.
- **Helper detection.** The tool's parent must be named **tools** and its parent's parent must hold a `TOOLS.md` file. That grandparent is the helper directory (“plugin root” in refusal messages). A standalone copy lacks this helper check and still protects its own directory.
- **After creation.** The runner screens `--runs` again after creating that directory and before claiming the individual run folder, to catch a destination that appeared in between.

## Enforcement

Bounded is the default. The runner uses the strongest boundary established by the vendor's own help. If that help cannot establish the role's toolset or a write-confining profile, the runner refuses and names the alternatives. It never calls a role read-only without a boundary that stops writes. Survey reports the refusal. Run stops before starting a delegate or making a run folder. An unknown surface stays unknown in `limits`. A limit grants no protection.

| Vendor and access | Bounded behaviour |
| --- | --- |
| Claude, read-only (either reviewer or a read-only builder) | `--restricted --permission-mode dontAsk --permission-prompts none --tools Read,Glob,Grep`. The file tools can read only in the working directories. No shell or write tool is passed. Both `stops_writes` and `read_only` are true. |
| Claude, write builder | `--restricted --permission-mode acceptEdits --permission-prompts none --tools Read,Glob,Grep,Edit`. Edit can write in the working directories. Both write-stop fields are false. There is no shell to run tests. |
| Codex, any role | Refused. Neither the shell sandbox nor `approval_policy` set to `never` rules out an MCP writer with `approval_mode` set to `approve`. The effective configuration cannot be established. Use bounded Claude, or, only for a write builder, explicitly select unrestricted mode. |
| Grok, read-only | Refused. The documented allow and disallow lists cover built-in tools only. Even `read_file,glob,grep,list_dir`, `--disable-web-search` and `--no-subagents` cannot establish the effective toolset. Help gives no headless switch to disable MCP servers, plugins and hooks. Inspect lists those separately, and the MCP list shows configured servers only. An empty listing would not establish the toolset a headless run gets. Neither command is run. Use bounded Claude. |
| Grok, write builder | Refused. Help names `--sandbox` but gives no profile names, and no documented permission mode confines writes to the working directories. Use bounded Claude or explicitly select unrestricted mode. Bounded Codex is unavailable. |

**Claude's boundary.** The boundary is the vendor permission system. With `--restricted`, file tools are confined to the working directories, including later roots granted by `--add-dir`. Bash, PowerShell, REPL, other code-running tools and WebFetch are removed unless named in `--tools`. Anything that would prompt is automatically denied. The permission mode decides the rest. User, project and local settings are ignored, but managed settings and explicit `--settings` still apply. Bounded runs also pass `--safe-mode`, which disables installed plugins, hooks, skills, MCP servers and other customizations. Admin-managed policies, permissions, built-in tools and built-in plugins still apply.

**Codex's refusal.** After screening caller paths, a bounded request checks `codex mcp list --json` if Codex is on `PATH`. Absence, an unreadable listing or a listed server gives a refusal naming the cause. With an empty array the runner checks available system and project files in order: `/etc/codex/config.toml`, `/etc/codex/requirements.toml`, `/etc/codex/managed_config.toml`, then `.codex/config.toml` under each root. An unreadable file, MCP server or approve override is grounds for refusal. Even an empty listing and no file finding cannot establish the effective set. The 0.161.0 listing does not establish the configuration layer or per-tool approval. The runner does not read `$CODEX_HOME/config.toml`. Codex's `--ignore-user-config` skips only that user file, and `--ignore-rules` skips only user or project execpolicy rules. No bounded command is built, including with `--sandbox` or `--approve-for-me`.

### Vendor commands and isolation

Every delegate starts in the first root. Model, effort, directory and isolation flags are visible in `argv`. Only the permission-boundary flags go in `enforcement_flags`.

- **Claude, both modes.** The prompt goes to stdin with `-p --output-format json`. `--no-session-persistence` prevents saving or resuming the session. `--disable-slash-commands` disables skills. `--strict-mcp-config` with `--mcp-config '{"mcpServers":{}}'` selects only that empty configuration. `--setting-sources` takes an empty string. `--settings` receives `{"disableAllHooks":true,"autoMemoryEnabled":false}` (keys supplied by the runner). The child's `CLAUDE_CONFIG_DIR` points to this user's home `.claude` directory and `CLAUDECODE` is removed for the nested session. Extra roots get `--add-dir`. Claude help lists the supported `--effort` values. An unrestricted write builder gets `--dangerously-skip-permissions` without `--restricted` or `--safe-mode`. The other isolation flags remain.
- **Codex, unrestricted write builder only.** `exec --model` takes the requested model. `--skip-git-repo-check` permits work outside a repository. `--cd` names the first root, `--add-dir` each later root, and `--output-last-message` names the run's `last-message.md`. A final `-` reads the prompt from stdin. Effort uses the TOML override `-c model_reasoning_effort="<effort>"`. Exec help does not enumerate the key or its values. `--dangerously-bypass-approvals-and-sandbox` runs without approval prompts or sandboxing. No sandbox profile, user-config skip or rules skip is passed.
- **Grok, unrestricted write builder only.** `--prompt-file` names the written prompt, with `--model`, `--cwd` of the first root, `--output-format json`, `--permission-mode bypassPermissions` and `--disallowed-tools Agent`. No sandbox profile is passed. Extra roots appear as text in `--rules` and confer no directory grant. Optional `--effort` is the alias of `--reasoning-effort`. Help does not enumerate its values.

## What a run writes

Help and survey write no run files. The entry disables Python bytecode before importing the implementation and sets `PYTHONDONTWRITEBYTECODE`. The runner writes nothing into the tool directory. It sets umask `077` and claims one new folder under `--runs`. The default name is `YYYYMMDD-HHMMSS-{role}-{cli}` in local time. A collision in the same second gets `-2` through `-99`, then a refusal. An explicit name is never reused.

| File | Contents and timing |
| --- | --- |
| `prompt.md` | Written even on a dry run. In order: the requested role's text from `roles/builder.md`, `roles/reviewer.md` or `roles/adversarial_reviewer.md`, the note “Workspace roots (the first is the working directory):”, the roots, `## Task`, one `## Attached:` block per context file with its resolved path, optional `## Working tree snapshot`, and “Reply with your report only.” |
| `status.json` | Atomically published from a temporary file in the same folder. The first record is `started`, with the PID, process group ID, UTC start time and null report. The vendor can execute only after publication. The final record follows process-group cleanup. |
| `stdout.log`, `stderr.log` | Raw vendor streams from a real run. |
| `last-message.md` | Codex writes its final message here. The runner reads it for the report. |
| `report.md` | Report text at finalization, or `No report returned. See stderr.log in the run folder.` when there is no text. |

Use `status.json` to tell whether a delegate started. A real run's stdout is empty until it completes successfully. If parallel drivers update one results file, serialize each update and reread the file immediately before merging and writing the entry. Otherwise keep separate run records.

### Working tree snapshot

With `--diff`, `root 1`, `root 2` and subsequent sections correspond to roots in flag order. Each begins with `git rev-parse --is-inside-work-tree`. A failed probe reports a non-repository with its exit code. In a work tree the runner takes `git status --short --untracked-files=all` and `git diff --no-ext-diff --no-textconv HEAD`. This includes untracked names in status. A diff against a missing HEAD reports the failure.

Snapshot calls run git alone. The child drops `GIT_EXTERNAL_DIFF`, `GIT_CONFIG_PARAMETERS` and every `GIT_CONFIG_*` variable and sets `GIT_OPTIONAL_LOCKS=0`. The command uses `--no-optional-locks` and empty `-c` overrides for `core.fsmonitor`, `core.fsmonitorHookVersion` and `diff.external`, so no filesystem monitor, external diff program or text conversion runs. Each snapshot call has 30 seconds. A timeout stops that git process group and is named in the snapshot. A nonzero result includes its exit code and git's error text. Undecodable git text is rendered as `git output was not valid UTF-8.`. Only a successful empty status or diff gets `(clean)` or `(no diff)`, respectively.

### Interruption and recovery

The child starts in its own session, so its PID is its process group ID. It waits on a pipe until the runner publishes `started`. SIGINT, SIGTERM and SIGHUP are held from just before spawn through publication. A signal in that window is delivered afterwards and ends the run as `interrupted`. Before spawn, an interrupt exits 1, prints `Error: interrupted before the delegate started.` and leaves no run folder. A failed spawn also removes the individual run folder.

On every exit after spawn, including success, nonzero exit, timeout, invalid output, interrupt and error, the runner sends SIGTERM to the whole group. It sends SIGKILL if any member remains after five seconds, including descendants left by an exited parent, before writing the final state.

**If the runner died before its final write**, read the individual run folder:

- If the runner is dead and `status.json` still says `started`, read `pgid` and check whether the group is alive. Send SIGTERM to the live group, wait five seconds, send SIGKILL if anyone remains, then mark the run `interrupted` even if the group was already gone. A stale `started` would report a run with no supervisor.
- If the dead runner left no `status.json`, the vendor never ran. The waiting child exits when its pipe closes. There is no group to stop. A successful dry run also has no status record.

## Output

| Outcome | Stdout, stderr and exit |
| --- | --- |
| Help | Usage text, exit 0. |
| Valid survey | One JSON object, exit 0, including a preview with a boundary refusal. |
| Dry run | One run object, exit 0, `state: dry-run`, `delegate_started: false`. |
| Completed delegate | One run object, identical in content to the final `status.json`, exit 0. |
| Refusal before spawn | Empty stdout, exit 1, no individual run folder. An `Error:` line gives the cause and fix. |
| Other delegate outcome | Empty stdout, exit 1. Read the named folder's final status. The usual stderr line is `Error: delegate state {state}. The run folder is {run folder}. Read status.json in that folder.` A failure writing the record is reported on stderr. |

**Survey object.** `command` is `survey`. Top-level `mode` is `bounded` or `unrestricted`. The `vendors` object has a row for each of `claude`, `codex`, `grok`, with `on_path`, `path`, `version`, `version_error`. Version text is the first line, up to 300 characters. Failures report an exit code, timeout or read error without copying the vendor's error stream. There is exactly one `role` object (no `spec_role` or fallback). It holds `role`, `cli`, `model`, `effort`, `access`, the boundary fields below, `directory_flags` for extra grants and `refusal` (null when the boundary allows the request). A refused boundary has null kind and false write-stop fields. Check vendor presence separately.

**Run object.** These fields apply to the printed result and the status record:

| Fields | Meaning |
| --- | --- |
| `command`, `state` | `run` and its state. `dry-run` is printed only. A real run goes from `started` to `completed`, `failed`, `timeout`, `incomplete`, `invalid-output`, `interrupted` or `error`. |
| `role`, `cli`, `model`, `effort`, `access`, `roots` | Applied identity and ordered resolved roots. Omitted effort is null. |
| `mode`, `boundary_kind` | Mode as above. Kinds are `vendor-permission-system`, `operating-system-sandbox` and `none`. Claude supplies the bounded vendor boundary. All unrestricted runs have kind `none`. |
| `stops_writes`, `read_only`, `enforcement_flags`, `limits` | Read-only requires a documented read-only shell policy or read-only file tools with no shell. Both booleans are true only for a write-stopping boundary. The flags give that boundary, and the list gives documented limits or what help leaves unknown (empty when none). |
| `delegate_started`, `pid`, `pgid`, `started_at` | Start indicator, child PID, group ID and UTC time (`YYYY-MM-DDTHH:MM:SSZ`). Before start the flag is false and all three values are null. |
| `exit_code`, `seconds` | Vendor exit code and elapsed time. Null in a start record and on dry runs. |
| `run_dir`, `prompt_path`, `dry_run`, `argv` | Individual run folder, prompt file, dry-run boolean and full resolved command (null until built). |
| `report` | Null in the start record and on a dry run, otherwise the returned text or placeholder. |

**How the state is chosen.** The runner records both logs as bytes and decodes stdout as UTF-8 to interpret it. A timeout keeps stdout without parsing it. A nonzero exit is `failed`. Undecodable stdout on an otherwise successful exit is `invalid-output`, and preserves a failure or timeout already determined.

For Claude and Grok the runner takes the first nonempty JSON field in the order `result`, `text`, `response`. A truthy `is_error` or `error`, or a `subtype` beginning with `error`, yields `failed`. Otherwise on exit 0, a stop reason other than `end_turn` or `stop` (ignore case and underscores) yields `incomplete`. A missing stop reason defaults to `end_turn`. Malformed JSON, a non-object or missing usable report text on an otherwise completed parse yields `invalid-output`. For Codex, a missing, empty or undecodable last-message file on exit 0 yields `invalid-output`. Raw stdout can supply diagnostic text when parsing produces no usable report. A catchable interruption after start yields `interrupted`, and an unexpected runner failure after start yields `error`.

## What this tool cannot do

The runner neither judges nor redacts a report. It does not check it against the tree or treat completion as approval. It never edits the workspace roots itself. A bounded Claude builder can edit through file tools but cannot run tests. The runner cannot install Python, git or a vendor CLI, accept a configuration file, resume a session or promise a boundary beyond what vendor help establishes.

## Offline checks

From this tool's source directory run:

```bash
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -t tests
```

The suite uses stand-ins for all three vendor commands. It starts no model and does not call installed vendor CLIs.
