# Form file format

A form is a JSON object with a `title` (1–80 characters) and `questions` (1–12). Optional fields are `id`, `intro` (up to 300 characters), `paged`, `fonts`, and the board fields below. Set `paged: true` to show questions one at a time. Omit `paged` entirely for one question. The serialized form fits in 65,536 UTF-8 bytes. Lengths count Unicode code points. Unknown fields, control characters, lone surrogates and line separators are refused. Use the tool's `schema` for field definitions and `check` for constraints on combinations.

## Questions and answers

Each question needs a unique `id`, a `type` and a `label` (1–200 characters). Optional `short` (up to 40) names it in the answers. Optional `help` (up to 300) explains it. Form and question ids start with a lowercase ASCII letter and contain up to 40 lowercase letters, digits or hyphens. Option and action values follow the same rule but can also start with a digit.

| Type | Fields and answer |
| --- | --- |
| `radio`, `checkbox` | Supply 2–12 `options`. Radio returns one option value or null. Checkbox returns selected values in an array, empty if skipped. |
| `image-radio`, `image-checkbox` | Same answers. Supply 2–8 options, at least two with pictures. An option without a picture appears as a word choice. |
| `slider` | Supply finite `min` and `max`. Optional positive `step` (default 1) divides the range into 1–100 whole steps. Optional starting `value` must lie on a step. Otherwise it starts at the nearest step to the middle. Optional `minLabel` and `maxLabel` are up to 24 characters. Returns a number. |
| `text` | Optional `placeholder` up to 120 characters. Returns a string up to 1,000 characters, empty if skipped. |
| `boards` | Supply `options`, `pick` and the shared `brand` described below. Returns an array of selected option or step values. Display-only boards send nothing. |

Each ordinary choice option has a unique `value` within its question, a `label` (1–60 characters) and an optional `note` (up to 80). Image options accept these picture strings. Use three- or six-digit hex colours including the leading #.

- `palette:#hex,#hex,...` draws 1–8 colour swatches.
- `motif:name[:#fg,#bg]` draws dots, grid, waves, arcs, stripes, rings, triangles or blob.
- `type:family[+family][:#fg,#bg]` draws a lettering sample. Optional `sample` on the option gives up to 24 characters of text.

Use serif, sans-serif, monospace or system-ui, or declare a family in the form's `fonts` array (1–6 entries). Each font has `family` and `src`. Family names are unique ignoring case, start with a letter and use letters, digits and single spaces. Use an HTTPS font URL on fonts.gstatic.com or cdn.jsdelivr.net ending in .woff2, .woff, .ttf or .otf without a query, fragment or credentials.

## Boards and actions

One question per form can show 1–12 boards. Use the caller's prepared boards and bundled library ids. Put shared words once in form-level `brand`, with `name`, `initials`, `sentence`, `body` and `words` (0–5 objects with `word` and `not`). Optional `logo` is checked, single-line static SVG of at most 8,192 UTF-8 bytes.

- Each option needs `value`, `label` and `board`. A board uses the library references `pairing`, `palette` and `graphicSet` (each with an `id`), a `primaryMode` of light or dark, and a `container` id unless a kept logo replaces it. In board view an optional `note` overrides the captions drawn from the shared words. At most two options may have a `recommendation`. In `view: "look"`, labels default to “Look 1” and so on, and recommendations are refused.
- In board view (the default), put shared copy and settings in form-level `boardDefaults`. An option's own fields take precedence, replacing nested values whole. Keep the part references, container, primary mode and depth on the option. Use `schema` for optional copy, depth, palette and graphic settings.
- `pick` is the most the person may submit (0, 1, 2 or 3). An optional `min` is from 1 to `pick` and at most the number of boards. For display only, use a single boards question with `pick: 0` and omit actions and controls. A one-pick board round normally needs one choice for Send.
- Optional question `controls` supplies `mode` (light or dark), `strength: true`, or both, for a positive pick limit. Every option starts in the supplied mode. Strength controls and mode-controlled looks need `steps` on every option. Supply 1–3 steps in their palette family's muted, balanced, bold order. One step matches the option's value and palette. Other steps need a distinct value and a palette reference. Each may supply a label. Only looks accept step depth overrides by mode. Return the showing step's value and, with a mode switch, the person's chosen mode.
- Optional form-level `actions` replaces Send for boards or looks. Supply two or three entries with a unique `value`, a `label` and `needs` of `none` (zero picks), `one`, `some` (at least one and any stated minimum), or `any`. An optional `note` or count-specific `notes` with `none`, `one` or `several` explains what happens next. The pick cap applies to every submission. Return the action value with the picks.

## Templates

A template adds a `slots` object with 1–20 entries. Each slot name starts with a lowercase letter and uses up to 30 lowercase ASCII letters, digits or hyphens. Give each slot an `about` description (1–120 characters) and an integer `max` (1–300). Use each slot at least once as `{{name}}`.

Tokens may appear in the title or intro, question label, short name, help, placeholder or end labels, option label, note, picture or sample, board step label, or font family or source. Keep keys, ids, types, numbers and option values fixed. The values object must contain exactly the slot names. Each value is a string within its slot limit with no controls or token delimiters. Substitute only those strings, remove `slots`, and validate the completed form. The `fill` command does all three.
