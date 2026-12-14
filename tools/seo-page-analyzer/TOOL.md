---
name: seo-page-analyzer
description: Reports one page's on-page SEO elements from caller-supplied HTML, each element with its measurements and the checks it failed
version: 0.2.0
runs: both
hosted:
  - analyze 1MiB 15s
asks:
  - check the title length in the HTML for this page
  - how many images in this HTML are missing alt text?
  - show the heading structure of this page
  - check the canonical URL in the HTML I pasted
  - does the main heading on this page include our target keyword?
  - measure the meta description before I rewrite it
---

# seo-page-analyzer

Hosted `analyze` takes one supplied HTML file with nothing installed. Local `help` and analysis by disk path use Wiser’s local helper. Without it, identify the unavailable local step and the report it would produce. Continue independent work without making up a report. See `helper/RUNNING.md`.

## Context

Analyze one page before rewriting a title or description, checking headings, alt text or canonicals, testing a target keyword, or comparing two versions. Pair these repeatable measurements with performance data when deciding what to change.

The report describes markup and crossed thresholds. The caller judges significance, ranks findings and recommends edits. Supply the HTML yourself. The tool cannot fetch, analyze multiple pages per run or measure rankings, traffic, backlinks, competitors or content rendered only in a browser.

No authentication, credentials, network requests (even to `--page-url`) or other tools. The CLI reads one named file and writes nothing.

## What It Checks

Each group’s `issues` list names the measurement and guideline crossed.

| Group | Reports | Issues when |
|-------|---------|-------------|
| `title` | The title text and its length in characters; when several title elements exist, the first | No title element; more than one title; length above 60 or below 20; text entirely uppercase; target keyword absent |
| `metaDescription` | The description text and its length; when several description metas exist, the first | No meta description; more than one meta description; length above 160 or below 70; target keyword absent |
| `headings` | Every H1, H2, and H3 text, and the H1 count | No H1; more than one H1; no H2 on a page over 300 words; target keyword absent from every H1 |
| `content` | Word count, paragraph count, image count, images with and without alt text, keyword density | Body under 300 words; any image without a non-empty `alt`; keyword absent from the body, or density above 3 percent |
| `links` | Internal, external, and nofollow link counts | No internal links; fewer than 3 |
| `technical` | Canonical URL (first when several), robots directives, noindex and nofollow flags, viewport presence, `lang` value | Robots contains noindex or nofollow; no canonical link; more than one canonical; no viewport meta; no `lang` on the `html` element |
| `structuredData` | Every JSON-LD `@type` found with its property names | A JSON-LD block does not parse as JSON; no JSON-LD at all |
| `openGraph` | `og:title`, `og:description`, `og:image`, `og:type` | No `og:title`; no `og:image` |

For duplicate titles, description metas or canonicals, return the first and an issue naming the count, as for multiple H1s. Never silently choose one.

Thresholds are fixed conventions about search display and page content. Search platforms publish no such limits. Report a crossing as an observation, then judge its significance for this page.

Measurement details

- Count decoded characters. `&amp;` counts as one in a title.
- Match a case-insensitive substring. Density divides whole-phrase occurrences by word count. One- and two-word keywords have incomparable densities.
- Count `alt=""` as missing text even when correct for a decorative image. Leave its alt and the count alone. If the attribute is absent, keep the check and never invent text. Tell the requester when they identified an image as decorative. Keep the JSON intact and retain the group issue while any image lacks the attribute.
- Word count strips the head, scripts, styles, comments and tags. A title is measured once. A heading written by a script at runtime is absent.
- Compare each resolved link host with `--page-url` for internal/external counts. Exclude fragments, `mailto:`, `tel:` and script links from both.

## Hosted mode

`analyze` takes one HTML file up to 1 MiB, has 15 seconds, needs no archive and never fetches the URL. In `scripts/analyze-core.js`, `analyzeHtml(input, files)` takes `url`, optional `keyword`, optional valid `analyzedAt` (defaults to current UTC) and optional `command: "analyze"`. Supply exactly one `{ name, mediaType, bytes: Uint8Array }` in `files`. The result includes the sanitized page URL.

Both routes refuse the whole report for a file over 1 MiB, more than 4,096 `<` markup openers (including scripts and comments), or an answer over 48,000 serialized characters. To bound the schema walk, accept at most 10,000 JSON-LD values across valid blocks, counting every object, array and scalar, including unreported properties. Before each H1/H2/H3 text slice, cap their combined length at 4,194,304 UTF-16 code units. Malformed overlapping headings count their shared text repeatedly. Invalid file envelopes, unsupported arguments, invalid URLs or timestamps and analyses that cannot finish return a plain reason without truncation. Output files total zero bytes against the 4 MiB limit.

## Quick Start

Run these from the installed tool folder (`helper/TOOLS.md`).

```bash
node scripts/analyze.js help
```

```bash
node scripts/analyze.js analyze --html /path/to/projects/site-audit/pricing.html --page-url https://example.com/pricing --keyword "team pricing"
```

Example stdout showing two groups

```
{"url":"https://example.com/pricing","analyzedAt":"2026-07-27T00:00:00.000Z","targetKeyword":"team pricing","title":{"text":"Pricing","length":7,"containsKeyword":false,"issues":["Title is 7 characters, below the 20-character guideline.","Target keyword does not appear in the title."]},"headings":{"h1":["Pricing"],"h2":[],"h3":[],"h1Count":1,"containsKeywordInH1":false,"issues":["Target keyword does not appear in any H1."]}}
```

## Usage

| Command | Purpose | Reads a file |
|---------|---------|--------------|
| `node scripts/analyze.js help` | Print usage and exit | No |
| `node scripts/analyze.js analyze --html <path> --page-url <url>` | Report the page's on-page elements | Yes |

| Option | Effect | Default |
|--------|--------|---------|
| `--html <path>` | HTML file at an absolute path resolving outside this tool. Required by `analyze` | None; required |
| `--page-url <url>` | The http or https address this HTML came from. Parsed to separate the page's own links from links off it, and echoed in the report. Never requested | None; required |
| `--keyword "<text>"` | Target keyword to check the page against | None; every keyword field reports null |
| `--help`, `-h` | Print usage and exit | Off |

For one page, `--page-url` supplies the host needed to classify links. For a build or staging artifact, pass the address where the page will be served. If unknown, ask. Never omit it or substitute `file://`.

No command takes `--env`. Repeated value flags are refused so each input is unambiguous.

## Local files

Node built-ins suffice. No packages or system dependencies are installed. The CLI reads only the named HTML file, takes no `--env` and writes the report to stdout.

Empty or non-HTML markup produces a full report of absences, exit 0. Bad usage or unreadable input names the cause on stderr and exits 1. Never quote file bytes. Count malformed JSON-LD blocks without echoing their arbitrary contents.

## Output

A report, even one of absences, is one JSON object on stdout, exit 0.

| Field | Carries |
|-------|---------|
| `url` | The address from `--page-url`, as recorded |
| `analyzedAt` | When the analysis ran, in UTC |
| `targetKeyword` | The keyword checked against, or null |
| `title`, `metaDescription`, `headings`, `content`, `links`, `technical`, `structuredData`, `openGraph` | One object per group, with the measurements and `issues` the table above names |

Preserve page text after decoding entities and collapsing whitespace. Rewriting a canonical or `og:image` would misdescribe the page. Since reports persist in other files, strip userinfo, fragments and authorization-bearing query parameters from the caller’s `--page-url`.

`containsKeyword`, `containsKeywordInH1` and `keywordDensity` are null without a keyword or its element. False or zero means the element exists and lacks the keyword.

## Troubleshooting

See `helper/RUNNING.md` for unknown flags and invalid paths. This tool installs nothing.

| Message | Action |
|---------|--------|
| `Error: --html is required.` | Supply `--html <path>`. |
| `Error: no file at <path>` | Check the absolute file path. |
| `Error: --page-url is required.` | Supply the address. The tool cannot infer it and never requests it. |
| `Error: --page-url is not a URL` | Supply an absolute URL with its scheme. Paths and bare hosts fail. |
| `Error: --page-url must be http or https` | Even for local HTML, give its HTTP(S) address. `file://` is refused. |
| `Error: could not read <path>` | Use a readable file, not a directory. |
| Every group reports absences on a page that plainly has content | If the file contains the visible title, headings and body, deliver the report without fetching again. For a shell, analyze browser-rendered HTML. If unsure, ask before interpreting absences as rewrites. |
| A heading or title the page shows is missing from the report | Comments and script-generated headings are absent from the delivered page. |
| `imagesWithoutAlt` counts images that are decorative | Empty decorative alt counts as missing text. Keep the count and leave it empty. If the attribute is absent, retain the check and never invent text. |
| The recorded `url` is shorter than the address passed | Fragments and authorization-bearing parameters are removed so only the page identity persists. |

## Success

- `help` exits 0 with usage on stdout and needs no setup.
- Valid HTML returns one JSON report with all eight groups and exit 0. Repeat runs differ only in `analyzedAt`.
- Missing `--html`, `--page-url` or input file exits 1 with the cause on stderr and empty stdout.
- Non-HTML exits 0 with all absences and no input bytes quoted.
- Only crossed thresholds raise issues. Omit `--keyword` and all keyword fields are null.
- No credential, network, stdin or file writes.
