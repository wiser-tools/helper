---
name: tag-audit
description: One JSON report of which analytics and behavior tags a live page serves, with each tag's id where the served HTML exposes it
version: 0.2.0
runs: both
hosted:
  - audit 2MiB 15s
asks:
  - which tracking tags are installed on this page?
  - check which GA4 measurement ID this page uses
  - does this page include our Meta Pixel?
  - find the Tag Manager container on this page
  - did the redesign keep our Clarity tracking snippet?
  - compare the analytics tags on two of our pages
---

# tag-audit

Hosted `audit` checks one public page’s served HTML with nothing installed. Local `help` and an audit over the person’s network use Wiser’s local helper. Without it, name the unavailable local step and tag report. Continue independent work without inventing tag readings. See `helper/RUNNING.md`.

## Context

Check instrumentation before relying on site analytics, when figures look wrong, after a claimed tag installation, or to compare several pages.

Read analytics values through the platform’s connector. Served HTML can omit a loader injected after hydration, so a negative result needs further checking before reporting absence.

## Quick Start

Run these from the installed tool folder (`helper/TOOLS.md`).

```bash
node scripts/tag-audit.js help
```

```bash
node scripts/tag-audit.js audit --url https://example.com/pricing
```

One JSON object on stdout:

```
{"url":"https://example.com/pricing","final_url":"https://example.com/pricing","http_status":200,"method":"served-html","html_bytes":48213,"tags":{"clarity":{"label":"Microsoft Clarity","present":true,"id":"<container id>"},"...":"..."},"summary":{"present":["Microsoft Clarity","Google Analytics 4"]},"missing_note":"..."}
```

## Detected Tags

| Tag | Reported present when the HTML carries | Id captured from |
|-----|----------------------------------------|------------------|
| Microsoft Clarity | the tag script URL, or the inline queue init call | either form |
| Google Analytics 4 | the `gtag/js` script URL, or a `gtag` config call | either form |
| Google Tag Manager | the `gtm.js` script URL, or a bare container id | either form |
| Hotjar | the settings assignment, or the CDN host | the settings assignment only |
| Plausible | the script URL | not exposed by the markup |
| Meta Pixel | the pixel init call, or the events script host | the init call only |
| Segment | the CDN host, with or without the key in the path | the keyed URL only |

`present: true` records a matching tag even if the loader exposes no id. A bare Google Tag Manager id in prose or a comment also matches. Tags outside this table are untested and must not be reported missing.

## Usage

Hosted `audit` takes one field, `url`, a non-blank string up to 2,048 characters without embedded userinfo. Example input is `{"url":"https://example.com/pricing"}`. It requires public DNS resolution, follows at most five redirects in 15 seconds and reads the first 2 MiB. `body_truncated` tells whether more HTML existed. The prefix cannot establish absence in the unread part. Bad input returns `invalid_arguments`. A failed audit returns `unavailable`, as does a serialized result of 48,000 characters or more (`result_character_limit`). The CLI below has its own limits.

| Command | Purpose | Needs configuration |
|---------|---------|---------------------|
| `node scripts/tag-audit.js help` | Print usage and exit | No |
| `node scripts/tag-audit.js audit --url <url>` | Fetch the page and report its tags | No |

| Option | Effect | Default |
|--------|--------|---------|
| `--url <url>` | The page to audit; `http` or `https` only, and a bare host gains `https://` | None; required |
| `--help`, `-h` | Print usage and exit | Off |

A repeated `--url` is refused. One page per run keeps each finding attributable to its source.

No `--env` or output file. CLI results go to stdout. Only a non-blank selected `HTTPS_PROXY`, `https_proxy`, `HTTP_PROXY` or `http_proxy` needs `undici`. The install uses person or matching-copy consent, reaches the npm registry once and writes the files listed under Local installation. Later runs write nothing. Request only the named page and its redirects. Screen each of up to 20 hops before sending and record the landing address as `final_url`. The entire fetch, redirects and body share 20 seconds. The pre-install address check has 20 seconds of its own.

As in `webmaster/sitemap`, screen caller and redirect addresses for loopback, private-range, link-local, unique-local, cloud-metadata and reserved ranges, including the entire `64:ff9b:1::/48` local-use NAT64 range. Any blocked DNS answer wins. Otherwise a malformed entry makes the host unresolved. The CLI allows unresolved hosts through to report connection failure. Initial and redirect DNS share the 20-second fetch deadline.

Resolve each redirect against its answering URL with Fetch’s binary-header-to-UTF-8 repair. A missing `#` inherits the fragment. An explicit `#` clears it in the portable core, though undici 6.28.0 can inherit it. Fragments are never sent or recorded in `final_url` (`Response.url`). Refuse redirect userinfo with a named error before sending. Empty Location follows Fetch’s redirect loop and limit.

## Local installation

No configuration file or `--env`. Direct `audit` uses Node fetch without probing packages or consent. Only a proxied run imports `undici`. If the package is missing and there is no authorization, it reports what it would install and stops. The person’s yes authorizes `--install` for that run and later installs across copies and updates without asking again (`helper/RUNNING.md`). An authorized install writes packages in tool-local `node_modules/`, npm cache and logs in npm’s configured cache (default `~/.npm`), and `.wiser-consent` in the platform user-config directory (0600, directory created 0700) with a matching marker at the helper root.

## Dependencies

`help` and unproxied `audit` need only Node, with no `node_modules` or install question. Only proxied `audit` needs consent to install `undici`. Trim `HTTPS_PROXY`, `https_proxy`, `HTTP_PROXY`, `http_proxy` in order. The first non-blank wins, even with `NO_PROXY` or `no_proxy`. Only then check `node_modules/undici/package.json`. `NOTICE.md` records the MIT package and pinned version. Nothing is compiled.

## Output

One JSON object on stdout, exit 0.

| Field | Carries |
|-------|---------|
| `url` | The address actually requested, after a bare host gained a scheme |
| `final_url` | Where the request landed once redirects were followed |
| `http_status` | The status of the response that was read |
| `method` | Always `served-html`, naming the read this tool performs and its limit |
| `html_bytes` | Length of the decoded HTML in UTF-16 code units, including only the inspected prefix for a capped read |
| `body_truncated` | On a capped hosted read, true when more body bytes followed the inspected prefix. Omitted by the uncapped CLI |
| `tags` | One entry per tag in Detected Tags: its `label`, whether it is `present`, and its `id` or null |
| `summary.present` | The labels found, for a caller that wants only the short answer |
| `missing_note` | The labels not found, with the hydration caveat, or null when every tag was found |

Non-2xx responses exit 1 naming the status. Reporting on an error page could falsely mark all seven tags absent.

## Troubleshooting

For unknown flags or a failed or unauthorized install, see `helper/RUNNING.md`. This command takes no output path.

| Message | Action |
|---------|--------|
| `Error: --url is required.` | Pass `--url <url>`. |
| `Error: --url is not a valid URL` | Check quoting and spelling, e.g. `https://example.com/pricing`. |
| `Error: --url must be http or https` | Use HTTP(S). The tool never reads a local path. |
| `Error: --url <url> points at an address that is not routable on the public internet, which this tool does not fetch.` | Supply a public page. Reserved ranges include all `64:ff9b:1::/48`. |
| `Error: the redirect to <url> was not followed: it points at <reason>, which this tool does not fetch.` | Use a page whose redirects remain public. The refused hop receives no request. |
| `Error: the redirect to <url> was not followed: it uses <scheme>//, and this tool fetches http and https web pages only.` | Supply an HTTP(S) redirect destination. |
| `Error: the redirect to <url> was not followed: it carries an embedded username or password, and this tool sends no credentials.` | Use a public redirect with no userinfo. No credentials are sent. |
| `Error: could not fetch <url>: no response within 20 seconds` | Check reachability from this machine before retrying. |
| `Error: could not fetch <url>: the request did not complete` | Check the address, DNS, TLS and network path. |
| `Error: <url> returned HTTP <status>` | Fix the URL or access path. A 403 or 429 usually refuses non-browser clients. Use a browser-driving tool. If another access path exists, fix it and rerun. Without one, do not rerun on the same URL. |
| `Error: unknown command` | Run `help`. |
| Every tag reports `present: false` on a site known to be instrumented | A loader may appear only after hydration. Confirm in a real browser before reporting missing tags. |
| A tag reports `present: true` with `id: null` | A loader can expose no id. Read it from the platform’s console if needed. |

## Success

- `help` prints usage to stdout and exits 0 on a copy with nothing installed and nothing configured.
- `audit` against a page that serves exits 0 with one parseable JSON object on stdout.
- `audit` with `--url` omitted exits 1 naming the missing option, stdout empty.
- A scheme other than http or https is refused before any network call is made.
- A page whose served HTML carries a covered loader reports that tag `present`, and reports its id when the markup exposes one.
- No credential is read, and after packages are installed no run writes a file or contacts a host other than the one the URL names and its redirect targets.
