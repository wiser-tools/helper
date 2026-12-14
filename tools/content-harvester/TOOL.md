---
name: content-harvester
description: Produces ranked, deduplicated candidates and a record of rejections and failures when a project needs a repeatable sweep of named feeds and pages over a time window.
runs: both
hosted:
  - run 1MiB 15s
asks:
  - collect stories from these RSS feeds for this week
  - remove duplicate articles from my roundup sources
  - rank new posts from these sites by relevance
  - gather mentions from last month across our trade publications
  - show which feeds failed during the news sweep
  - check my roundup filters before fetching the articles
---

# Content Harvester

Use the sweep for a roundup, market scan or research queue. Scores measure likely relevance. The tool makes no decisions and verifies no claims. Select candidates from the bundle for verification. For one known page, fetch it directly. If the scope is unclear, ask whether the person wants that page or a sweep before writing a request.

## Quick Start

Use `helper/TOOLS.md` to find the installed tool and a shell that can run it. Local commands run through the person's helper. If it is absent, say which local work could not run. A complete request can also run on the service.

```bash
node scripts/harvest.js help
```

Help works without installed packages. Create a starter request in the project the harvest serves.

```bash
node scripts/harvest.js sample > /path/to/a/work/directory/weekly.harvest.json
```

Edit the sources, topics, window and filters using the `<harvest_request>` shape in [REQUEST_SCHEMA.md](REQUEST_SCHEMA.md). Keep project-specific decisions with the caller. Validate the request without fetching.

```bash
node scripts/harvest.js validate --request /path/to/a/work/directory/weekly.harvest.json
```

```
{"ok":true,"name":"weekly-roundup","sources":2}
```

```bash
node scripts/harvest.js run --request /path/to/a/work/directory/weekly.harvest.json
```

```
{"ok":true,"candidate_count":12,"rejected_count":5,"error_count":0,"output_directory":"..."}
```

## Usage

| Command | Purpose | Fetches | Writes |
|---------|---------|---------|--------|
| `node scripts/harvest.js help` | Print usage and exit | No | No |
| `node scripts/harvest.js sample` | Print a starter request to stdout | No | No |
| `node scripts/harvest.js validate --request <path>` | Check a request against every rule | No | No |
| `node scripts/harvest.js run --request <path> --dry-run` | Report what the run would collect and where it would land | No | No |
| `node scripts/harvest.js run --request <path>` | Collect, score, filter, deduplicate, write the bundle | Yes | Yes |

| Option | Effect | Default |
|--------|--------|---------|
| `--request <path>` | The harvest request, absolute and outside this tool directory. Required by `run` and `validate` | None; required |
| `--output <dir>` | Write the bundle here instead of where the request says, absolute and outside this tool directory | The request's `output.directory` |
| `--dry-run` | Plan the run and stop before fetching | Off |
| `--help` | Print usage and exit | Off |

Use an absolute request path and put both request and output in the project's folder. Paths that resolve inside the tool are refused before installation or fetching. The check uses device and inode, so it also catches symbolic links and differently cased names. The request can set a User-Agent and per-fetch timeout. The tool takes no `--env`.

## Local dependencies

Node 18 or newer runs all commands. The helper installs `documentor/browser-runtime` as the shared `lib` folder beside this tool, so the program's imports of `documentor/browser-runtime/one-file.js` and its siblings resolve. Request preparation uses built-ins. For `run`, the CLI uses installed packages if they load and match the lockfile. Otherwise it uses `dist/harvest.mjs`. On a version mismatch, stderr names the package and the installed and locked versions. The shared runtime's `build/one-file.mjs` supports `--check` to compare the compiled file and `NOTICE.md` with a rebuild.

An unproxied run needs no install on a fresh copy. The first nonblank trimmed value of `HTTPS_PROXY`, `https_proxy`, `HTTP_PROXY` and `http_proxy` selects a proxy, even with `NO_PROXY` or `no_proxy` set. A proxy needs the external `undici` dispatcher. If the compiled file is usable, consent and `npm ci` cover only locked `undici` (about 1.6 MB). Later runs keep using the compiled parser. Without a usable compiled file or installed parser, the source entry uses the full package install. `--install` or `WISER_ALLOW_INSTALL=1` answers the install question when a package is needed. See `helper/RUNNING.md` for script execution and consent.

## Authenticated Material

The caller authorizes material through the platform's connector and supplies a `manual_urls` source with a `source` name, a `role` describing the material, and `urls` that work without a session. These can be public or time-limited signed addresses. The harvester sends the supplied URL with User-Agent and Accept headers. It takes no cookies, authorization headers or extracted content. If the platform requires a session and issues no signed URL, extract the material separately and leave that source out of the request.

A signed URL grants access until it expires. Keep a request containing one in the project's folder and remove it after use. The tool never records the request path, renews a signature or retries an expired URL. An expired signature appears as an HTTP error and needs a fresh handoff. Handed-in material follows the same scoring, filtering and deduplication rules as other sources.

## Destinations and credentials

Only public HTTP and HTTPS addresses are eligible. The tool checks the destination before fetching and screens redirects one hop at a time. It refuses loopback, private, link-local, unique-local and cloud instance metadata addresses, including decimal, octal, hexadecimal and IPv4-in-IPv6 forms. A blocked hop fails that item with the reason and is never followed. See Hosted for the distinction between lookup and connection.

Source URLs containing an embedded username and password are refused before sending. Every recorded URL is stripped of userinfo and credential-bearing query or fragment parameters, including URLs inside titles, summaries, feed content and `raw`. No printed message, error entry or output file carries those URL credentials. Fetch errors report status and scheme, host and path only, omitting provider error text and response bodies that could disclose a credential.

## Output

A local run writes the selected files in a fresh timestamped subdirectory. The defaults are `harvest-candidates.json` for automation, `harvest-run-status.json` for counts and `harvest-summary.md` for the reader. [OUTPUT_SCHEMA.md](OUTPUT_SCHEMA.md) defines the files, counters and stdout summary.

Candidates fall within the window or have no date. Each `score_reasons` entry identifies a request scoring rule. Candidates have distinct canonical URLs. Items linked directly or transitively by canonical URL or normalized title form one cluster, including any items dropped as duplicates.

A failed source adds an entry to `errors` while other sources continue. Even if all sources fail within the run limits, the command exits 0 and writes the selected bundle. Read the errors to identify gaps in coverage. `validate` and `run --dry-run` each print one JSON object and exit 0 on success without fetching or writing.

## Troubleshooting

`helper/RUNNING.md` covers unknown flags, install failures, consent and path errors.

| Message | What to do |
|---------|------------|
| `no file at <path>` | Check the absolute `--request` path. |
| `<path> is not valid JSON` | Use `sample` for a valid starting point. The parser omits input excerpts to avoid exposing file contents. |
| `is not a valid harvest request` | Correct the listed schema violations, then `validate` again. |
| `--request must be absolute` or `--output must be absolute` | Pass an absolute path. |
| `--request resolves inside this tool directory` or `the output directory resolves inside this tool directory` | Put the request and output in the project. A relative `output.directory` resolves against the request file. |
| `Refused <scheme>//` or `it carries an embedded username and password` | Supply an HTTP or HTTPS source without userinfo. |
| `Refused <url>: the destination is <reason>` or `Refused the redirect from <url> to <url>` | Use a public source. Drop a source that redirects to a blocked destination. |
| `did not run: the host does not resolve` | Check that the hostname resolves publicly. |
| `redirected more than 5 times without reaching a page` | Name the final address or drop the source. |
| `Request to <url> returned HTTP <status>` | For 404, correct the moved address or drop it. For 401 or 403, use the authorized `manual_urls` handoff or leave the error. Leave other statuses in `errors` and report the gap without inventing a retry. |
| `got no response within <n>ms` | If the caller wants to keep the source, raise `timeout_ms` and rerun. Drop it if they no longer want it. If they have not said, ask before either change. |
| `unsupported_adapter_type` in `rejected` | Choose a source type from `REQUEST_SCHEMA.md`. |
| Fewer candidates than expected | Check rejection counts in `harvest-summary.md` for window, filter and deduplication effects. |

## Hosted

`harvest(input, files, fetch, lookup, { hashId })` in `scripts/harvest-core.js` takes the host's fetch, all-address DNS lookup and `hashId(text)` (the first 16 lowercase hexadecimal characters of SHA-256, directly or as a promise). Submit `{ command: "run", request: <request object> }` or one JSON request file in `files`. The service accepts a complete request. Folder reading, `sample`, `validate` and `run --dry-run` are local only. Both routes apply the same ranking, filtering, deduplication and hashing and produce the same artifact bytes. Hosted `run` returns the usual JSON summary beside `harvest.zip` containing exactly the JSON and Markdown files the request selects. `output_directory` identifies the bundle's run directory. The CLI unpacks those bytes to its screened output directory.

The request file and serialized JSON arguments each have a 1 MiB cap. A run permits at most 25 active sources, 100 named public addresses, 100 topics total across the request and active sources, 100 exclude terms and 100 include terms, and 1,000 feed or page items accepted for processing across all sources, counted before ranking, filtering or deduplication. Topics across the request and active sources share a 16 KiB (16,384-byte) UTF-8 cap; each filter term list, `exclude_terms` and `include_terms`, has its own 16 KiB UTF-8 cap. These byte budgets sum the text of all entries before deduplication and exclude disabled sources. Exceeding a cap refuses the entire run rather than selecting a subset. At most 100 fetches are allowed including redirects. Each address and redirect undergoes the destination screen above. Unresolved hosts, blocked lookup results, non-HTTP(S) protocols and embedded credentials fail before that hop is fetched and appear in the source-error record. This is a lookup screen: the platform resolves the name again when it connects. On the Wiser service that residual is closed by its own transport, which refuses Wiser's domains and fetches only public addresses.

A response body over 1 MiB or fetched bodies over 4 MiB total refuse the entire run. Redirect and non-2xx bodies are cancelled before reporting their status; the greater of their declared Content-Length and any buffered chunk already read is charged once against the same caps, even when a later chunk would exceed them. The 15-second deadline covers request preparation, DNS, fetches, body reads, parsing, topic matching, ranking, filtering, clustering, deduplication and bundle creation. Synchronous XML parser callbacks and the match, rank and filter loops check a monotonic clock, so refusal does not depend on a timer getting a turn. HTML metadata uses a linear tag and attribute scan; it and UTF-8 output projection check the clock every few kilobytes, including inside an unfinished tag or one long string. Bounded native operations are checked at their boundaries. The timer aborts asynchronous work, and later failures from that work remain handled. Exceeding any work cap or the deadline refuses whole. The summary must stay below 48,000 serialized characters, and the complete stored ZIP, including headers, must fit within 4 MiB; otherwise nothing is returned or written. Artifact creation projects the exact UTF-8 bytes of selected JSON and Markdown plus ZIP headers, including JSON escaping, indentation and repeated topics, refusing as soon as the projected total passes 4 MiB and before stringifying the complete bundle. The CLI also enforces these caps. Candidate rejections and source failures within the caps keep their existing records; limits never silently trim a bundle.
