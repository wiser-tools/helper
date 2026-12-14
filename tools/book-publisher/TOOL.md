---
name: book-publisher
description: Builds a typeset print interior, a structurally checked PDF/X variant, and an EPUB from ordered Markdown chapters and a YAML config
version: 0.2.0
runs: local
asks:
  - compile my Markdown chapters into a typeset PDF
  - generate a reflowable EPUB from these chapter files
  - check the book configuration for missing edition settings
  - build the print interior with its index markers
  - build a PDF X print file from these Markdown chapters
  - check which typesetting tools are installed for this book build
---

# Book Publisher

Book Publisher runs through Wiser’s local helper. It merges ordered Markdown chapters into a typeset print interior, a structurally checked PDF/X variant and a reflowable EPUB 3, with an optional index. It reads local files, needs no credentials and takes no `--env`. Editorial choices stay with the caller. For short documents or slides, use a document or presentation renderer.

Without the helper, the app can review the manuscript, configuration and production choices. Tell the person which command needs Wiser’s local helper and what it would have produced (a scaffold, a dependency survey, validation or edition files). Make nothing in its place and continue work independent of that command. Helper setup is in `helper/RUNNING.md`.

## Dependencies

System dependencies are once per machine. For a first run or a missing runtime, follow [setup](SETUP.md). Check the tools for the requested format.

| Dependency | Needed for | Presence check |
|------------|------------|----------------|
| Node 22.13 or newer and npm | Every command; `pdfjs-dist` 6 requires this Node minimum | `node --version` reports at least 22.13.0 |
| EPUBCheck (optional) | Validate the finished EPUB, when installed; fatal/error messages fail the build, warnings are reported | `epubcheck --version` |
| pandoc | Every build, including EPUB-only | `pandoc --version` |
| pdflatex | Print typesetting | `pdflatex --version` |
| kpsewhich | `check --config` when `output.print` is set | `kpsewhich --version` |
| TeX packages and font files | Print template and configured features | `kpsewhich <filename>` returns a path for each required file, listed below |
| makeindex | Print indexing with `index.enabled: true`, except under `--draft` | `printf '' \| makeindex -q` exits 0 |
| Ghostscript | Print conversion and page counting | `gs --version` |

For print, run `check --config` before typesetting. It checks the files below with `kpsewhich <filename>` and fails with each missing name and its lookup command. Package names in the table denote `.sty` files unless an extension is shown.

| Print setting | Required files |
|---|---|
| Every print config | `book.cls`, `t1enc.def`, `utf8.def`, `english.ldf`. Packages: geometry, fontenc, ulem, microtype, inputenc, babel, amssymb, xcolor, graphicx, float, placeins, caption, longtable, booktabs, array, calc, enumitem, needspace, fancyhdr, titlesec, setspace, csquotes, listings, fancyvrb, makeidx, eso-pic, tikz, url, hyperref. |
| Thumb-tab face | `T1SourceSansPro-TLF.fd`, `SourceSansPro-Bold-tlf-t1.tfm`, `SourceSansPro-Bold.pfb`, `a_emkxm5.enc`, used directly. |
| `typography.font_family` | Exact `libertinus`: libertinus.sty, libertinus-type1.sty, newtxmath.sty, iftex.sty, ifxetex.sty, ifluatex.sty, xkeyval.sty, textcomp.sty, fontaxes.sty, amsmath.sty, ifthen.sty, etoolbox.sty, centernot.sty and `binhex.tex` under pdflatex. Exact `source-serif`: sourceserifpro.sty. Otherwise lmodern.sty (Latin Modern), including an omitted or unrecognized family. |
| `typography.quote_font: sans` | sourcesanspro.sty, `ly1enc.def` (also with T1 output), `ot1enc.def`, ifxetex.sty, ifluatex.sty, xkeyval.sty and mweights.sty if the LaTeX kernel lacks it. Also `SourceSansPro-{Regular,It,BoldIt}-tlf-t1.tfm` and `SourceSansPro-{Regular,It,BoldIt}.pfb`. |
| `typography.url_font: sans` | The Regular, Italic and Bold Italic files in both Source Sans Pro patterns above, used directly via T1. URL wrapping uses url via hyperref with ragged line ends and a URL-only microtype context without protrusion. It adds no package. |
| Nonempty `boxes` | mdframed.sty, its default renderer `md-frame-0.mdf`, kvoptions, xparse, etoolbox.sty, zref-abspage, zref-base, color, keyval, ltxcmds, kvsetkeys, infwarerr, kvdefinekeys, pdftexcmds, etexcmds, auxhook, expl3. |
| `contents.enabled: true` or `openings.right_hand` other than `false` | etoolbox.sty to remove titlesec’s chapter before-skip while keeping the contents locator on the heading. |

If required packages are missing, the tool asks once per person for install consent. You'll only be asked once: your yes also covers anything else Wiser needs to download later, including after updates. On consent, repeat the command with `--install` (`WISER_ALLOW_INSTALL=1` when unattended). The tool runs `npm ci` from its pinned lockfile, fetching `yaml` and `pdfjs-dist` from the npm registry and completing the command in that invocation. Run no package install by hand.

Print conversion uses the first existing local CMYK ICC profile, in order:

1. `/System/Library/ColorSync/Profiles/Generic CMYK Profile.icc`
2. `/System/Library/ColorSync/Profiles/USWebCoatedSWOP.icc`
3. `/usr/share/color/icc/ghostscript/default_cmyk.icc`
4. `/usr/share/ghostscript/iccprofiles/default_cmyk.icc`
5. `/usr/local/share/ghostscript/iccprofiles/default_cmyk.icc`
6. `/opt/homebrew/share/ghostscript/iccprofiles/default_cmyk.icc`

If none exists, conversion fails and names the missing profiles. The same profile governs conversion and is embedded in the OutputIntent. Ghostscript must exit 0 even if a complete PDF exists. The six structural checks under **Writes and output** run locally without a PDF/X preflight dependency.

## Input contract

The person chooses the location. If unspecified, recommend `projects/<slug>/` in their Wiser folder (`wiser-expert/references/user-root.md`). Keep an existing book where it is, including an older `work/` location.

A project has `book-config.yaml`, `AGENTS.md`, numbered Markdown in `chapters/` and local assets in `assets/`. Resolve asset links from their chapter (for example ../assets/figure.png) and find the book’s `AGENTS.md` in the parent of `source.chapters`, even for a nested config.

Apply `source.exclude` by exact filename before checking names. `validate`, `check --config` and every `build` use the same case-insensitive grammar `^(\d+)([a-z]*)(?:[-_ ].+)?\.md$`. Merge in leading-number then filename order, for example `01-introduction.md` and `02a-example.md`. Invalid names and duplicate numeric order keys with the same case-insensitive suffix (`01a` and `1A`) fail with the filename before typesetting. `validate` checks config and manuscript structure without typesetting. Editorial quality and print conformance need separate judgment.

### Book project instructions

Keep this book’s completion condition, production requirements, manuscript changes and layout table in its `AGENTS.md`. Keep shared book rules here and build settings in YAML. Do not duplicate either in the project’s instructions except for the title as a heading. The project’s frontmatter omits `root:` and `type:`. The scaffold’s `book:` key identifies the template. Validation requires a filled `## Standing` for these projects. Its initial value is `Awaiting its owner.` Other books need readable instructions. Validation reports whether Standing was found and accepts its absence there.

Above the folder the person opened or attached in the app, which in a command-line tool is the folder it started in, every lookup this page describes gives way to this one: check each folder on the straight path up only for a file named `WISER.md`, without listing or searching it, not even the folder just above, and stop at the first one found, checking no folder above it. From that root, open only the shared files and folder its `WISER.md` names, each directly by its name, a missing one being simply missing: `memory/about.md`, `memory/voice.md`, `memory/design.md`, `memory/competitors.md`, and `memory/templates/`, inside which you may list and read. Read nothing else above the opened folder, whatever this page or the root's own files say elsewhere: list no other folder there, not even `memory/`, and read or check no other file, the root's `AGENTS.md` included, in the root, its other folders or any neighbouring folder. If no `WISER.md` turns up on the way up, the work is outside any root, as when nothing is attached. For the book’s voice, use the nearest `memory/voice.md` from the file’s folder up to the folder holding `WISER.md` (`wiser-expert/references/user-root.md`). The project may select another root by path for its voice (`ghost-writer/content-author/SKILL.md`, Inputs). Use that root’s voice for the piece. The book keeps its folder and owning root. If the voice file is missing, say so and never invent its contents.

### Configuration

Pass an absolute `--config` path. YAML paths resolve from that file’s directory and absolute paths stay absolute. Read the [configuration reference](configuration.md) when preparing or validating an edition. It lists all keys, defaults and setting-specific refusals.

Supply a title, nonempty authors, chapters, trim width and height (also for EPUB), and an output directory for each requested format. Set only `output.epub` to check an EPUB edition without TeX. `validate`, `check --config` and `build` reject invalid metadata, geometry, styles, contents prefixes, opening settings and index terms.

### Print URL wrapping

Print breaks URLs at punctuation. A letter/digit run wider than the line triggers a warning naming the URL and location. For line measurement, link labels and break penalties, see [Print URL wrapping](configuration.md#print-url-wrapping).

### Index strategies

| Strategy | Config | Manuscript requirement |
|----------|--------|------------------------|
| `none` | `index.enabled: false`, no `index.extractor` | No index markup or index section needed |
| `makeindex` | `index.enabled: true` (also the default) | Inline index markers or `index.terms_file`; the index needs no marker heading and is placed once after the body |
| `two-pass` | `index.enabled: false` with an `index.extractor` block | Matching index and glossary headings, in that order; index terms ending in `<!-- br -->`; a `<!-- toc-entry: Index heading -->` matching the configured index heading |

**Makeindex.** The print index appears once after the body and keeps its vertical position with contents and right-hand openings independently on or off. With generated contents and entries to print, `Index` is a chapter-level entry at every `contents.depth`. With `openings.right_hand: false`, the earlier empty-index contents entry behavior is retained. EPUB receives no generated index. Inline markers and a terms list may coexist. Before preparing a list, read [Terms file](configuration.md#terms-file) for its schema, matching rules and example. Only makeindex accepts `index.terms_file`. Duplicate terms ignoring case and malformed entries fail the checks. Matching starts after `contents.before`, whose files cannot carry inline markers because they print no folio.

**Two-pass.** Write each index and glossary boundary as `## Heading` or a bold-only `**Heading**` line. Set the extractor keys for different boundaries or front matter. In one print build the tool merges fresh chapters, builds the first PDF, extracts locators from PDF and LaTeX AUX, injects TOC/index references into the merge and rebuilds. Chapters stay intact. Only single-pass can reuse `source.merged`. `--draft` skips makeindex only.

### Manuscript markup

Use ordinary Pandoc Markdown for prose, lists, headings, images and tables. In print, `#` opens a chapter-style page, `##` a part or appendix, `###` a chapter within a part, and `####`/`#####` sections within it. EPUB navigation includes headings through level 3.

With `parts.enabled: true`, a document-level `# Part One. Getting started` matching `parts.prefix` makes an unnumbered Part page and contents entry with the full title. Below it `## Chapter 1. First steps` becomes a chapter and `###` through `######` move up one level. Scope crosses chapter files until the next document-level `#`, which starts another matching Part or ends promotion. Earlier headings keep their levels. Code examples and headings inside quotes or lists never change scope. EPUB keeps its hierarchy and native navigation. `<!-- toc-part: -->` makes only a compact print contents entry. Omitting or disabling Parts keeps ordinary output.

See [Print lists, tables and headings](configuration.md#print-lists-tables-and-headings) for label widths, repeated table headers and LaTeX float barriers.

**Boxed passages.** In a fenced div such as `::: {.under-the-hood}`, the first configured class in the div’s class order wins. Unnamed classes keep their ordinary output. Both formats preserve body markup. Print boxes can span pages, with grayscale background and border. Headings become bold local labels that retain link targets and create neither page breaks nor contents entries. The template keeps each label with two following rendered text lines (or all remaining text), even across paragraphs and list items. A following table keeps its first two rows. Footnote lines do not count. A standalone image stays with its preceding heading and shrinks if the pair exceeds a fresh frame. A small image leaves the two-line keep open. Tall images elsewhere, including inline and in lists, may release a pending keep to start a fresh frame. Box padding and border limit image width and height, even at explicit sizes. An unsupported longtable start warns and leaves tables unkept. Other oversized unbreakable content fails after bounded retries.

Keep print boxes in normal text flow. Close the outer box first. TeX refuses nested configured boxes because it cannot paginate the inner frame. Unnamed divs may nest inside boxes. Use `--verbose` for Pandoc’s diagnostic. EPUB supports nested boxes, retaining native divs, classes, identifiers and heading hierarchy with a `1em` vertical margin above and below. Invalid or unknown box style settings are refused. The [box settings](configuration.md#settings-and-defaults) accept styles such as these.

```yaml
boxes:
  under-the-hood:
    print:
      background_gray: 0.96
      border_gray: 0.4
      border_width: 0.6
      padding: 10
    epub:
      background: "#f3f3f3"
      border_color: "#666666"
      border_width: 1
      padding: 0.8
  sidebar: {}  # Default style in both formats
```

| Markup | Meaning |
|--------|---------|
| `<!-- format: centered, font-size=small -->` ... `<!-- /format -->` | A format block; directives may be combined with commas and nested blocks close in reverse order |
| `page-style=empty`, `plain`, or `fancy` | Format directive controlling running headers and page numbers |
| `font-size=scriptsize`, `small`, `normalsize`, `large`, `Large`, `LARGE`, `huge`, or `Huge` | Format directive selecting a TeX size |
| `new-page`, `no-clearpage`, `centered`, `vfill` | Format directives for a page break, heading-break suppression, centering, or vertical fill |
| `vspace=0.5in`, `linespacing=1.0`, `needspace=3in` | Format directives taking a TeX dimension or line stretch |
| `<!-- pagebreak -->`, `<!-- cleardoublepage -->` | Print page break, or resume on an odd page |
| `<!-- br -->` | Print line break; EPUB newline; also a two-pass term delimiter |
| `<!-- toc-start -->` ... `<!-- toc-end -->` | Compact print contents block |
| `<!-- toc-entry: Title -->`, `<!-- toc-entry: Title, 12 -->` | Print TOC entry, optionally with an explicit page number |
| `<!-- toc-part: Part Title -->`, `<!-- toc-part: Part Title, 12 -->` | Print TOC part heading, optionally with a page number |
| `<!-- thumb-tab-start: label=PART, slot=1 -->` ... `<!-- thumb-tab-end -->` | Print edge tab, slots 1 through 8; `slot` accepts optional spaces around `=` followed by decimal digits, so `slot=01` means 1 and `slot= 2` means 2, emitted as plain integers; omitted label is empty and omitted slot is 1; `validate`, `check --config` and `build` refuse any supplied slot outside 1 through 8, naming the file and directive |
| `<!-- printindex -->` | Legacy marker accepted and dropped; makeindex has one home after the body |
| `<!-- epub-cover: ... -->` | Legacy comment dropped; use `covers.ebook` for the cover |
| `{{idx:Term}}`, `{{idx:Main!Sub}}` | makeindex entry or subentry; terms may contain spaces and wrap across a source line |
| `{{idx:Term\|(}}` ... `{{idx:Term\|)}}` | Balanced index page range, including across chapters |
| `{{idx:Term\|see{Other}}}`, `{{idx:Term\|seealso{Other}}}` | Index cross-reference |

The source slot check treats `%` in Markdown prose literally. The template also errors with the slot when `\thumbtabstart` receives anything except a decimal integer from 1 through 8, including through raw blocks or inline LaTeX.

Index markers become print commands and disappear from EPUB. The EPUB cleaner drops print comments, replaces the standalone `**Contents**` heading with native navigation, and strips page numbers from the configured two-pass index while retaining the terms. Print images use natural size at 300 DPI capped at content width unless Markdown specifies a width. Dimension probes try local `sips`, ImageMagick `identify` and then `file`, falling back to available line width. Bold-only headings near images request enough space to stay together.

For the optional author’s note, title and copyright conventions and the handling of opening headings, see [EPUB front matter](configuration.md#epub-front-matter).

## Usage

Run through the helper from this tool’s directory. For example, `run_tool` takes `{"tool":"book-publisher","script":"publish.js","args":["check","--config","/path/to/book/book-config.yaml"]}`. Find the installed directory in `helper/TOOLS.md`.

| Command | Inputs and effect |
|---|---|
| `node scripts/publish.js help` | Show usage without installed packages, before checking dependencies or configuration. No arguments also shows help. Every command accepts `--help` or `-h`. |
| `node scripts/publish.js init --output <dir>` | Absolute project directory. Optional `--title <text>` defaults to the directory name and `--author <text>` to `Awaiting its owner.`. Both require nonblank text without ASCII control characters. Refuses existing scaffold paths. Runs without installed packages and accepts no `--install`. |
| `node scripts/publish.js check` | Survey runtimes and package markers. No implicit install. Explicit `--install` repairs missing packages first. |
| `node scripts/publish.js check --config <path>` | Also check project, strategy and, whenever `output.print` is set, required TeX files. Invalid config, missing YAML reader or missing TeX file exits 1. Exit 0 can still report `ok: false`, project `errors` or a missing runtime. |
| `node scripts/publish.js validate --config <path>` | Check config, numbered chapters, local asset references, index ranges/boundaries and project instructions. Writes no project files. |
| `node scripts/publish.js build --config <path>` | Build both formats by default. A leading build option with no command implies `build`. |

`check`, `validate` and `build` accept `--install` under the consent rule in **Dependencies**. `--config` takes an absolute file path. Flags outside the command’s set are refused. `init` also refuses extra positional arguments.

| Build-only option (all off by default) | Effect |
|---|---|
| `--print-only` or `--epub-only` | Select both print PDFs or EPUB. The flags are mutually exclusive. |
| `--draft` | Skip makeindex. Two-pass extraction still runs. |
| `--force-merge` | Re-merge chapters even when a persistent manuscript exists. |
| `--cleanup` | Remove the build’s temp directories after success. Intermediates are retained by default and always on failure. |
| `--verbose`, `-v` | Stream engine output to stderr as UTF-8. An invalid UTF-8 byte in text LaTeX echoes in its font encoding becomes U+FFFD. |

## Writes and output

`init` writes `AGENTS.md`, `book-config.yaml`, `chapters/01-first-chapter.md` and `assets/` at `--output`. It checks all four scaffold names before writing, including existing links. A build writes `<slug>-interior.pdf` and `<slug>-interior-pdfx.pdf` under `output.print`, and `<slug>.epub` under `output.epub`. Each edition keeps intermediates and logs in its own `temp/`, including `first-pass/` for two-pass print. The tool refuses destinations for the scaffold, outputs and `source.merged` that resolve inside its installation. See [configuration](configuration.md) for persistent merge reuse, refresh and the two-pass default path. Authorized package installs write the tool’s `node_modules/`, the person’s `.wiser-consent` record in the platform user-config directory and npm’s cache and logs (normally in `~/.npm/`).

| Command | Fields in the single stdout JSON object |
|---|---|
| `init` | `ok`, `project`, `config`, `title`, `indexStrategy` |
| `check` | `pandoc`, `pdflatex`, `makeindex`, `ghostscript`, `epubcheck`, `yaml`, `pdfjs`. Config-aware JSON adds `configChecked`, `ok`, `title`, `indexStrategy`, `standingFound`, `errors`. |
| `validate` | `ok`, `title`, `authors`, `trim`, `index`, `indexStrategy`, `project`, `standingFound`, `chapters` |
| `build` | `ok`, `title`, `outputs`. Print returns `print_pdf`, `print_pdfx`, `pages`, `bleed`, `print_fonts`, `pdfx` under `outputs`. EPUB returns `epub` and `epubcheck`. |

**Print acceptance.** All six booleans in `outputs.pdfx.checks` must pass:

| Check | Required result |
|---|---|
| `outputIntentProfile` | OutputIntent carries `/DestOutputProfile`. |
| `cmykOnly` | CMYK without DeviceRGB. Monochrome DeviceGray images and masks are permitted. |
| `pdf13` | PDF version 1.3. |
| `fontsEmbedded` | Every font embedded. |
| `evenPageCount` | Even page count. |
| `pageBoxes` | Every page matches configured trim and bleed. With bleed, TrimBox has trim size, exactly 9 pt from physical outer, top and bottom media edges and zero from the bind edge. BleedBox equals MediaBox. Without bleed all three boxes equal trim. Media dimensions are rounded once to 0.01 PDF point for paper and boxes. Trim coordinates derived from that media size keep exact 9 pt offsets at fractional trims. |

Sibling fields are `version`, `fonts.embedded`, `fonts.total`, `pages`, `certified: false` and structural-only `scope`. `pageBoxes.sets` counts pages per measured MediaBox/BleedBox/TrimBox set, `pageBoxes.errors` lists errors and `bleed` records expected bleed. A direct `checkPdfX(path)` without positive finite configured trim records a failed `pageBoxes` with its reason and runs the other five checks. Structural failures throw one combined error whose `result` holds all six results and the box summary. The reader handles classic cross-references and Flate-compressed conversion output. It refuses encrypted PDFs, unsupported content filters and inline images. For PDF/X-1a conformance use the printer’s upload preflight or Adobe Acrobat Pro’s Preflight.

**Font audit.** `outputs.print_fonts.faces` lists distinct faces used for text. `unexpected` names faces outside the selected family and companions with physical PDF page numbers and affected text, including text in PDF figures. `missingCharacters` lists final-pass missing-glyph and unsupported-Unicode diagnostics. Warnings go to stderr even without `--verbose`. An audit error, including PDF-reader or font errors, returns `outputs.print_fonts.error` and a one-line stderr warning. Neither warnings nor audit errors fail the build or certify glyph coverage. See the [expected print faces](configuration.md#expected-print-faces) to interpret the audit.

**EPUB assessment.** When present, EPUBCheck runs on the postprocessed file. Version detection has a 10-second limit, validation 60 seconds. An installed checker that cannot run, times out or gives an unreadable assessment fails the build. Stderr names each fatal, error and warning. Fatals and errors fail, warnings alone pass. `outputs.epubcheck` reports `ran`, `version`, `fatals`, `errors` and `warnings`. If absent from PATH it returns `ran: false`, null version and counts, and a `reason`. Stderr says EPUBCheck did not run. The assessment stays in the EPUB output’s `temp/epubcheck.json` unless successful cleanup is requested.

## Troubleshooting

Command failures exit 1 with stderr only. Correct malformed YAML, ordering, missing assets or index boundaries and validate again. For a scaffold Standing refusal, fill the completion condition or record `Awaiting its owner.`. Other books need a readable `AGENTS.md`. For runtime, package or print-profile failures, see [setup](SETUP.md). Inspect retained logs or use `--verbose` for engine and structural failures. If a CMYK profile was missing, install one at a path in the diagnostic and rebuild. A PDF on disk after a failed check is insufficient evidence of a finished edition.

## Success

Help and `init` work without installed packages. Bare `check` returns seven booleans and exit 0. The scaffold and each supported index strategy validate. Verify the requested files outside the tool directory. Print success reports both PDFs, page count, embedded fonts and six passing checks. EPUB has native navigation with print markers removed.
