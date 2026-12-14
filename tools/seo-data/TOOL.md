---
name: seo-data
description: Consolidates Search Console and Analytics results for one site and date range into one audit dataset, and turns Search Console query rows into a keyword report of top performers, opportunities, trends, cannibalization, and target-keyword standings
version: 0.3.0
runs: both
hosted:
  - audit 2MiB 15s
  - keywords 2MiB 15s
  - previous-window 2MiB 15s
asks:
  - combine my Search Console and Analytics exports
  - which queries gained clicks compared with last month?
  - find keywords getting impressions but few clicks in my export
  - do two of our pages compete for the same query?
  - show where our target keywords rank in these search reports
  - calculate the previous date range for my search report
---

# seo-data

Run `audit`, `keywords` and `previous-window` on Wiser’s service with nothing installed. See Hosted for inputs and limits. Local `help` and commands that read or write disk paths use Wiser’s helper. If it is missing, say which local step needs it and which result is unavailable. Continue independent work without inventing that result. See `helper/RUNNING.md`.

## Context

Use the command that computes the figure from the supplied rows. `audit` combines one site’s search and traffic reports. `keywords` ranks, compares and groups its queries.

The tool never fetches data, authenticates or reads credentials. The caller supplies exports and judges findings and priorities. Each cannibalization warning uses a fixed position heuristic. For on-page markup use `webmaster/seo-page-analyzer`. Neither audit source measures backlinks or competitors.

`audit` refuses a partial Search Console or Analytics bundle so missing reports cannot become zeros. `keywords` accepts optional page, earlier-window and target rows. `previous-window` computes the comparison dates. Only `keywords` and `previous-window` take a disk output.

## Quick Start

Run these from the installed tool folder (`helper/TOOLS.md`).

```bash
node scripts/seo-data.js help
```

Each command takes `help` or `--help`, for example `node scripts/seo-data.js audit help`.

```bash
node scripts/seo-data.js previous-window --start 2026-06-01 --end 2026-06-28
```

```
{"window":{"start":"2026-06-01","end":"2026-06-28"},"previousWindow":{"start":"2026-05-04","end":"2026-05-31"}}
```

```bash
node scripts/seo-data.js audit --input /path/to/projects/site-audit/audit-input.json
```

The audit prints one JSON dataset.

```bash
node scripts/seo-data.js keywords \
  --queries /path/to/projects/site-audit/queries.json \
  --previous-queries /path/to/projects/site-audit/queries-previous.json \
  --start 2026-06-01 --end 2026-06-28
```

## Local files

Node built-ins cover every command. Nothing probes or installs packages. `audit` reads one named file and writes nothing. With `--output`, `keywords` and `previous-window` create the named directory if needed and write `seo-keywords-YYYY-MM-DD.json` there. The absolute directory must resolve outside this tool. Both commands use the same filename and can replace it.

No command takes `--env`. Repeated value flags are refused so a later value cannot silently replace the first.

## audit

Combine totals, top queries, joined pages, submitted sitemaps, daily organic traffic and target-keyword status.

Use one bundle for the engagement’s seven exports, for a comparable dataset each period or to check named targets.

Invalid bundles exit 1. The error identifies the section, metric or row so a missing report or reshaped row cannot look like zero. Errors never quote a row or the JSON parser’s message, which can contain file bytes.

### Input Bundle

Pass one JSON object. Give Search Console bare arrays and keep the API’s Analytics headers.

```
{
  "site": "https://example.com/",
  "dateRange": { "start": "YYYY-MM-DD", "end": "YYYY-MM-DD" },
  "searchConsole": {
    "topQueries": [ { "keys": ["<query>"], "clicks": 0, "impressions": 0, "ctr": 0, "position": 0 } ],
    "topPages":   [ { "keys": ["<page url>"], "clicks": 0, "impressions": 0, "ctr": 0, "position": 0 } ],
    "sitemaps":   [ { "path": "<sitemap url>", "isPending": false } ]
  },
  "analytics": {
    "trafficOverview":     { "metricHeaders": [], "rows": [] },
    "acquisitionChannels": { "dimensionHeaders": [], "metricHeaders": [], "rows": [] },
    "topPages":            { "dimensionHeaders": [], "metricHeaders": [], "rows": [] },
    "organicTraffic":      { "dimensionHeaders": [], "metricHeaders": [], "rows": [] }
  },
  "targetKeywords": ["<keyword>"]
}
```

Every section is required except `targetKeywords`. A fetched Search Console section that returned nothing is an empty array. A fetched Analytics report with no rows retains its headers.

Look up dimensions and metrics by header name. Extra metrics are fine. A missing named header is an error, never a zero.

| Section | Dimension | Metrics |
|---------|-----------|---------|
| `trafficOverview` | none | `totalUsers`, `sessions`, `screenPageViews`, `engagementRate`, `bounceRate` |
| `acquisitionChannels` | `sessionDefaultChannelGroup` | `totalUsers` |
| `topPages` | `pagePath` | `screenPageViews`, `engagementRate` |
| `organicTraffic` | `date` | `totalUsers`, `sessions`, `screenPageViews` |

For each header, supply a `{ "value": "<string>" }` cell in header order in `metricValues` and, where applicable, `dimensionValues`. Missing cells are refused rather than counted as zeros.

Search rows carry `keys` (query or page address first), `clicks`, `impressions`, `ctr` and `position`.

### Usage

| Command | Purpose | Reads a file |
|---------|---------|--------------|
| `node scripts/seo-data.js audit help` | Print usage and exit | No |
| `node scripts/seo-data.js audit --input <path>` | Read the bundle and print the audit dataset | Yes |

| Option | Effect | Default |
|--------|--------|---------|
| `--input <path>` | The audit input bundle, an absolute path resolving outside this tool. Required by `audit` | None; required |
| `--help`, `-h` | Print usage and exit | Off |

Run once per site and date range so every figure can be traced to its bundle.

### Output

One JSON object on stdout, exit 0.

| Field | Carries |
|-------|---------|
| `site`, `dateRange` | Echoed from the bundle, so the dataset says what it describes |
| `searchPerformance` | `queries`, then `clicks`, `impressions`, `ctr`, and `averagePosition` across those queries |
| `trafficSummary` | `users`, `sessions`, `pageViews`, `engagementRate`, `bounceRate`, `organicSearchUsers`, and `organicSearchShare` |
| `topQueries` | One entry per supplied query row: `query`, `clicks`, `impressions`, `ctr`, `position` |
| `topPages` | One entry per supplied page row, with `analyticsPageViews` and `analyticsEngagementRate` added where the join found a match |
| `sitemaps` | `count` of submitted sitemaps and how many are `pending` |
| `organicTrend` | One entry per day in the organic report: `date`, `users`, `sessions`, `pageViews` |
| `targetKeywords` | One entry per keyword supplied, or `null` when the bundle named none |
| `duplicatesDropped` | How many later rows first-wins left unused: `searchQueries` (case-insensitive query string, for target-keyword status) and `analyticsPagePaths` (analytics `pagePath`, for the page join). Each is 0 when that report listed no repeats |

`searchPerformance` totals every supplied query row, including duplicates, as does `topQueries`. `queries` counts those rows. `averagePosition` weights position by impressions. Disclose a row-limited fetch. If its limit is unknown, describe the totals as covering the supplied rows. For target status only, the first query row wins and `duplicatesDropped.searchQueries` counts later matches.

Join each search URL’s path to the Analytics page path, ignoring the query string. Both an unparseable URL and an unmatched path retain search metrics and omit Analytics fields.

The sources return their strongest rows first. For repeated queries (target status) and repeated Analytics paths (page join), use the first row. `duplicatesDropped` counts later rows separately for each lookup.

`targetKeywords` assigns `not_ranking` when absent from supplied rows, `low_impressions` below ten impressions and `ranking` otherwise. A row limit can hide a ranking keyword. A complete fetch establishes absence from those rows. If completeness is unknown, give both possibilities and never claim the site does not rank.

A sitemap list cannot establish how many pages are indexed or have errors. That takes per-URL inspection.

## keywords

Report clicks, near-page-one opportunities, movement against an earlier window, competing pages and named targets.

Use after a Search Console pull to find positions 5–20, rising or falling queries, two pages competing for one query, or rankings for the business’s target list.

Report the limits of the evidence. The tool cannot detect truncated pulls, verify the earlier rows’ dates or judge whether traffic supports conclusions. Omit the earlier-window caveat when no such rows were supplied (`growing` and `declining` are null). Add no finding absent from the JSON.

Bad usage, unreadable input or malformed rows exit 1 with stderr and empty stdout. A wrong row shape would corrupt the report. Errors identify its file and index without exposing customer queries.

### Inputs

Use absolute paths. Each row file is the Search Console response or its rows array, with API fields `keys`, `clicks`, `impressions`, `ctr`, `position`.

| Input | Dimensions | Feeds | Required |
|-------|------------|-------|----------|
| `--queries` | `["query"]`, over the reporting window | Query count, top performers, opportunities, and the current side of every trend | Yes |
| `--query-pages` | `["query","page"]`, over the same window | Cannibalization, and the page column of target tracking | No |
| `--previous-queries` | `["query"]`, over the earlier window | Growing and declining | No |
| `--targets` | Plain text, one keyword per line | Target tracking | No |

Wrong key counts are refused because the second dimension changes the result. In target text ignore blank lines and `#` headings, strip `-` or `*` bullets and read one keyword per remaining line.

Missing input yields `null`. An empty list means the input arrived but no rows qualified.

### Thresholds

Apply `--min-impressions` (10 by default) before query counts, performers, opportunities and trends. A quiet or busy site does not justify changing the floor.

| Section | Kept when | Ordered by | Capped at |
|---------|-----------|------------|-----------|
| `topPerformers` | Any query above the floor | Clicks, descending | 25 |
| `opportunities` | Position 5 to 20 inclusive, and at least 50 impressions | Impressions, descending | 20 |
| `growing` and `declining` | The query drew at least 3 clicks in the earlier window and moved at least 20 percent | Percent change, largest move first | 15 each |
| `cannibalization` | Two or more pages hold at least 10 impressions each for one query, and those pages total at least 50 impressions | Total impressions for the query, descending | 10 |
| `targetTracking` | Every keyword in the file, matched case-insensitively | The order they appear in the file | None |

Cannibalization uses unfiltered page rows because impressions can split across pages. Target tracking uses unfiltered query rows because a named keyword below the floor still matters.

No trend for a missing baseline or fewer than 3 earlier clicks. One click becoming two would otherwise appear as a 100 percent rise.

### Usage

| Command | Purpose | Reads a file |
|---------|---------|--------------|
| `node scripts/seo-data.js keywords help` | Print usage and exit | No |
| `node scripts/seo-data.js keywords --queries <path> --start <d> --end <d>` | Build the keyword report from the row files supplied | Yes |

| Option | Effect | Default |
|--------|--------|---------|
| `--queries <path>` | Query rows for the reporting window. Required by `keywords` | None; required |
| `--query-pages <path>` | Query-and-page rows for the same window | None; cannibalization and the target page column report `null` |
| `--previous-queries <path>` | Query rows for the earlier window | None; growing and declining report `null` |
| `--targets <path>` | Target keywords, one per line | None; target tracking reports `null` |
| `--start <YYYY-MM-DD>` | First day of the reporting window. Required | None; required |
| `--end <YYYY-MM-DD>` | Last day of the reporting window. Required | None; required |
| `--min-impressions <n>` | The impression floor, a finite number of zero or more | 10 |
| `--site <url>` | A label echoed into the report as `site`; no computation reads it | `null` |
| `--output <dir>` | Also write the result to a file in this directory, an absolute path that must sit outside this tool directory | None; stdout only |
| `--help`, `-h` | Print usage and exit | Off |

Rows carry no dates. The caller supplies `dateRange`, which alone determines `previousDateRange`.

### Output

One JSON object on stdout, exit 0.

| Field | Carries |
|-------|---------|
| `site` | The `--site` label, or `null` |
| `dateRange` | The reporting window, as given |
| `previousDateRange` | The earlier window the trends assume, or `null` when no earlier rows were supplied |
| `minImpressions` | The floor this run applied |
| `totalQueries` | How many query rows cleared the floor |
| `topPerformers` | Up to 25 entries, each with `query`, `clicks`, `impressions`, `ctr`, `position` |
| `opportunities` | Up to 20 entries, each with `query`, `impressions`, `currentPosition`, `ctr`, and a `reason` naming the position band it fell in |
| `growing`, `declining` | Up to 15 entries each, with `query`, `currentClicks`, `previousClicks`, `changePercent`, `currentPosition`; `null` without earlier rows |
| `cannibalization` | Up to 10 warnings, each with `query`, its competing `pages` ordered by impressions, and a `recommendation`; `null` without query-and-page rows |
| `targetTracking` | One entry per target keyword, with `found`, `position`, `clicks`, `impressions`, and the `page` ranking for it; `null` without a target file |
| `file` | Present only when `--output` was given: where the result was also written, as `seo-keywords-YYYY-MM-DD.json` in that directory |

`ctr` is an unrounded fraction and `position` an unrounded average rank. Target `page` is the first listed (strongest) matching page, or `null` without query-and-page rows or a ranking.

Only `--output <dir>` writes `seo-keywords-YYYY-MM-DD.json`. The directory must resolve outside the tool.

## previous-window

Return an equally long window ending the day before the reporting window.

For 2026-06-01 through 2026-06-28, fetch 2026-05-04 through 2026-05-31. `keywords` echoes it as `previousDateRange`. Rows carry no dates. Pass `--previous-queries` only for a confirmed fetch of the printed window, otherwise leave both trends null.

### Usage

| Command | Purpose | Reads a file |
|---------|---------|--------------|
| `node scripts/seo-data.js previous-window help` | Print usage and exit | No |
| `node scripts/seo-data.js previous-window --start <d> --end <d>` | Print the earlier window the trend comparison expects | No |

| Option | Effect | Default |
|--------|--------|---------|
| `--start <YYYY-MM-DD>` | First day of the reporting window. Required | None; required |
| `--end <YYYY-MM-DD>` | Last day of the reporting window. Required | None; required |
| `--output <dir>` | Also write the result to a file in this directory, an absolute path that must sit outside this tool directory | None; stdout only |
| `--help`, `-h` | Print usage and exit | Off |

Accepts the `keywords` flag set. Only `--start`, `--end` and `--output` affect this command.

### Output

One JSON object on stdout, exit 0.

| Field | Carries |
|-------|---------|
| `window` | The reporting window, as given |
| `previousWindow` | The earlier window of the same length, ending the day before `--start` |
| `file` | Present only when `--output` was given: where the result was also written, as `seo-keywords-YYYY-MM-DD.json` in that directory |

## Troubleshooting

For unknown flags and relative or internal output paths see `helper/RUNNING.md`. This tool installs nothing.

| Message | Action |
|---------|--------|
| `Error: --input is required.` | Pass the absolute bundle path with `--input`. |
| `Error: --queries is required` | Pass a query row file with `--queries`. |
| `Error: --start is required` | Both dated commands need `--start` and `--end`. |
| `Error: --start must be a date in YYYY-MM-DD form` | Use `YYYY-MM-DD` (`wiser-expert/references/conventions.md`). |
| `Error: --end (...) falls before --start (...)` | Swap the dates. |
| `Error: the path for ... must be absolute` | Use an absolute path independent of the caller’s directory. |
| `Error: no file at <path>` | Check the absolute file path. |
| `Error: <path> is not JSON.` | Pass the bundle. The error never quotes file bytes. |
| `Error: <path> is JSON but not an audit input bundle.` | Wrap the sections in one object (Input Bundle). |
| `Error: <section> is missing from the input bundle.` | Fetch the section. Keep empty search arrays and empty Analytics reports with headers. |
| `Error: <section> carries no "<name>" metric.` or `carries no "<name>" dimension.` | Re-fetch with the named dimension or metric. |
| `Error: <section> carries no metricHeaders array.` or `no dimensionHeaders array.` | Pass the complete API report with headers. |
| `Error: <section> row N has no keys array.` | Pass the original search rows. |
| `Error: <section> row N is not a report row.`, `row N has no metricValues array.`, `no dimensionValues array.`, or `entry N carries no value field.` | Pass unflattened reporting rows. Errors never quote them. |
| `Error: <path> is not valid JSON` | Re-fetch the complete API response. Inspect the file directly because the error never quotes it. |
| `Error: <path> holds neither an array of rows nor an object with a "rows" array` | Pass the response or its rows array. |
| `Error: <path> row N does not carry 1 key` | Send query-and-page rows to `--query-pages`. Use `["query"]` for queries. |
| `Error: <path> row N does not carry 2 keys` | Re-fetch with `["query","page"]`. |
| `Error: <path> row N is missing a numeric "clicks"` | Pass unchanged API rows. |
| `Error: <path> holds no keywords` | Supply one keyword per line beyond headings and blanks. |
| `topPages` entries carry no analytics fields | Confirm both reports cover the same property and host. The join uses only paths. Check path prefixes and URL parsing. If fields are still absent, deliver the row without inventing figures. |
| `organicSearchShare` is 0 with organic traffic in the trend | Check `sessionDefaultChannelGroup`. A custom grouping can lack `Organic Search`. |
| A target keyword reads `not_ranking` on a page known to rank | For a limited fetch raise the row limit and rerun. For a complete one the status stands. If unknown, state both possibilities without claiming the site does not rank. |
| `cannibalization` is `null` when pages plainly compete | Supply `["query","page"]` rows. |
| `growing` and `declining` are both empty | No query cleared 3 earlier clicks and a 20 percent move. Widen a short or low-traffic window. |
| `opportunities` is empty on a site with traffic | Read `topPerformers`. No query met positions 5–20 and 50 impressions. |
| A target keyword reports `found: false` while the site ranks for it | Check spelling against `topPerformers`. Rare queries anonymized by Search Console cannot be recovered. |

## Success

- `help` lists all three commands on stdout and exits 0 without setup. Each takes `help` or `--help`, e.g. `audit --help`.
- A complete `audit` exits 0 with one JSON object. `duplicatesDropped.searchQueries` and `duplicatesDropped.analyticsPagePaths` count repeats, zero when absent.
- Missing `--input` or file exits 1 with stderr and empty stdout.
- Missing sections, dimensions, metrics or malformed reporting rows exit 1 naming the problem and return no partial dataset.
- `previous-window` exits 0 with an equally long window ending one day before `--start`.
- With only query rows, `keywords` exits 0 with `topPerformers`, `opportunities` and null for missing inputs.
- With all four inputs, each section contains only rows meeting its thresholds.
- Missing `--queries`, an absent file or wrong row dimensions exit 1 with stderr and empty stdout.
- Malformed JSON and invalid rows are refused without quoting input.
- Compute every number from supplied rows. Never estimate, import a figure or fill a missing report or field.
- No credential reads, network requests or file writes apart from the requested `--output`.

## Hosted

`seoData(input, files)` in `scripts/seo-core.js` runs `audit`, `keywords`, and `previous-window` without Node modules, disk or network. Arguments use command-line flag names without `--`, plus `command`. Send at most one `{ name, mediaType, bytes }` containing a JSON export or a ZIP of exports. `audit` selects `input` (defaults to the only entry or `audit-input.json`); `keywords` selects `queries`, `query-pages`, `previous-queries`, and `targets` by ZIP-relative path. With one export, `queries` defaults to that file's name. `previous-window` needs no file. `output: true` returns `{ answer, files: [{ name, mediaType, bytes }] }` with pretty JSON as `seo-keywords-YYYY-MM-DD.json` (`application/json`), including for hosted `audit`. Input `bytes` must be a `Uint8Array`. Absolute disk destinations stay on the command line.

The CLI reads UTF-8 BOMs in JSON exports (common on Windows). For ZIPs use `keywords --archive /absolute/exports.zip --queries queries.json` with optional entry-name flags. `audit --input` accepts a ZIP with one bundle or `audit-input.json`. Plain CLI files are read directly without walking directories and may produce reports beyond the hosted cap. The following limits apply to hosted and CLI ZIP calls.

One supplied file or ZIP and the serialized arguments are each capped at 2 MiB. ZIPs accept stored or deflated entries, at most 1,000, and at most 8 MiB expanded total. Absolute paths, `..` components, duplicate names, symlinks, encryption, unsupported compression, split/ZIP64 archives, bad headers and CRCs are refused. Missing named entries and invalid exports are refused.

Before `JSON.parse`, a linear scan counts each array and recognizes escaped property names. `checkAnswerListSize` refuses audit lists whose minimum serialized length reaches 48,000 characters. Cap each keyword input (current, previous, query-and-page) at 10,000 rows before parsing to bound joins for 25 performers, 20 opportunities and 15 trends per direction. Other arrays allow 10,000 elements. Across selected inputs, including ignored fields, allow 100,000 values, 64 nesting levels and 2,097,152 quoted source characters including keys and escapes. These checks bound parser memory even for two-byte strings.

Read target lines incrementally and check audit and target sizes before mapping. Check the same 48,000-character minimum before copying a warning’s page list. Construct only the ten selected warnings. Keep at most 15 trends per direction and index previous rows without an intermediate array. Check the completed answer before serialization. Refuse files over 4 MiB and oversized answers whole. The hosted and CLI ZIP routes enforce these limits. Plain CLI files retain local limits. No computation requires the helper.
