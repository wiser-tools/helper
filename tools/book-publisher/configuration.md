# Book Publisher configuration

Use this reference to prepare an edition’s YAML, select print layout settings or maintain a makeindex terms list. Pass an absolute `--config` path. Relative paths in the YAML start at the config file’s directory. Extra metadata may stay in YAML. Only the keys below govern the build.

## Settings and defaults

| Key | Meaning | Default when omitted |
|-----|---------|----------------------|
| `title` | Book title | Required |
| `authors` and `authors[].name` | List of name strings or objects with `name` | Required nonempty list |
| `trim.width`, `trim.height` | Print dimensions in inches | Required, including for validation and EPUB-only |
| `trim.bleed` | Print bleed: `auto` enables 0.125 in on the outer, top and bottom edges when the print manuscript starts an edge tab after format filtering (excluding TeX comments); `true` always enables it; `false` disables it. No bind-side bleed | `auto` |
| `margins.top` | Print top margin in inches, at least the template's header height plus separation (see below), even without a visible header | `0.85` |
| `margins.bottom` | Print bottom margin in inches, at least the template's footer skip (`0.45`) | `0.85` |
| `margins.outer` | Print outer margin in inches, at least the template's thumb-tab width (`0.5`), reserved for every manuscript | `0.85` |
| `margins.inner` | Print binding-side margin in inches, a finite nonnegative number | `1.1` |
| `source.chapters` | Directory of chapter Markdown files | Required |
| `source.assets` | Asset directory | Print falls back to ../assets relative to the config directory; EPUB falls back to `assets/` beside `source.chapters` |
| `source.exclude` | Filenames excluded from the merge | `[]` |
| `source.merged` | Optional persistent merged manuscript, reused in single-pass builds unless `--force-merge` or `index.terms_file` is set | No persistent file in single-pass builds; two-pass uses `temp/<slug>-merged.md` in the print output directory |
| `output.print` | Print output directory | None; required when building print |
| `output.epub` | EPUB output directory | None; required when building EPUB; validation requires at least one output directory |
| `slug` | Output filename base | Title lowercased, non-alphanumeric runs replaced by hyphens, edge hyphens stripped |
| `subtitle` | EPUB metadata subtitle: a second `dc:title` refined with `title-type` `subtitle`, the main title refined as `main` | Omitted when absent or empty |
| `publisher.name` | EPUB metadata publisher | Omitted when absent or empty |
| `language` | EPUB metadata language; print template uses English | `en` |
| `description.short` | EPUB description | Omitted when absent or empty |
| `description.keywords` | EPUB subject list | `[]` |
| `isbn.ebook` | Optional ISBN-10 or ISBN-13 with a valid check digit; hyphens and spaces are stripped. An unquoted ISBN of digits only is read as a number and accepted; quote one that begins with 0, which YAML would drop. ISBN-10 is converted to ISBN-13. Writes `dc:identifier` as `urn:isbn:<13 digits>`; cannot be set with `epub.identifier` | Absent; stable UUID fallback below |
| `epub.identifier` | Optional nonempty one-line string, written verbatim as `dc:identifier` and NCX `dtb:uid`, to retain an earlier edition's identifier; cannot be set with `isbn.ebook` | Absent; stable UUID fallback below |
| `publication_date` | Optional real calendar date string `YYYY-MM-DD`, written as `dc:date` | Omitted; no build-clock publication date |
| `rights` | Optional one-line string, written verbatim as `dc:rights`; the tool never composes a rights line | Omitted when absent or empty |
| `isbn.print` | Replaces the first existing `**ISBN:**` number in the merged manuscript | No replacement |
| `covers.ebook` | Optional EPUB cover image | No cover; a named missing file is also skipped |
| `typography.font_family` | Print family: `libertinus`, `source-serif`, or `lmodern` (Latin Modern); unrecognized values also use Latin Modern. Does not select the EPUB reader's font | `lmodern` (the existing Latin Modern rendering) |
| `typography.quote_font` | Print quotation face: `body` inherits the surrounding body face; `sans` selects Source Sans Pro. Thumb-tab labels retain Source Sans Pro Bold in either case | `body` |
| `typography.url_font` | Print URL face: `mono` uses the existing monospaced face; `body` inherits surrounding text; `sans` uses the template's sans family. All three use the URL wrapping policy below | `mono` (the existing URL face) |
| `typography.font_size` | Print base size in points | `12` |
| `typography.emergency_stretch` | Print prose fallback line-breaking stretch in em, a finite number from 0 to 100 inclusive; used only when normal line breaking fails, including in narrow index columns; `0` disables this fallback. Applies unchanged to paragraphs containing URLs | `3` |
| `typography.tolerance` | Print line-breaking badness tolerance, an integer from 0 to 10000; higher permits looser spacing before the fallback pass | `200`, as TeX sets it |
| `typography.line_spacing` | Print line stretch | `1.15` |
| `contents.enabled` | Generate a print contents page after the `contents.before` files; EPUB keeps its own navigation | `false` |
| `contents.before` | Manuscript file names printed before generated contents, in exactly their existing leading-number then filename order. Must be the manuscript's first files after exclusions, with no gaps, duplicates or unknown names; a nonempty list requires `contents.enabled: true`. Refused by `validate`, `check --config` and `build` if invalid. Print only; EPUB order and navigation are unchanged | `[]` |
| `openings.right_hand` | Boolean, print only. Every Part, chapter, generated contents and other heading level that starts a page opens on an odd physical page. Inserted blank pages have no header, folio or rule and retain the preceding page's edge tab. Pending tab directives apply at the next opening, including a generated index opening; ordinary prose applies them at its next outer paragraph. With no following opening or paragraph, they apply to the last page. `false` retains the earlier page sequence and tab behavior, including the existing recto breaks for `##` and `###`. Invalid values are refused by `validate`, `check --config` and `build` | `true` |
| `contents.depth` | Deepest print heading level listed in the contents, an integer from 1 to 5; 1 lists chapters (`#`), 2 also lists `##`, and so on. With Parts enabled, uses the promoted levels below a Part and also lists the Parts | `1` |
| `headings.numbered` | Control LaTeX's heading counters, labels and automatic number writes: `true` retains the existing numbering depth; `false` sets `secnumdepth` to -2 and stops automatic part/chapter/section counter steps. This template hides automatic heading labels on the page; generated contents also hides them regardless of this setting. Numbers written in a title remain visible. With `false`, table and figure counters have no chapter prefix while the chapter counter is zero; figure captions remain hidden | `true` (LaTeX's existing numbering depth) |
| `parts.enabled` | Recognize document-level `#` headings beginning with `parts.prefix` as print Parts and promote headings below them by one level | `false` |
| `parts.prefix` | Literal, case-sensitive prefix of the visible heading title, without the Markdown `#`; nonempty text on one line. The full title, including this prefix, is retained | `"Part "` (including the trailing space) |
| `boxes` | Mapping of fenced-div class names to box styles; names start with an ASCII letter and contain only letters, digits, underscores or hyphens, without a leading dot | `{}`; no box styling or additional TeX packages |
| `boxes.<class>` | Style mapping for that class; `{}` opts into the defaults in both formats | Class not boxed unless named |
| `boxes.<class>.print` | Mapping of print style settings below | All print style defaults below |
| `boxes.<class>.print.background_gray` | Background gray, from 0 (black) to 1 (white) | `0.95` |
| `boxes.<class>.print.border_gray` | Border gray, from 0 (black) to 1 (white) | `0.5` |
| `boxes.<class>.print.border_width` | Border width in points, finite nonnegative number | `0.5` |
| `boxes.<class>.print.padding` | Inner padding on all sides in points, finite nonnegative number | `8` |
| `boxes.<class>.epub` | Mapping of EPUB style settings below | All EPUB style defaults below |
| `boxes.<class>.epub.background` | Background, quoted six-digit hex color | `"#f2f2f2"` |
| `boxes.<class>.epub.border_color` | Border, quoted six-digit hex color | `"#808080"` |
| `boxes.<class>.epub.border_width` | Border width in CSS pixels, finite nonnegative number | `1` |
| `boxes.<class>.epub.padding` | Inner padding on all sides in ems, finite nonnegative number | `0.75` |
| `index.enabled` | Enable makeindex | `true` |
| `index.terms_file` | Optional YAML terms list for makeindex, resolved relative to this config. Regenerate index markers in the disposable print manuscript from fresh chapters at every build, including when `source.merged` exists | Absent; use only the manuscript's existing inline markers |
| `index.extractor` | Enable two-pass extraction when `index.enabled` is false | Absent |
| `index.extractor.indexHeading` | Index section boundary | `Appendix C: Index` |
| `index.extractor.glossaryHeading` | Section following the index | `Appendix D: Glossary` |
| `index.extractor.frontMatterPages` | Initial manuscript pages skipped during term and heading searches, counting from the first manuscript page including the `contents.before` files and their blank pages; only generated contents pages never count toward this skip | `5` |
| `index.extractor.indexFallbackFromEnd` | Fallback index start, this many pages from the end | `10` |

`init` writes title and author placeholders by default, 6 by 9 inch trim, `chapters/`, `assets/`, `publish/print/`, `publish/epub/` and the `none` index strategy. The person supplies the remaining metadata.

## EPUB identity and dates

`validate`, `check --config` and `build` refuse invalid `isbn.ebook`, `epub.identifier`, `publication_date` and `rights`, naming the setting. One-line strings exclude control characters and Unicode line separators.

With neither identifier key set, the identifier is `urn:uuid:` plus a version 5 UUID in the RFC 4122 URL namespace `6ba7b811-9dad-11d1-80b4-00c04fd430c8`. The UTF-8 name is the compact JSON array `[title, ...authors' names in order]` as JavaScript `JSON.stringify` writes it, with no spaces or Unicode normalization, for example `["My Book","Author One","Author Two"]`. Directory and clock changes leave the identifier stable. Title or author changes give a new identifier. Set `isbn.ebook` or `epub.identifier` before publishing. NCX `dtb:uid` always equals `dc:identifier`. `dcterms:modified` records build time.

## Print dimensions

`validate`, `check --config` and `build` refuse invalid `trim.bleed` values by name. With bleed, media width grows by 0.125 in and height by 0.25 in. Content positions and margins stay relative to trim. Each page retains TrimBox and BleedBox through PDF/X conversion, with BleedBox equal to MediaBox. Physical page parity governs text-block margins, outer edges and tabs across folio resets. Tabs fill from their configured visible width through the outer bleed to the media edge. Labels keep their position inside trim. With or without bleed, eight touching slots have height `(trim height - 1 in) / 8` with 0.5 in above and below. Match the upload setting to `outputs.bleed`. Under `auto`, even a tab start in verbatim or one ended before a page ships enables bleed. Empty bleed prints correctly, while a tab without bleed is defective.

Each margin must be finite. Omitted edges keep their defaults. The three commands refuse margins below the template minimum and name the setting and minimum in inches:

| Edge | Space reserved |
|---|---|
| Top | At `11pt` and the default `12pt`, `14pt` of header plus `0.275in` of separation, even with no visible header. Minimum `0.275 + 14/72.27` in (approximately `0.468718`). At `10pt`, including the book class fallback for unsupported sizes, `0.25in` separation gives `0.25 + 14/72.27` in (approximately `0.443718`). |
| Bottom | `0.45in` footer skip. |
| Outer | `0.5in` for thumb tabs on every book. Validation precedes the merge, which can reuse `source.merged`. |
| Inner | Nonnegative. |

The tool and template share these lengths. The margins in force, including a wholly defaulted `margins` block, must leave positive text width and height. Defaults pass on both 8 by 10 in and 5.5 by 8.5 in trim. Twice the sum of a box’s print padding and border width must be smaller than the available text width.

Automatic print image width is trim width minus inner and outer margins. Two-decimal sizing stays where it fits (exactly `6.05in` at the default margins on 8 in trim). If rounding overflows, the width retains its precision. If the image filter’s rounding would overflow, it uses the actual LaTeX line width. Explicit Markdown widths take precedence, subject to the cap inside a box. EPUB sizing is unchanged.

## Generated print contents

`contents.before` names an exact prefix of the ordered, non-excluded manuscript. These files print first, followed by contents and the remaining manuscript, which may be empty. Front-file headings stay out of contents. Front files and contents have no printed folios. Automatic term matching, including `scope: first`, starts after the front files. `validate`, `check --config` and `build` refuse authored `{{idx:...}}` markers there, naming the file and marker because those pages print no folio.

Generated contents ends on an even physical page, adding an unprinted blank if needed. The remaining manuscript starts at Arabic 1 on a recto. With front files, every manuscript folio prints except on blank pages. With an empty prefix, the existing first-three-folios suppression, numbering and contents pass order remain. Contents, makeindex and two-pass references use manuscript folios. The extractor excludes front files and generated contents from locator searches. It counts front files and their blanks toward `index.extractor.frontMatterPages` from the first manuscript page, skipping generated contents in that count.

With contents or right-hand openings enabled, chapter openers use the existing chapter break once. Omitting titlesec’s chapter before-skip and spacer keeps titles at their contents-off height. Section and subsection recto breaks precede locator writes so starred and short-title forms also point to the heading’s page. Contents displays titles without automatic numbers. Inline index markers in Part titles appear only on the Part page. Omit any hand-written contents listing or blank-page reservation the generated contents replaces. EPUB keeps its native order and navigation. `openings.right_hand: false` retains the earlier print layout.

A nonempty prefix refreshes `source.merged` from current chapters, including in two-pass builds. The persistent merge holds manuscript text only. The typesetting copy carries the contents boundary.

With `contents.enabled: true`, the tool repeats LaTeX and regenerates makeindex when its input changes until contents, labels and index references stabilize. Convergence also runs without makeindex and under `--draft`. Recoverable errors such as missing images are tolerated as with contents off, but every contents pass must produce a fresh, complete PDF. Failure to stabilize within 12 LaTeX passes fails the build and retains intermediates.

## Print URL wrapping

`\url` and `\nolinkurl` use the same policy in all three URL faces. Pandoc uses `\url` for an address used as its own link label and `\href{mailto:...}{\nolinkurl{...}}` for an email autolink. Plain or formatted `\href` labels wrap as ordinary text, even in raw LaTeX `\href{address}{address}`. An embedded `\url` or `\nolinkurl` uses URL wrapping.

`http://` and `https://` stay intact. Breaks may follow `://` or precede punctuation. Breaks before `/ . - _ ? # = &` cost least. Other ASCII punctuation costs more. Punctuation starts the next line unless the following run fits alone but would overflow with its mark. Only then can a higher-cost break after the mark keep the run whole. No hyphen is added. The URL-only microtype context disables protrusion to keep punctuation within the margins.

A letter/digit run that fits a whole available line stays intact, even in tight prose. Non-ASCII characters, including punctuation, stay in their run. Only a run wider than the line in its selected face and size gains internal breaks, between complete UTF-8 characters. With or without `--verbose`, stderr names each affected URL, generated TeX path, input line and available width. Measurement uses the local line width and horizontal size, fixed side skips and hanging continuation width (including index entries, lists, boxes, footnotes and table paragraph cells). The warning mentions hanging indentation only if it narrowed that line. No setting or markup change is needed. pdfLaTeX’s existing UTF-8 URL glyph rendering still applies.

A break outside the URL before its first box can move the box intact past a glued prefix (footnote mark, opening parenthesis or quote, non-breaking space or list label). Paired zero-width glues cancel at unused breaks. At a break, positive glue permits a short line without stretching prose or spacing the address. Finite stretch is one local line width. Penalties are 100 at preferred punctuation and after the scheme, 5000 at other punctuation, 9000 before the first box and 1000 inside oversized runs. Paragraph tolerance and emergency stretch remain as configured.

## Terms file

Only makeindex accepts `index.terms_file`. Supply a nonempty YAML list of mappings. Each entry accepts only these keys:

| Terms-file key | Meaning | Default when omitted |
|----------------|---------|----------------------|
| `term` | Literal index label, nonempty single-line text without braces or backslashes; commas remain part of the label | Required |
| `match` | Nonempty list of literal single-line phrases; case-insensitive whole-word matching, with flexible whitespace including ordinary source line wraps and wraps within the same blockquote at any nesting depth | `[term]` |
| `scope` | `chapters` indexes the first eligible hit per source chapter file; `first` indexes only the first eligible hit in the book | `chapters` |
| `see` | Literal cross-reference target, with the same text requirements as `term`; emit once at the first eligible hit, without a page locator | No cross-reference |

Duplicate terms (ignoring case) and malformed entries fail `check`, `validate` and `build`. Matching searches prose, including text inside emphasis, lists, fenced divs and editorial brackets such as `[Agent memory, 2016]`. An unclosed `[` does not exclude the prose after it. It skips headings, code, HTML tags and comments, inline links (`[label](destination)`), full and collapsed references (`[label][reference]`, `[label][]`), images (`![label]` with their destinations or references), bare URLs, div delimiters, raw LaTeX commands and existing index markers. Shortcut references (`[label]`) are skipped only when a reference definition for that label exists anywhere in the manuscript; labels ignore case and collapse whitespace. A phrase must lie within one eligible prose interval; it cannot cross intervening markup, a blank line, or a change in blockquote nesting depth, including a boundary with ordinary text. Blockquote prefixes are treated as whitespace only for searching; the manuscript and marker positions retain the original text. A word boundary is a change between letters, digits or `_` and anything else, so `Agent` also matches in `Agent's` and `Agent-memory`. Unmatched entries produce no marker. These rules apply only when `index.terms_file` is set; its default remains absent. For example:

```yaml
- term: "Agent memory"
  match: ["Agent memory", "Agent memories"]
  scope: chapters
- term: "Data, information, knowledge, and wisdom"
- term: "Information"
  see: "Data, information, knowledge, and wisdom"
```

Generated markers are zero-width Pandoc raw LaTeX index commands placed after the matched text in the print build copy. They preserve literal punctuation and coexist with hand-written `{{idx:...}}` markers. Chapter files and the terms file are read-only. A configured `source.merged` is refreshed with the unmarked merged text; markers are written only under the print output's `temp/`. EPUB receives the unmarked text. `--draft` still skips makeindex. Omit `index.terms_file` to retain the existing merge reuse and marker-only output.

## Print lists, tables and headings

Ordered print lists reserve label space at their own enumerate level, counting only enclosing ordered lists. Decimal and example (`(@)`) lists use the final counter, including starts above 1. Ending at 9 or below keeps the existing indent. Alphabetic lists use their widest letter and roman lists the longest numeral in their range. Nested lists size their own labels.

At each in-table page break, even on the opening page, print tables reserve page-depth allowance beyond the row strut (under 1.5 pt at common sizes). A continuation footer (`\endfoot`, absent from Markdown tables) reserves the whole allowance plus its depth. A row reaching into the reserve moves to the next page with the repeated header, keeping its last baseline inside the text block. The final footer keeps its original space, including on single-page tables. Raw LaTeX `\section`, `\subsection` and `\subsubsection`, including starred and optional short-title forms, run a float barrier before the heading.

## EPUB front matter

A copyright block containing `All rights reserved.` starts around a preceding `Copyright 20...` line and uses smaller type. It ends at the next heading Pandoc recognizes after a blank line outside fenced code, either an ATX `#` at line start or a setext heading. This preserves the next chapter’s navigation. A line containing ` is a trademark` outside fenced code ends the block after that line if earlier. With `**Author's Note**`, a bold title line matching `title` with initial `The ` removed, and the copyright block in order, page breaks separate note, title and copyright.

By default the postprocessor unwraps a first title navigation entry holding all others at the matching boundaries in navigation and NCX. It also unwraps Pandoc’s duplicate title around authored lower-level title headings sharing its target, even if it holds only front matter before later Parts. It removes the corresponding opening content wrapper unless a surviving navigation entry targets the title, in which case the heading and target remain. A title beside the chapters retains its nested headings, including a subtitle. Native navigation follows the opening content. The opening figure caption `What You Get` is suppressed.

## Expected print faces

The audit uses `pdfjs-dist`. Expected faces are the body family and its math companion, Source Sans Pro tab/quote face, amssymb’s MSAM/MSBM and the family’s existing mono face. Libertinus includes newtxmath’s `LibertineMath` and `tx` faces. Its four text arrows use newtxmath under pdflatex because the TS1 face lacks those glyphs. Source Serif retains Computer Modern math, including `CMR`, `CMBX`, `CMTI` and `CMSS`, and Computer Modern/cm-super typewriter faces. cm-super text roman is unexpected. No manuscript change is required for the Libertinus arrows.
