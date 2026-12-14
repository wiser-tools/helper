---
name: data
description: Parses, describes, aggregates, joins, and charts a CSV, JSON, or TSV file, and computes a percentage, difference, or rate from two numeric fields of a JSON object
version: 0.3.6
runs: both
hosted:
  - parse 8MiB 15s
  - describe 8MiB 15s
  - aggregate 8MiB 15s
  - chart 8MiB 15s
  - compute 8MiB 15s
asks:
  - join these CSV files by their shared ID
  - plot a bar chart from these two columns
  - count rows by category in my TSV
  - show the column types in this JSON export
  - calculate the percentage from these two totals
  - give me summary statistics for the selected column
---

# data

## Context

Reading a file and reasoning your way to a figure is where wrong numbers come from. Use `parse` to learn what a file holds, `describe` for whole-column statistics, `aggregate` for groups, `join` for two files with a shared key, `chart` for a quantitative plot and `compute` for arithmetic on two result fields.

Supply CSV, TSV or JSON. A workbook, PDF table or image needs an export. Cleaning and deduplicating require separate preparation. For conceptual diagrams and process maps use `illustrator/visualizer`.

## Hosted mode

`parse`, `describe`, `aggregate`, `chart` and `compute` run through the person's Wiser connection or the optional helper. `join` reads two files and needs the helper. No command needs an archive.

Each hosted call takes one file of at most 8 MiB and has 15 seconds. The same single-file core checks sizes on the command line. It refuses an answer over 48,000 serialized characters or output files totaling over 4 MiB before writing any output file. A refusal returns no partial result.

Before profiling, table commands in that core refuse more than 50,000 data rows, 2,048 columns or 250,000 row-by-column cells. Count cells as rows times the union of JSON column names, or times the delimited header width (first row width with `parse --no-header`). This bounds work even in a sparse table. Before allocating fields, a quote-aware scan also refuses any delimited record over 2,048 fields, including ragged rows.

The portable entry in `scripts/data-core.js` is `runData(input, files)`. Pass one file in the array `files` as `{ name, mediaType, bytes: Uint8Array }`. Set `input.command` to a hosted command. Choose the other keys by command.

| Command or use | Input keys |
|---|---|
| File format | `format`, `delimiter` |
| Header handling for parse | `hasHeader` (boolean) |
| Columns for describe | `columns` (array of names) or `columnsList` (comma list) |
| Groups and metrics | `groupBy` (array of names), `metrics` (array of objects with strings `column` and `function`) |
| Chart | `x`, `y`, `type`, `title`, `output` (optional, defaults to `chart.html`) |
| Calculation | `op`, `aField`, `bField`, `digits` |

The core refuses malformed file envelopes, unsupported commands and invalid argument types. A supplied delimiter must be 1 to 8 characters, including on the single-file CLI commands that use it. Calculation, JSON and field errors retain the reasons given below. A chart returns `{ answer, files }`, with the chart fields in `answer` and one HTML file with its name, media type and bytes in `files`. The other commands return their JSON answer directly. CSV parsing uses the self-contained browser build `csv-parse/browser/esm/sync`.

## Quick start

Find the installed tool and the shell that can see it in `helper/TOOLS.md`. Run these commands from the tool directory.

```sh
node scripts/data.js help
node scripts/data.js parse --file /absolute/path/to/regions.csv
```

`parse`, `describe`, `aggregate`, `join` and `compute` write nothing. `chart` writes one caller-named HTML file outside the tool directory. Its only other writes come from a package install, made only with consent and only when the packages are missing: npm installs `csv-parse` into `node_modules/` in this tool's folder from `registry.npmjs.org` and uses its configured cache (normally `~/.npm`, located with `npm config get cache`). An explicit `--install` also saves install consent, a `.wiser-consent` file in the Wiser configuration directory and, in the helper, one in the helper folder. What a person meets when running a script is in `helper/RUNNING.md`.

The compiled file includes the CSV parser. The entry uses installed packages when their versions match the lockfile and they load, otherwise it uses the compiled file. On a version mismatch, one stderr line names the package and both versions. A source copy without the compiled file asks before installing from `registry.npmjs.org`. Use `--install` on that run to consent. `compute` needs no install. The tool needs no credentials, accepts no `--env` and makes no network requests for calculations.

## Command-line conventions

Each Usage line below follows `node scripts/data.js`. Brackets mark optional arguments. For any command, `help`, `--help` or `-h` after its name prints its usage to stdout and exits 0 without reading a file or installing packages.

Use absolute input and output paths outside the tool directory. Table commands take a JSON array of objects or delimited text with a header by default. Names match header spelling and case. Omit `--format <fmt>` to detect the format from content, or force `csv`, `json` or `tsv`. Omit `--delimiter <char>` for auto-detection (comma, semicolon, tab or pipe). Give either option when the format is known or the profile reports a detection problem. The JSON-object rules for `compute` are below.

A result prints one JSON object to stdout and exits 0, even when it contains findings about unusable data. A missing required argument, bad option or unreadable path reports the cause on stderr, leaves stdout empty and exits 1. CLI usage mistakes do not start a package install. Unknown options are refused by name before any install, read or write. Parser messages omit raw input bytes.

## parse

### Usage

`parse --file <path> [--format <fmt>] [--delimiter <char>] [--no-header]`

Use this first for a file's shape. With `--no-header`, the first row is data and the columns are `column_1`, `column_2` and so on.

### Output

`columns` contains each column's `name`, `type`, `nonNullCount` and `sampleValues` (up to the first five non-null values, digit strings for numbers read from CSV). Empty, null and whitespace-only cells contribute no type. A type needs at least 80 percent agreement among non-null values.

| Type | Detection |
|---|---|
| `number` | A finite number after stripping dollar signs, commas and spaces. Tested first, so 0 and 1 are numbers. |
| `boolean` | The words true, false, yes or no, ignoring case. |
| `date` | ISO YYYY-MM-DD with optional time, or common M/D/Y or M-D-Y forms. Only the format is checked. |
| `string` | Other text, or an entirely empty column. |
| `mixed` | No type reached the threshold. |

`rowCount` counts data rows. `raggedRowCount` counts delimited rows whose width differs from the header and is zero for JSON. Short rows fill missing columns with null, long rows drop extra values and both still count as rows. `parseErrors` lists problems, including the ragged-row count. Empty, header-only or unparseable input returns no columns, both counts zero and the reason in `parseErrors`, with exit 0.

## describe

### Usage

`describe --file <path> [--columns <list> | --column <name> ...] [--format <fmt>] [--delimiter <char>]`

Omit the selection to describe every numeric column. `--columns` splits a comma list and accepts it when every split name is a header, even if another header contains a comma. An empty list or a header the list cannot represent is refused. Repeat `--column` for literal names, including a name with a comma or a leading `--`. The two selection flags cannot be combined. Delimited input needs a header. If the first row is data, use `parse --no-header` for its shape and ask for a header before describing named columns.

### Output

`columns` holds one object per described numeric column. The same 80 percent threshold as `parse` applies. Each object names the column in `name` and reports the following statistics.

| Fields | Meaning |
|---|---|
| `count`, `nullCount` | Values that parsed as numbers, and rows holding an empty or non-numeric value. Only the former enter the statistics. |
| `mean`, `median` | Arithmetic average and middle value (midpoint of the two middle values for an even count). |
| `min`, `max` | Smallest and largest numeric values. |
| `stdDev` | Population standard deviation. One value or identical values give zero. |
| `p25`, `p75` | The 25th and 75th percentiles, linearly interpolated between neighboring values. |

Statistics are rounded to four decimal places. A qualifying column with zero parsed numbers reports zero for its statistics. `totalRows` gives the number of data rows. `skippedColumns` lists present columns considered but unusable, each as `{ name, reason }`. With a selection it covers only named columns. A named non-numeric column appears there and in `errors`. A missing name appears only in `errors`, with the available names. Read `errors` even alongside valid results. It also records skipped input or a file with nothing to describe. Empty, header-only or unparseable input returns no columns, zero rows and a reason, with exit 0.

## aggregate

### Usage

`aggregate --file <path> --group-by <column> --metric <column>:<function> [--format <fmt>] [--delimiter <char>]`

Repeat `--group-by` to group by a tuple in the order given. Repeat `--metric` for more metrics. The function follows the last colon, so the column name can contain a colon. Group values compare as text. Missing values group under `null`, separately from the empty string. Groups sort on the first grouping column, with ties in first-seen order.

Use `count` on any column for the group's row count, including missing values. Use `sum`, `mean`, `median`, `min` or `max` on numeric columns (the 80 percent threshold). These use only the group's values that parse as numbers. With none, `sum` is zero and the other numeric metrics are null. `count` is the group's size whatever the column holds, so a group whose cells are all blank still counts its rows. Numeric results are rounded to four decimal places.

### Output

`groups` holds each group's `key` (grouping column names and their text values) and `values` (one field named `<column>_<function>` per metric). `groupCount` counts groups and `totalRows` counts data rows. With zero groups, read `errors` for an absent column, invalid metric for that column or unreadable content. Zero groups with empty `errors` means there were no rows to group. With groups present, `errors` records skipped input such as JSON entries that were not objects. These results exit 0. A malformed metric specification or unknown function is a usage error and exits 1.

## join

### Usage

`join --left <path> --right <path> --on <column> [--how <mode>] [--format <fmt>] [--delimiter <char>]`

Profile both sides to find the exact shared key. The format and delimiter apply to both files when supplied. Otherwise each is detected independently. Keys match as text after stringification, with missing values keyed as `null`. The default `inner` keeps matches only. Use `left` to keep unmatched left rows with null right-side fields. Multiple right matches produce one result row per match.

### Output

`columns` lists left columns first, then non-key right columns. The key appears once from the left. A colliding right column becomes `<name>_right`. The objects in `rows` use those names. `leftRows` and `rightRows` count input rows on each side. `matchedRows` counts result rows from matches and excludes unmatched left rows even when retained. `how` names the mode used and `on` the key.

Read `errors` for skipped input alongside joined rows, or for the reason a join produced no rows, such as a missing key column. These results exit 0. An unsupported mode exits 1.

## chart

### Usage

`chart --file <path> --x <column> --y <column> --output <path.html> [--type <kind>] [--title <text>] [--overwrite] [--format <fmt>] [--delimiter <char>]`

Use `bar` (default) for categories or `line` for points in file order. Each plottable row supplies one text x label and one finite numeric y value. The vertical axis starts at zero and uses a rounded upper bound. Group first when the chart needs a summary. If the intended grouping is unclear, ask before plotting. The optional title goes above the plot. Give an absolute `.html` destination outside the tool directory. Missing parent folders are created. An occupied file requires `--overwrite`.

### Output

The HTML contains inline SVG and CSS and opens offline. The JSON gives `output` (absolute path), `type`, `points` (rows plotted), `width` and `height` (CSS pixels), `skipped` (rows with non-numeric y) and `notes` (parse notes about discarded input). Success exits 0. A missing column, unparseable file, no numeric y values, bad option or occupied destination without `--overwrite` exits 1 with the cause on stderr, empty stdout and no new chart.

## compute

### Usage

`compute --file <path> --op <op> --a <field> --b <field> [--digits <n>] [--format <fmt>] [--delimiter <char>]`

Supply one JSON object, such as a saved result from `describe` or `aggregate`, or an object containing a `rows` array. Only `json` is accepted for `--format`, and `--delimiter` is accepted but unused. Name two finite numeric fields by dotted path. In an array, a numeric segment selects an index, as in `groups.0.values.revenue_sum`. A text segment selects the first object with that `name`, as in `columns.revenue.mean`.

Use `percentage` for `a / b * 100`, `difference` for `a - b`, or `rate` for `a / b`. The result is an unrounded JavaScript double unless `--digits` specifies an integer from 0 to 20 decimal places.

### Output

`op` names the operation. Both `a` and `b` carry `{ field, value }`. A finite result appears in `value`, with no `error`. For a zero divisor in a percentage or rate, `error` is `b is zero`. For overflow it is `the result is not a finite number`. Both errors omit the top-level `value` and exit 0. Invalid JSON, a top-level value other than an object, or a missing or non-numeric field exits 1 with the cause on stderr and empty stdout.

## Troubleshooting

- If numbers look too large, check for decimal commas. The parser reads commas as thousands separators. Ask for a decimal-point export.
- For a column-name error, use the available names in the message. A first row of values showing up as names means the delimited file needs a header for commands that select columns.
- For a refused size or work limit, request a smaller input or result. The refused call produced no usable partial output.

## Success

Read the JSON even on exit 0. Check the returned fields, counts and any errors or notes before using a figure. For a chart, use the caller's output file and check how many rows were plotted or skipped.
