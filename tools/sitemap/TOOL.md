---
name: sitemap
description: One deterministic snapshot of the URLs a site publishes in its sitemaps, and one JSON report of what changed between two snapshots of the same site
version: 0.3.0
runs: both
hosted:
  - fetch 1MiB 15s
asks:
  - list the URLs in our XML sitemap
  - save a snapshot of the sitemap from our competitor
  - which pages appeared since the sitemap from last month?
  - show URLs dropped between these two sitemap files
  - compare modification dates across two sitemap snapshots
  - count the URLs published across our child sitemaps
---

# sitemap

`fetch` runs on Wiser’s service with nothing installed. `diff`, `help` and commands using local paths need Wiser’s local helper. Without it, name the skipped step and its missing snapshot or change report. Continue independent work without inventing changes. See `helper/RUNNING.md`.

## Context

Use `fetch` to inventory a site or competitor and keep dated baselines. Use `diff` to identify what was published, retired or revised. Comparing XML by eye risks inventing changes.

`fetch` measures published URLs. It follows only sitemap entries. Quality, rankings, clustering, gaps and roadmaps need judgment, and indexing needs the search platform. Offline it reads only named files and never follows child locs.

Only `fetch` refreshes snapshots. With just one, keep it as the baseline for the next comparison. `diff` computes movement and leaves its meaning to the caller.

Compare one site with its earlier self. A different-domain pair is a caller error. `diff` flags it and still reports the URLs added and removed on either side.

Neither command authenticates, holds credentials or calls another tool. Network `fetch` reads only its public seeds and discovered sitemaps, never addresses on this machine or its network. `diff` is offline. Reports go to disk only on request.

## Quick Start

Run these from the installed tool folder (`helper/TOOLS.md`).

```bash
node scripts/sitemap.js help
```

Use `fetch help` or `fetch --help` for command usage. `diff` takes the same forms.

```bash
node scripts/sitemap.js fetch --domain example.com
```
Only a network fetch with a non-blank `HTTPS_PROXY`, `https_proxy`, `HTTP_PROXY` or `http_proxy` needs `undici`. If the package is missing and there is no install consent, it describes the download and stops. The person’s yes authorizes `--install` on that run (`helper/RUNNING.md`). Example stdout follows.
`fetch` installs `undici` only when `HTTPS_PROXY`, `https_proxy`, `HTTP_PROXY` or `http_proxy` is set to a non-blank value. The install consent is described in `helper/RUNNING.md`; `--install` on that run is the answer. It prints one JSON object:

```
{"domain":"example.com","fetchedAt":"2026-07-27","sitemaps":["https://example.com/sitemap.xml"],"urls":[{"loc":"https://example.com/guide/naming","path":"/guide/naming","slug":"naming","segment":"guide","lastmod":"2026-06-02"}],"count":1,"truncated":false}
```

`diff` does not install anything and runs on a copy with no packages:

```bash
node scripts/sitemap.js diff \
  --previous /path/to/projects/site-audit/sitemap-example.com-2026-04-01.json \
  --current /path/to/projects/site-audit/sitemap-example.com-2026-05-01.json
```

```
{"domain":"example.com","previousDate":"2026-04-01","currentDate":"2026-05-01","domainMismatch":null,"addedUrls":["https://example.com/compare/a-vs-b","https://example.com/tools/calculator"],"removedUrls":["https://example.com/guide/two"],"changedLastmod":[{"loc":"https://example.com/pricing","from":"2026-02-01","to":"2026-04-20"}],"newPathSegments":["compare","tools"],"counts":{"previousTotal":4,"currentTotal":5,"added":2,"removed":1,"lastmodChanged":1,"newSegments":2},"outputPath":null}
```

## Local files and dependencies

`fetch --output` writes `sitemap-<domain>-<fetchedAt>.json` in the named directory, creating it if needed. `diff --output` writes the named file. Both require absolute destinations outside the tool and can replace existing files. `diff`, `help`, file inputs and direct network fetches use Node alone. Only a proxied network fetch checks for and imports `undici`. Trim `HTTPS_PROXY`, `https_proxy`, `HTTP_PROXY`, `http_proxy` in order and use the first non-blank value. If the package is missing, show what it would install and stop for consent. An installed package needs no new consent. The person’s yes covers later Wiser downloads, including after updates. An authorized install writes packages under the tool’s `node_modules/`, npm cache and logs in npm’s configured cache (default `~/.npm`), and `.wiser-consent` in the platform user-config directory (0600, directory created 0700) with a matching marker at the helper root.

No command takes `--env`. Only `--url` and `--file` accept repeated values.

## fetch

Hosted `fetch` takes `domain` or `urls` (1–4 strings), or both. Each address is 1–2,048 characters. Optional `max` is an integer from 1 to 100 (default 100). Optional `date` is a real `YYYY-MM-DD`. For example, `{"domain":"example.com","max":25}`. No files, disk paths or extra fields. Across DNS and requests allow 48 requests, 1 MiB received, 4 MiB decompressed and 15 seconds. Unresolved hosts cannot be fetched. An invalid input returns `invalid_arguments`. A result over 48,000 serialized characters returns `unavailable` with `result_character_limit`, without shortening URLs. The CLI limits below apply to the helper.

Return each published URL with path, slug, first segment and last modification date. Record which sitemaps were read and which failed.

Take one snapshot per domain on the person’s schedule for repeatable comparisons.

Use `--file` for saved historical XML, a browser-fetched sitemap from a host that refused other clients, or a saved gzip archive. If also asked to refresh live, omit `--file` and do the live fetch. If unsure whether a file is the sitemap, ask before fetching. Live and offline snapshots share a shape.

### Snapshot Shape

Same fields for 4 or 40,000 published URLs, online or offline.

| Field | Carries |
|-------|---------|
| `domain` | The host the snapshot is about: `--domain`, the first `--url` host, or in offline mode the first parsed `loc` host, else `local` |
| `fetchedAt` | The date stamped on this snapshot, `YYYY-MM-DD` |
| `sitemaps` | The sitemap addresses or file paths that were actually read as urlsets, index files excluded; the seed addresses or paths when nothing was read |
| `urls` | One entry per distinct URL, sorted by `loc` |
| `count` | How many entries `urls` holds |
| `truncated` | True when `--max` stopped the walk before the sitemaps ran out |
| `errors` | One entry per sitemap that could not be read or was skipped, and per published URL too long to record, each with its `url` and a `reason`; absent when everything read cleanly |
| `note` | Present only when no URL was parsed, labeled `N/A:` with what to check |

Each entry in `urls` carries:

| Field | Carries |
|-------|---------|
| `loc` | The URL as published |
| `path` | Its path, `/` for a root URL |
| `slug` | The last path segment, empty for a root URL |
| `segment` | The first path segment, which is what groups a site into sections |
| `lastmod` | The published `lastmod`, cut to its date, or null when the sitemap omits it |

`diff` reads this shape. Sort by `loc`, keep the first duplicate and fix `--date` for identical bytes on a rerun.

### Usage

| Command | Purpose | Reads | Writes a file |
|---------|---------|-------|---------------|
| `node scripts/sitemap.js fetch help` | Print usage and exit | No | No |
| `node scripts/sitemap.js fetch --domain <host>` | Discover the site's sitemaps, then collect them | Network | Only with `--output` |
| `node scripts/sitemap.js fetch --url <url>` | Collect the sitemaps the caller names | Network | Only with `--output` |
| `node scripts/sitemap.js fetch --file <path>` | Collect from local sitemap XML files, no network | File | Only with `--output` |

| Option | Effect | Default |
|--------|--------|---------|
| `--domain <host>` | Discover sitemaps from `https://<host>/robots.txt`, and when it declares none, from `/sitemap.xml` and `/sitemap_index.xml` | None; required unless `--url` or `--file` is given |
| `--url <url>` | An http or https sitemap or sitemap-index address. Repeatable. Given, it replaces discovery | None |
| `--file <path>` | A local sitemap or sitemap-index XML file, absolute path outside this tool directory. Repeatable. Gzip is read by magic bytes or a `.gz` name. Mutually exclusive with `--domain` and `--url` | None |
| `--max <n>` | Stop after this many URLs and report `truncated: true` | 50000 |
| `--date <YYYY-MM-DD>` | The date stamped as `fetchedAt` | Today |
| `--output <dir>` | Also write the snapshot into this directory, an absolute path that must sit outside this tool directory | None; stdout only |
| `--help` | Print usage and exit | Off |

One domain per network run. Follow sitemap indexes five levels deep and read each sitemap once. With both `--domain` and `--url`, collect the named URLs and use the domain as the label.

Offline, pass every child as its own `--file`. Local indexes trigger no discovery, child fetch or HTTP request. For historical input use the date in the request or filename so `diff` compares the right dates. For a fresh fetch or a file not described as historical, omit `--date` to use today. Ask for an undated historical file’s date instead of stamping today.

### What It Requests

Network mode accepts only HTTP(S). Refuse other schemes and embedded userinfo before connecting, so no local path is fetched or credentials sent. Offline `--file` opens no connection.

Screen every caller seed, robots declaration, index child and redirect before connecting. Refuse loopback, private-range, link-local, unique-local and cloud-metadata addresses, including decimal, octal, hexadecimal and IPv4-in-IPv6 spellings and all of `64:ff9b:1::/48`. Resolve hostnames first so a public-looking name cannot reach an internal address. Name the refused address class.

Screen every `--file` before reading any. Require an absolute path resolving to a regular file outside the tool. Refuse relative, internal and unresolvable paths.

A refused caller seed stops the run before a fetch, with the cause on stderr. A refused robots or index target is recorded in `errors` and skipped. A refused redirect fails just its sitemap without sending the hop. An offline index child likewise enters `errors` while other named files parse.

Snapshots outlive the request. In every recorded URL and message drop embedded credentials and replace authorization-like query values with `redacted`. Make the request with the parameter intact so query-authorized sitemaps still read.

Allow 20 seconds per request, including each of up to five individually screened redirect hops.

An unreachable host, 404, decompression error, refused discovered sitemap or redirect, or unparseable local file goes in `errors`. Continue the walk and exit 0 with its gaps named. If nothing reads, return `count` 0 and the `N/A:` note. Usage errors, refused caller addresses or invalid `--file` paths exit 1 with stderr before fetching or reading.

### Output

Print one JSON object to stdout and exit 0 even if the walk read nothing.

Only `--output <dir>` writes `sitemap-<domain>-<fetchedAt>.json` to an absolute directory outside the tool. Replace illegal filename characters with hyphens and return the path as `file` on stdout.

## diff

Compare two dated snapshots of one site. Report URLs added or removed, changes to `lastmod`, and newly appearing path segments.

Use the computed changes to track a competitor month to month, confirm a migration, check a client’s claimed releases or find new site sections.

### Input Snapshots

Each snapshot is a JSON object. `diff` reads only these fields. `fetch` supplies them.

| Field | Required | Read for |
|-------|----------|----------|
| `urls` | Yes | The array of entries to compare; a file without it is not a snapshot |
| `urls[].loc` | Yes | The URL itself, which is the identity a comparison is made on |
| `urls[].lastmod` | No | The `changedLastmod` list |
| `urls[].segment` | No | The `newPathSegments` list, which reports first path segments not seen before |
| `domain` | No | Labeling the result, and detecting a mismatched pair |
| `fetchedAt` | No | The `previousDate` and `currentDate` the result reports |
| `truncated` | No | The `sourceIncomplete` field, when it is true |
| `errors` | No | The `sourceIncomplete` field, when it is a non-empty array |

A capped or failed fetch can exit 0 with `truncated` or `errors`. Missing URLs then look like removals against a complete snapshot. `diff` still exits 0 and reports the affected side and reason in `sourceIncomplete`.

Comparison uses `loc` alone.

- Deduplicate repeated URLs before counting totals.
- Report `changedLastmod` only when both dates exist and differ. Starting or stopping publication of dates would otherwise look like a site-wide revision.
- Without `segment`, `newPathSegments` is empty and other lists are unaffected.

### Usage

| Command | Purpose | Reads files | Writes a file |
|---------|---------|-------------|---------------|
| `node scripts/sitemap.js diff help` | Print usage and exit | No | No |
| `node scripts/sitemap.js diff --previous <path> --current <path>` | Compare the two snapshots and report what changed | Yes, both | Only with `--output` |

| Option | Effect | Default |
|--------|--------|---------|
| `--previous <path>` | The earlier snapshot, an absolute path | None; required |
| `--current <path>` | The later snapshot, an absolute path | None; required |
| `--output <path>` | Also write the result to this file, an absolute path outside this tool directory | None; stdout only |
| `--pretty` | Indent the JSON, for a diff a person will read | Off |
| `--help`, `-h` | Print usage and exit | Off |

Name the earlier and later files explicitly: reversing them silently reverses additions and removals. Absolute paths keep the result independent of the calling directory.

### Output

One JSON object on stdout, exit 0.

| Field | Carries |
|-------|---------|
| `domain` | The domain the snapshots name, the current one preferred, or null when neither carries one |
| `previousDate`, `currentDate` | Each snapshot's `fetchedAt`, or null, which is what dates the report |
| `domainMismatch` | Null when the pair agrees; otherwise both domains, marking the result as a comparison of two different sites |
| `sourceIncomplete` | Present only when a snapshot says it is partial: `side`, which is `previous`, `current`, or `both`, and for each affected side the reasons, `truncated`, `errors`, or both |
| `addedUrls` | URLs in the current snapshot and not the previous one, sorted |
| `removedUrls` | URLs in the previous snapshot and not the current one, sorted |
| `changedLastmod` | One entry per URL whose `lastmod` moved, with its `loc`, `from`, and `to`, sorted by `loc` |
| `newPathSegments` | First path segments that appear only among the added URLs, sorted |
| `counts` | `previousTotal`, `currentTotal`, `added`, `removed`, `lastmodChanged`, and `newSegments` |
| `outputPath` | Where the result was also written, or null when it was only printed |

Test for the presence of `sourceIncomplete`. A complete pair omits the key. Every other field is always present.

Lists are sorted and the clock is never read. Identical URLs and dates produce empty change lists and zero change counts, exit 0.

Only `--output` writes the stdout object to a file. Use an absolute project path outside the tool, normally `projects/<slug>/` in the person’s Wiser folder. Keep older projects in `work/` where they are.

Either input might be the wrong file, even one holding credentials. Report its path and what failed, never its bytes or the parser text.

## Troubleshooting

For unknown flags, install consent or failure, and relative or internal output paths, see `helper/RUNNING.md`.

| Message | Action |
|---------|--------|
| `Error: fetch needs --domain <host>, at least one --url <sitemap url>, or at least one --file <path>` | Pass a domain, URL or file. |
| `Error: fetch takes either network seeds (--domain / --url) or offline seeds (--file), not both` | Use only network seeds or only `--file`. |
| `Error: unknown command "<word>"` | Run `help` for `fetch` and `diff`. |
| `Error: --url <url> is not a URL this tool can resolve` | Pass an absolute URL such as `https://example.com/sitemap.xml`. |
| `Error: --url <url> uses <scheme>//` | Use HTTP or HTTPS. |
| `Error: --url <url> carries an embedded username and password` | Remove embedded credentials. Nothing sends or prints them. |
| `Error: --url <url> points at <kind>, which this tool does not fetch` | Check public routability, including the DNS answers. Local and cloud metadata addresses are refused. |
| `Error: --domain "<host>" points at <kind>, which this tool does not fetch` | Supply a public host. With `--url`, `--domain` only labels the result. |
| `Error: --file resolves inside this tool directory` | Supply an absolute project file outside the tool. |
| `Error: --file <path> could not be read` | Check that the file exists and is readable. |
| `Error: --file <path> is not a file` | Supply a regular file. |
| `Error: --date must be YYYY-MM-DD` | Use `YYYY-MM-DD` (`wiser-expert/references/conventions.md`). |
| `Error: --max must be a whole number of 1 or more` | Use a positive whole number or omit the flag. |
| `Error: --previous is required.` | Name both snapshots, earlier as `--previous`, later as `--current`. |
| `Error: --current is required.` | Supply both dated inputs. |
| `Error: --previous must be an absolute path` | Use the absolute project path. |
| `Error: could not read the previous snapshot <path>: no file at that path` | List the snapshot directory and select an existing file. |
| `Error: the current snapshot <path> is not valid JSON.` | Re-fetch a truncated or wrong file. The error never quotes its bytes. |
| `Error: the previous snapshot <path> carries no urls array` | Pass a `fetch` snapshot instead of a report or config file. |
| `Error: the current snapshot <path> has N url entries with no loc string` | Re-fetch the incomplete or hand-edited snapshot so missing locs cannot appear as removals. |
| `Error: --output names a directory that does not exist` | Create the intended parent directory or correct the path. |
| `errors` names `HTTP 404` for every candidate, `count` 0 | Check robots.txt for the actual sitemap and pass `--url`. |
| `errors` names `HTTP 403` | Save the sitemap with a browser-driving tool, then run offline with `--file`. |
| `errors` names `no response within 20000ms` | Check reachability from the helper machine before rerunning. |
| `errors` names `points at <kind>, which this tool does not fetch; skipped` | A robots declaration or index pointed inward. No request was sent there. Inspect the index before trusting the remaining snapshot. |
| `errors` names `the redirect to <url> was not followed` | The refused redirect was never sent. Pass its legitimate final address or drop that seed. |
| `errors` names `redirected more than 5 times without reaching a sitemap` | Pass the address where the redirect chain settles. |
| `errors` names `is <n> characters, past the 2048 a sitemap URL may be` | The URL exceeds the protocol’s limit. It is absent from `urls` and recorded in `errors`. Shortening it would identify a different page. Other entries are unaffected. |
| `errors` names `named by a local sitemap index; offline mode does not fetch child sitemaps` | Supply each child as a separate `--file`. |
| `count` is far below the site's real page count | If `truncated`, raise `--max` and rerun. Otherwise, if the index shows children beyond five levels, pass them with `--url` or `--file`. If the real count is unknown, deliver the snapshot without guessing a larger cap. |
| `count` 0 with the `N/A:` note on a site that has a sitemap | Check for a plain `urlset`. A namespace-prefixed or other dialect may need a different reader. |
| A `loc` in the snapshot ends in `redacted` | The parameter name indicated authorization, so the value is never recorded. |
| `domainMismatch` is populated | Rerun with the same site on both sides. The lists compare two sites. |
| A routine re-fetch reports removals in the thousands | Read `sourceIncomplete` before describing removals. If present, report a fetch gap, raise `--max` or wait for the failed sitemap, re-fetch and diff again. If absent, report computed removals. Never claim retirements with the field unread. |
| Every URL reports as added and removed | Check domains and locs. A host or protocol move changes every URL, making the earlier pair incomparable. |
| `changedLastmod` is empty on a site that plainly republished | Confirm both sides publish `lastmod`. Without both dates a revision is invisible here. |
| `newPathSegments` is empty while `addedUrls` is not | Read `addedUrls`. The snapshots lack segments or the added URLs are in existing sections. |

## Success

- `help` prints both commands to stdout and exits 0 without `node_modules/`. Each accepts `help` or `--help`, e.g. `fetch --help`.
- A readable sitemap returns one JSON object with `domain`, `fetchedAt`, `sitemaps`, `urls`, `count` and `truncated`, exit 0.
- Offline `fetch --file` returns the same shape, taking `domain` from the first `loc` host or `local`. It makes no request.
- Repeat input and `--date` produce identical bytes, sorted and deduplicated by `loc`.
- Network indexes lead to child sitemaps. Gzip is decoded and `lastmod` reduced to its date.
- Failed sitemaps enter `errors` with address and reason. Continue the walk. If none read, exit 0 with `count` 0 and the `N/A:` note.
- Loopback, private, link-local or cloud-metadata caller seeds in any spelling exit 1 naming the class, without fetching. Skip such robots, index or redirect targets into `errors` without connecting. Continue the walk.
- Relative, internal, missing or non-file `--file` paths, or mixed file/network seeds, exit 1 with stderr before other files are read.
- Readable snapshot pairs return one JSON object, exit 0, byte-identical on rerun.
- Current-only URLs enter `addedUrls`, previous-only enter `removedUrls`, dates present and changed on both sides enter `changedLastmod`, and new first segments enter `newPathSegments`.
- Missing `diff` flags or missing, invalid or non-snapshot inputs exit 1, naming the cause on stderr with empty stdout. Never quote file content.
- Refuse relative or tool-internal `diff --output` and missing parent directories before reading either snapshot.
- Partial input (`truncated` or non-empty `errors`) still yields a diff, exit 0, with side and reason in `sourceIncomplete`. Complete pairs omit the key.
- Missing required flags, bad `--date` or `--max`, and unknown options exit 1 with stderr, empty stdout and no install. `diff` never asks to install.
- Unknown options are named before any install, read or write.
- No run reads credentials. After install, `fetch` contacts only named and discovered targets. `diff` stays offline. The install alone reaches the npm registry and writes tool-local `node_modules/`, npm cache/logs and consent markers. Only the requested `--output` holds a deliverable.
