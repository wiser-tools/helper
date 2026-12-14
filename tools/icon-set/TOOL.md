---
name: icon-set
description: Searches two pinned open-source sets, Phosphor 2.1.1 (MIT) and Health Icons 2.0.0 (CC0 icons, MIT package), and writes one icon recoloured at the caller's size as an SVG file or a fragment to place inside a drawing
version: 0.3.0
runs: both
hosted:
  - search 2KiB 15s
asks:
  - find a pictogram for a sign
  - save the selected icon as a blue SVG
  - show me outline icons that match my description
  - find an icon in the Phosphor icon set
  - export a 24 pixel icon for my toolbar
  - give me an SVG icon fragment to embed in my drawing
  - find a small symbol to put on a web page
---

# Icon set

`search` runs hosted through the Wiser connector without the helper. It returns matching icons and their licence. `get` needs Wiser's local helper to read the pinned icon packages and write an SVG file or fragment on the person's machine. `check` surveys those local packages. Without the helper, explain which local step needs it and what it would produce, point to `helper/RUNNING.md` for setup, and continue with hosted search or other independent work. Leave the requested icon file unmade.

Use icons as details, such as a sign, a glyph on a drawn screen or a pictogram. For a scene use `illustrator/illustrator`. Its People guidance in `illustrator/illustrator/drawing.md` covers which set to use. Health draws roles, ages, groups and health subjects. Phosphor covers postures and general subjects. For logos, brand marks or SVG editing, use other artwork. To rasterize an existing SVG use `documentor/render`'s `svg` command. The resulting picture can be edited with `illustrator/image`.

## Running locally

Call the helper's `run_tool` with tool `icon-set`, script `icon-set.js` and the command arguments. Shell examples below start in this tool's directory. No arguments, `help`, `--help` or `-h` print general usage. After `check`, `search` or `get`, pass one of those three help arguments alone for command usage. Help exits 0 without icon packages. Successful work prints one JSON object on stdout and exits 0. A refusal explains the cause and fix on stderr, leaves stdout empty and exits 1.

Each flag belongs to the command that declares it and occurs once. Unknown commands, unknown flags (including `--env`), missing values and stray positional arguments are refused before installation. None of the commands reads credentials or needs configuration.

**Install consent.** Local search and get read the selected package. If it is missing or incomplete, the tool describes the download and stops for consent. Install only with the person's yes under `helper/RUNNING.md` because packages and a consent record will be written on their machine. `--install` is available on all three commands. It lets the original command finish after installation. An unattended search or get can use `WISER_ALLOW_INSTALL=1`, and later runs can use recorded consent. A plain `check` always surveys, even with that consent.

An authorized install uses the lockfile to fetch **both** packages from the npm registry (about 4.7 MB compressed together) into the tool's own `node_modules`, with npm install scripts, audit and funding requests disabled. npm can write its configured cache and logs. Both sets are pinned so the drawing uses the catalog and paths checked for that version. A wrong installed name or version, or an unreadable manifest, stops a reinstall before it can replace either package. Once installed, local commands use no network. A delivered SVG loads no outside assets.

## What it writes

| What | Where |
|---|---|
| SVG file or fragment | The `--output` row under [get](#get) gives the destination and its checks. |
| Node packages | See **Install consent** under [Running locally](#running-locally) for both pinned packages, their local `node_modules/` directory, size and npm cache and log writes. The install host is `registry.npmjs.org`. |
| Install consent | Installs follow `helper/RUNNING.md`, which says what consent records. |

## check

`node scripts/icon-set.js check [--install]`

Surveys both local packages. It takes no `--set`. With `--install`, an absent or incomplete package triggers an authorized installation of both from the lockfile and a fresh survey. Without it, the survey writes nothing.

| Set | Required package and catalog | Assets probed |
|---|---|---|
| `phosphor` | `@phosphor-icons/core` 2.1.1, exported `icons` in `dist/index.mjs` | `person-simple` in all six weights. Regular uses `assets/regular/<name>.svg`, others `assets/<weight>/<name>-<weight>.svg` |
| `health` | `healthicons` 2.0.0, 690 entries in `public/icons/meta-data.json` | `people/doctor` in `filled` and `outline`. SVGs use `public/icons/svg/<weight>/<path>.svg` with original underscores and case. Only the 48px sources are offered |

The probe checks the local manifest's name, version and MIT licence declaration, catalog structure, readable MIT `LICENSE` with its copyright line, and the known assets above. An unreadable manifest or wrong package name/version is an error. A plain survey can exit 0 with packages missing or damaged. Read the states before using a set.

| JSON field | Meaning |
|---|---|
| `packages` | Separate `phosphor` and `health` objects. The top level repeats Phosphor's fields for existing callers |
| `package`, `requiredVersion` | Expected package name and exact version |
| `state`, `installed` | `ready`, `absent` or `incomplete`. Only a package that passed its probe has `installed: true` |
| `version`, `missing` | Installed version or null if absent, and an array naming missing or invalid components (empty for absent or ready) |
| `remediation` | Install guidance, present only for absent or incomplete packages |

If an authorized install fails, check Node 18 or newer, write permission and matching manifests and lockfile. A wrong version or a package still incomplete after installation needs the local package directory cleared and the pinned packages restored with consent.

## search

```bash
node scripts/icon-set.js search --query "person walking" --limit 5
node scripts/icon-set.js search --set health --query nurse --limit 5
```

Pass a nonempty `--query <words>`. Optional `--set phosphor|health` defaults to `phosphor`. Optional `--limit <n>` defaults to 20 and must be a positive safe whole number in digits. Local calls also accept `--install`. A search writes no result file.

Every query word must match, ignoring case. Each word scores its best match in this order: whole name (100), name segment (60), substring of name (40), exact other field (20), substring of another field (10). Phosphor matches `name`, `tags` and `categories`. Health matches metadata `id` as the name, plus `title`, `category` and `tags`. Name segments split on hyphens, and on underscores for Health. Health tags starting with `dhis2:` are excluded from matching and output. Scores add across words. Ties sort by name.

| JSON field | Meaning |
|---|---|
| `results` | Best matches first, empty array if none. Phosphor entries are `{name, tags, categories}`. Health entries are `{name, path, title, category, tags, weights}`, with `path` in the form `<category>/<id>` and `weights` equal to `["filled","outline"]` |
| `license` | The selected set's record line below |

## get

```bash
node scripts/icon-set.js get --name person-simple --weight fill --size 48 --color '#123abc' --output /work/person.svg
node scripts/icon-set.js get --set health --name doctor --weight outline --size 48 --output /work/doctor.svg
node scripts/icon-set.js get --name person-simple --weight duotone --size 24 --color '#223344' --accent '#ccddee' --fragment --x 30 --y 50 --class screen-glyph --output /work/fragment.svg
```

| Option | Effect |
|---|---|
| `--set <set>` | `phosphor` (default) or `health`. An unknown set is refused |
| `--name <icon>` | Required exact catalog name. An unknown name returns the three nearest by edit distance, ties by name. Six Health ids, including `diabetes`, occur in multiple categories. Pass the `path` returned by search to distinguish them |
| `--weight <weight>` | Required. Phosphor accepts `thin`, `light`, `regular`, `bold`, `fill`, `duotone`. Health accepts `filled`, `outline`. A refusal lists the selected set's weights |
| `--size <n>` | Required positive finite decimal, width and height in pixels. Numeric options take no units or exponents |
| `--output <path>` | Required absolute filename in an existing writable directory outside the tool. Resolution follows symlinks and checks directory identity, so aliases cannot write into the installed package. Broken links, unreadable parents, relative paths and occupied destinations (including hard links) are refused. Choose a free name to preserve existing work. There is no overwrite flag |
| `--color <css colour>` | Foreground, default `currentColor` for an inherited colour. Accepts a colour word, hex (3, 4, 6 or 8 digits), a colour function (rgb/rgba, hsl/hsla, hwb, lab, lch, oklab, oklch or color), or `var(--name)`. URLs and markup are refused |
| `--accent <css colour>` | Phosphor duotone only. Applies the accent to partially opaque background paths at full opacity. Omit to keep the foreground colour at the source opacity. Refused on any other weight or set |
| `--fragment` | Write a nested SVG for placement within a drawing. Off by default |
| `--x <n>`, `--y <n>` | Both required with `--fragment`, both refused without it. Finite decimal coordinates in the drawing's units |
| `--class <name>` | Optional single CSS class on the outer SVG. Use letters or underscore initially, optionally preceded by a hyphen, then letters, digits, hyphens or underscores |
| `--install` | Use the local install consent above if the package is missing |

**File.** Standalone SVGs have the requested width and height, original `viewBox`, `role="img"` and a title naming the icon. A fragment is one nested `<svg>` with `x`, `y`, the same dimensions and viewport, and `aria-hidden="true"`. It has no document wrapper or title. The viewport places the original paths without transforms. Both forms carry `data-icon="<set>:<name>:<weight>:<version>"` using the name as supplied. Source fills and strokes use the chosen colour. A `none` paint stays `none`, and Health's `fill-rule` and `clip-rule` survive.

A missing or unreadable asset, invalid viewBox, empty or malformed path, invalid opacity (outside 0–1), or unexpected element, content or attribute stops the write. Restore the pinned source if damaged. The writer admits only the known path-only formats so scripts, external references, transforms and ids cannot enter a drawing.

| JSON field | Meaning |
|---|---|
| `output` | Resolved absolute path written |
| `name`, `weight`, `size`, `fragment`, `color` | Icon and rendering options used |
| `background` | Null except for duotone. Its `color`, `opacity` (1 or `"source"`), `sourceOpacities` (distinct source values) and `note` record whether an accent was supplied |
| `license` | The selected set's record line |

## Licence

Record each placed icon with its returned `license` line. Local commands read the copyright line from the installed package. Retain the copyright and permission notice when distributing MIT material. `NOTICE.md` carries both MIT texts and the Health Icons project's CC0 statement.

- `Phosphor Icons 2.1.1, MIT License, Copyright (c) 2023 Phosphor Icons`
- `Health Icons 2.0.0: icons CC0 1.0 (healthicons.org); package MIT License, Copyright (c) 2021 Resolve to Save Lives`
