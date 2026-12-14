---
name: site-crawl
description: One JSON inventory of the URLs a bounded polite crawl can reach from one start URL
version: 0.2.0
runs: both
hosted:
  - crawl 2KiB 15s
asks:
  - crawl our website for broken internal links
  - which pages can you reach by following homepage links?
  - find redirect chains across our site
  - show which URLs the crawler skipped because of robots.txt
  - which sitemap pages did the crawl miss?
  - inventory the PDFs linked from our website
---

# site-crawl

Hosted `crawl` returns an inventory with nothing installed. `help`, local `crawl`, local sitemap comparison and inventory files use Wiser’s local helper. Without it, identify the unavailable step and the inventory or comparison it would produce. Continue independent work without inventing a result. See `helper/RUNNING.md`.

## Context

Inventory reachable pages from one start URL, robots exclusions and redirect chains, or compare against a sitemap. The walk follows links within the given bounds, one request at a time with a delay.

Reachability cannot establish whether a page should exist, ranks or is indexed. The crawl never executes JavaScript, fills forms, submits or mutates anything. HTML with no `a href` enters `renderingSuspected`. A PDF is inventoried unread with status, content type, length and `pdf: true`.

`sitemap.unreached` lists orphan candidates only. Pages beyond `--max-pages` or `--max-depth` and JavaScript-only links can be missed. If `stoppedByBound` is true or `reason` is `max-pages` or `max-depth`, raise the bound and rerun before treating a URL as an orphan. For `renderingSuspected`, use a browser-driving tool and never infer an orphan from this crawl. If `stoppedByBound` or `reason` is missing, do not call the URL an orphan.

Defaults allow one host and 250 ms between requests. Honor per-origin `robots.txt` `Disallow` for the named agent and `*` on every request, including redirect destinations. Record blocked discoveries in `robotsBlocked`. DNS screening and the connection resolve separately, so a name that changes between them can escape the screen.

The tool uses no credentials, authentication or other tools. It writes only in `--output` and refuses an existing inventory.

## Quick Start

Run these from the installed tool folder (`helper/TOOLS.md`).

```bash
node scripts/site-crawl.js help
```

```bash
node scripts/site-crawl.js crawl --start https://example.com/ --output /path/to/projects/site-audit
```

Stdout gives a summary. The full `pages` inventory is in `site-crawl-YYYY-MM-DD-example.com.json` in the named directory.

## Usage

| Command | Purpose | Writes a file |
|---------|---------|---------------|
| `node scripts/site-crawl.js help` | Print usage and exit | No |
| `node scripts/site-crawl.js crawl --start <url> --output <dir>` | Crawl from the start URL and write the inventory | Yes |

| Option | Effect | Default |
|--------|--------|---------|
| `--start <url>` | The first page. `http` or `https` only, an absolute address. A loopback, private-range, link-local, unique-local, or cloud-metadata address is refused by name before any request, hostname resolved first | None; required |
| `--output <dir>` | Directory to write the inventory into, an absolute path outside this tool directory. The file is named `site-crawl-YYYY-MM-DD-<host>.json` and is refused if it already exists | None; required |
| `--max-pages <n>` | Stop after this many fetched pages. Whole number, 1 to 2000 | 200 |
| `--max-depth <n>` | Do not fetch pages deeper than this. Start is depth 0. Whole number, 0 to 20 | 5 |
| `--delay-ms <n>` | Sleep this many milliseconds between requests. Whole number, 0 or more | 250 |
| `--include-subdomains` | Also follow hostnames that end in `.` plus the start host, and nothing else | Off; one host |
| `--sitemap <path>` | Absolute path to a sitemap `fetch` snapshot JSON outside the tool. Compared by `loc` against the pages this crawl fetched | None; `sitemap` is null |
| `--user-agent <string>` | `User-Agent` header, also the token `robots.txt` is matched against | `WiserTools-SiteCrawl/1.0 (+https://wiser.tools)` |
| `--help`, `-h` | Print usage and exit | Off |

One start per run. Walk breadth-first with one in-flight request, 15 seconds each. Screen every URL, same-host link and redirect hop before fetching. Follow up to five hops. Record an off-host hop as `redirectOffHost` without following it. Strip fragments, preserve queries and ignore non-HTTP(S) links including `mailto:`, `tel:` and `javascript:`.

Read `robots.txt` once per origin, with up to five screened redirects. Match `Disallow` for the tool’s user-agent token and `*`, including wildcard `*` and end-anchor `$`. A 404 or 410 allows all. On a 5xx, timeout or connection failure at the start origin, exit 1 with empty stdout and name the unreachable file and RFC 9309 section 2.3.1.4 (complete disallow). On another origin, record its URLs in `robotsBlocked` with reason `robots unreachable`. Read up to 2 MiB per body. Record non-HTML without parsing. Honor `X-Robots-Tag` `noindex` on every resource.

No command takes `--env`. Pass each value flag and `--include-subdomains` only once.

## Hosted crawl

Hosted `crawl` returns the full inventory including `pages` without writing files. The CLI defaults to 200 pages, depth 5, a 250 ms delay and a 2 MiB prefix per body. It prints a summary and writes the inventory. Only the helper takes `--output` or `--sitemap`. Hosted accepts neither paths nor sitemap attachments.

Hosted arguments are `start` (required URL string), `maxPages`, `maxDepth`, `delayMs` (integers), `includeSubdomains` (boolean) and `userAgent` (string). UTF-8 JSON must fit 2 KiB. Files and unknown arguments are refused.

```json
{"start":"https://example.com/","maxPages":3,"maxDepth":2,"delayMs":100}
```

`maxPages` defaults to 10 (1–10), `maxDepth` to 5 (0–20). Ten pages with 2,048-character titles fit in the tested answer. Arbitrary URLs, titles or headers can still exceed the cap, so check the whole answer. Never shorten it. A page or depth bound returns the complete bounded inventory with `stoppedByBound` and `reason`.

`delayMs` defaults to 250 (0–250). At most 47 waits of 250 ms use 11.75 seconds and leave 3.25 seconds. Slow hosts and redirect chains can exhaust the shared 15-second deadline. It covers validation, DNS, waits, requests, reads, traversal and serialization. Pending I/O shares the deadline and its abort signal.

Allow 48 request slots total, including robots, redirects and DNS. Use host Fetch and all-address DNS, at most A and AAAA per lookup, charged two slots. Cache discovery only. Re-resolve and screen every GET just before sending it with `documentor/browser-runtime/destination-core.js`. Refuse unresolved, private or reserved addresses. Record off-host page redirects without following and screen robots redirects too. Connection-time DNS rebinding remains possible as described above.

Budget 1 MiB received and 4 MiB decoded across DNS data and every body, including robots, redirects, errors, PDFs and non-HTML. Fetch may decompress first, so charge delivered bytes to both budgets. A smaller compressed `Content-Length` gives no discount and a larger declaration counts. Compressed content may reach the received cap first. Count text expansion including invalid UTF-8 replacements. Cancel a body exceeding either cap and refuse the whole invocation.

Refuse answers at 48,000 serialized characters or more and total output files over 4 MiB (this route writes zero). Request, byte, time or answer limits return a reason without a partial inventory. Refuse auto-following redirects, unreadable non-streaming bodies and embedded userinfo. Never echo the credentials.

Both routes refuse the RFC 8215 local-use NAT64 prefix `64:ff9b:1::/48`. A malformed DNS address makes an answer unresolved. The CLI lets unresolved hosts proceed to a connection failure. Hosted refuses before GET.

## Local files

Node built-ins suffice. No command checks for packages, installs dependencies or takes `--env`. Only `crawl` creates the absolute `--output` directory if needed and writes `site-crawl-YYYY-MM-DD-<host>.json` there. It refuses a destination inside the tool and an existing file, preserving the earlier inventory.

## Output

The CLI exits 0 with JSON on stdout. The summary omits `pages` and adds `file`. The file contains the full inventory.

| Field | Carries |
|-------|---------|
| `start` | The normalized `--start` URL |
| `host` | The start host |
| `fetchedAt` | When the crawl ran, in UTC |
| `bounds` | `{ maxPages, maxDepth }` as applied |
| `stoppedByBound` | True when `--max-pages` or `--max-depth` stopped the walk |
| `reason` | `max-pages`, `max-depth`, or null |
| `counts` | `fetched`, `html`, `nonHtml`, `pdf`, `redirectChains`, `non200`, `noindex`, `canonicalElsewhere`, `robotsBlocked` |
| `pages` | Each fetched URL, in the inventory file or hosted result |
| `redirectChains` | Chains longer than one hop |
| `duplicateTitles` | Title to URL list, only for titles that appear more than once |
| `noindexPages` | URLs whose robots meta, googlebot meta, or `X-Robots-Tag` contains `noindex` |
| `canonicalElsewhere` | URLs whose canonical points somewhere other than the page |
| `robotsBlocked` | URLs discovered but not fetched because of `robots.txt` |
| `errors` | `{ url, reason }` for requests that failed or hops that were refused |
| `sitemap` | Null, or `{ snapshotFile, sitemapUrls, reached, unreached }` |
| `renderingSuspected` | HTML pages that carried no `a href` at all |
| `file` | Path of the inventory file (stdout only) |

Each `pages` entry carries `url`, `finalUrl`, `status`, `redirectChain` (each hop `{ from, to, status }`), `contentType`, `contentLength`, `pdf`, `title`, `h1Count`, `hasMetaDescription`, `canonical`, `canonicalMatches`, `robotsMeta`, `xRobotsTag`, `noindex`, `lang`, `internalLinks`, `depth`, and `discoveredFrom`.

`unreached` is labeled as orphan candidates only, because a bounded crawl proves nothing beyond its bound.

## Troubleshooting

See `helper/RUNNING.md` for unknown flags and relative or internal output paths. This tool installs nothing.

| Message | Action |
|---------|--------|
| `Error: --start is required.` | Pass `--start <url>`. |
| `Error: --output is required.` | Pass `--output <absolute dir>`. |
| `Error: --start is not a valid URL` | Use an absolute HTTP(S) URL. |
| `Error: --start must be http or https` | Use HTTP(S). |
| `Error: --start <url> points at <kind>, which this tool does not fetch` | Check DNS. Loopback, private-range, link-local, unique-local and cloud-metadata starts are refused. |
| `Error: --max-pages must be a whole number` | Use an integer 1–2000. |
| `Error: --max-depth must be a whole number` | Use an integer 0–20. |
| `Error: --delay-ms must be a whole number` | Use a nonnegative integer. |
| `Error: --output file already exists` | Use another directory or remove the earlier file. The tool never overwrites. |
| `Error: robots.txt at <url> is unreachable` | A 5xx, timeout or connection failure is complete disallow (RFC 9309 section 2.3.1.4). Fix robots.txt or the host before rerunning. |
| `Error: the sitemap snapshot <path> is not valid JSON` | Supply JSON produced by sitemap `fetch`. |
| `Error: unknown command` | Run `help`. |
| `renderingSuspected` lists the home page | The served page has no `a href`. Use a browser-driving tool to see client-built links. |
| `sitemap.unreached` is long on a large site | These are orphan candidates. Raise the page or depth bound and rerun before calling them orphans. |
| A PDF appears with `pdf: true` and no title | PDFs are inventoried unread. Read the file separately if text is needed. |

## Success

- `help` exits 0 with usage on stdout without installation or configuration.
- A reachable `--start` returns one JSON summary with `file` and without `pages`, exit 0. The file contains `pages`.
- Missing `--start` or `--output`, or an unknown option, exits 1 naming the option with empty stdout before any request.
- Loopback, private-range, link-local, unique-local or cloud-metadata starts, including names resolving there, exit 1 naming the class before fetching.
- A bounded test with `--max-pages 3` sets `stoppedByBound: true` and `reason: max-pages`, records a redirect chain, noindex, a different canonical, an unread PDF, a robots block and a sitemap URL under `sitemap.unreached`.
- An existing inventory is refused and preserved.
- No install, credential read or write beyond the inventory in `--output`.
