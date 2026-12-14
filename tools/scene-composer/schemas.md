# Scene Composer schemas

### Caption list

An ordered JSON list, possibly empty, of `{ "srt": "/absolute/project/scene/captions.srt", "start": 0 }`. Each item's keys are exactly `srt` (required absolute existing SRT path) and `start` (required nonnegative number, seconds in the joined video). Start offsets are nondecreasing. Each input SRT is UTF-8, numbered from 1, with `HH:MM:SS,mmm --> HH:MM:SS,mmm` and nonempty text. LF and CRLF are read; output is LF. Empty tracks contribute no cues. Cue intervals are positive, in order and nonoverlapping within and across scenes, including before offset rounding. Adjoining cues are allowed. Offsets add to the existing millisecond times in exact rational arithmetic, then round to milliseconds; every output cue is renumbered from 1. Nothing infers a scene's start from its SRT.

## Specification

UTF-8 JSON. Unknown keys at every specification or list level and duplicate keys are refused. Numbers are JSON numbers, never strings or booleans. Decimal lexemes, including scientific notation, retain their exact rational value for timing calculations. Integers must be safe integers. Null is not an omitted value. No timing, style or motion options exist beyond this schema.

### Lines specification

Supply exactly `narration`, the scene's nonempty original text including its tags. The result supplies `captions.lines`.

1. Before stripping tags, refuse U+0000–0008, U+000B, U+000C, U+000E–001F, U+007F or U+0085 anywhere, even in a tag. The error names the run between word separators that holds the control. Tab, LF and CR separate words.
2. Remove complete tags left to right with `/\[[^\]]*\]|<[^>]*>/gu`. The next matching closer ends each match. Insert no space and keep unmatched openers. Thus `New<emphasis>board</emphasis>` becomes `Newboard`.
3. Split words on runs matching `/[\s\p{White_Space}]/u`, ignoring outer whitespace. Refuse empty results. Preserve spelling, case and attached punctuation, with no written-form substitutions. These tokens match the original-script timings when `illustrator/speech-preparation/TOOL.md` accepts the narration. Lines alone can succeed on a leading pause, unsupported tag or token without a letter or digit, where Speech Preparation cannot supply a take. A timing anchor still needs the token in the supplied take.
4. End a sentence at a word ending in `.`, `?` or `!` after overlooking trailing ASCII single/double quotes and Unicode Pe or Pf closing marks for this test. Keep those marks in the text. Remaining words form a final sentence.
5. Join each sentence with single U+0020 spaces. Over 84 Unicode code points, split at the last space at zero-based index ≤84 and repeat on the remainder. A non-BMP character counts once. If no such space exists, refuse the named overlong word without breaking or shortening it.
6. For each line emit `at: {"word": <first token>, "occurrence": <n>}`. Count that exact token from 1 across all words through this first token, including occurrences inside earlier lines.

Resulting lines meet compose and timing's text rules. Their take and frame checks still apply.

### Compose specification

| Top-level key | Type and unit | Default | Meaning |
|---------------|---------------|---------|---------|
| `frame` | object | Required | Output dimensions and rate |
| `still` | object | Required | One image |
| `take` | object | Absent | Aligned narration record; mutually exclusive with duration |
| `duration` | positive number, seconds | Required without take; refused with take | Main scene span before lead and tail |
| `lead` | nonnegative number, seconds | 0.25 | Time before the take or explicit span starts |
| `tail` | nonnegative number, seconds | 0.5 | Time after that span ends |
| `fonts` | list of objects | `[]` | Local font declarations, in naming order |
| `colors` | object | All defaults below | Palette overrides |
| `chip` | object | Absent | Title chip |
| `cursor` | object | Absent | Cursor start and timed moves |
| `clicks` | list of objects | `[]` | Independent click ripples; require cursor |
| `camera` | list of objects | `[]` | Camera states reached in order |
| `callouts` | list of objects | `[]` | Highlight rectangles and labels |
| `captions` | object | `{}` | Caption track and optional drawing |

| Object | Key | Type and unit | Default and meaning |
|--------|-----|---------------|---------------------|
| frame | `width`, `height` | even integers, CSS pixels | Required, at least 2 |
| frame | `fps` | positive integer, frames/second | Required |
| still | `path` | absolute file path | Required |
| take | `record` | absolute JSON path | Required |
| font | `family` | nonempty single-line string | Required, family used in CSS |
| font | `path` | absolute font path | Required, copied as fixed numbered filename |
| font | `weight` | integer 1 to 1000 | 400, CSS font weight |
| font | `style` | `normal`, `italic` or `oblique` | `normal`, CSS font style |
| chip | `text` | nonempty single-line string | Required, literal title text |
| chip | `at`, `until` | time objects | Required, appearance and fade-out start |
| cursor | `start` | `{x, y}` | Required, initial point in still pixels |
| cursor | `moves` | list of `{x, y, at}` | Required, may be empty; each point is reached at its cue |
| click | `at` | time object | Required, ripple at the cursor's position on that frame |
| camera state | `rect` | rectangle or `"full"` | Required, destination view |
| camera state | `at` | time object | Required, arrival |
| callout | `rect` | rectangle | Required, highlighted region |
| callout | `label` | nonempty single-line string | Required, literal label beside the region |
| callout | `at`, `until` | time objects | Required, appearance and fade-out start |
| captions | `mode` | `none` or `drawn` | `none`, SRT only or SRT plus drawn text |
| captions | `lines` | list of `{text, at}` | `[]`, in time order |
| captions | `style` | object | Required for drawn, refused for none |
| caption line | `text` | nonempty single-line string | Required, exact SRT and drawn text |
| caption line | `at` | time object | Required, first displayed frame |

A point's `x` and `y` are required nonnegative numbers in still pixels, with no defaults, within `0..width` and `0..height`. A rectangle has exactly `x`, `y`, `w`, `h`: required numbers in still pixels, `x, y >= 0`, `w, h > 0`, entirely within the still. No rotation or cropping coordinate space is inferred.

Every time object, `at` or `until`, is exactly one of:

| Keys | Types and unit | Default and meaning |
|------|----------------|---------------------|
| `word`, `occurrence` | exact token string, integer >= 1 | Both required; the specified occurrence's start in take timing order |
| `seconds` | nonnegative number, scene seconds | Required; already includes any lead |

A word time requires a take. A missing word or occurrence, time past scene end, or until at or before its at is refused. An event exactly at scene end resolves to the exclusive end frame and has no visible frame. A caption beginning there is refused because it would have no duration. Each kind's list must be nondecreasing by resolved time. Cursor and camera arrivals and caption starts additionally need distinct increasing frames; this avoids discarding an intermediate state or creating an empty caption. Callout order compares appearance times; their fade-outs may overlap independently.

Every string drawn or used as a family is nonempty and single-line, without controls. Any chip, label, or caption line actually drawn requires at least one font. Duplicate family/weight/style declarations are refused. Chip and callout labels use the first declared family and weight; drawn captions name their family explicitly. No font ships with the tool.

Colors are CSS hex strings of 3, 4, 6 or 8 hex digits after `#`; alpha follows RGB where present. All palette keys are optional:

| colors key | Default | Meaning |
|------------|---------|---------|
| `background` | `#0b1220` | Frame behind the centered still |
| `highlight` | `#ffd23f` | Callout border |
| `label_background` | `#111827` | Label fill |
| `label_text` | `#ffffff` | Label text |
| `chip_background` | `#080c14ee` | Title fill |
| `chip_text` | `#ffffff` | Title text |
| `cursor_fill` | `#111111` | Pointer fill |
| `cursor_stroke` | `#ffffff` | Pointer outline |
| `click_ripple` | `#ffd23f` | Ripple border |

Every drawn caption style key is required and has no default:

| Key | Type and unit | Meaning |
|-----|---------------|---------|
| `font` | family string from fonts | Caption typeface |
| `size` | positive number, CSS pixels | Font size |
| `weight` | integer 1 to 1000 | CSS weight |
| `color` | hex color | Text color |
| `background` | hex color or `none` | Caption fill or transparent |
| `padding` | nonnegative number, CSS pixels | Padding on all four sides |
| `radius` | nonnegative number, CSS pixels | Corner radius |
| `position` | `bottom` or `top` | Frame edge used for placement |
| `margin` | nonnegative number, CSS pixels | Edge distance; less than half frame height |
| `max_width` | positive number, CSS pixels | Maximum caption box width; at most frame width |

### Timing specification

`timing` shares `compose`'s `frame`, `take` or `duration`, `lead` and `tail`, including their requirements, defaults and refusals above. It shares caption lines and time objects exactly, and reads the same take record. Its only other top-level keys are `captions` and `marks`, both optional. `captions` permits only `lines`, default `[]`; `mode` and `style` are refused by name because nothing is drawn. `still`, `fonts`, `colors`, `chip`, `cursor`, `clicks`, `camera` and `callouts` are refused by name, as is every unknown key.

`marks` is a list, default `[]`, of objects with exactly two required keys: `name`, a nonempty single-line string without controls, unique within the list; and `at`, a time object as defined above. Marks may be in any time order and may share a time; output keeps specification order. A missing word or occurrence, a time past the scene end, or captions out of order or on the same frame are refused by the shared resolution. A mark with no frame drawn past its time inside the scene is refused by name, as [Arithmetic and motion](#arithmetic-and-motion) defines.

### Layer specification

An object with exactly four required keys:

| Key | Contents |
|-----|----------|
| `frame` | `width`, `height` and `fps`, with compose's types and bounds |
| `timing` | Exactly `path`, an absolute path to the timing.json written by `timing`, and `sha256`, its recorded lowercase SHA-256 |
| `fonts` | The same font declarations, types, defaults, signature checks and refusals as compose |
| `style` | Compose's ten drawn-caption style keys above, every one required, with the same types, bounds and refusals |

The timing file is read as strict UTF-8 JSON, with duplicate keys refused everywhere and its bytes checked against `timing.sha256`. Its keys must be exactly `spec_sha256`, `fps`, `frames`, `duration`, `lead`, `tail`, `marks`, `cues` and `files`. Its `fps` must equal `frame.fps`; its `frames` must be a positive safe integer. Layer duration is `frames / fps`. Frames are used as given, never resolved again from seconds, narration or an SRT.

Each cue has exactly `text`, `start_frame`, `end_frame`, `start` and `end`. Its text follows caption lines: a nonempty single-line string without controls. Frames are safe integers with `0 <= start_frame < end_frame <= frames`. Each cue starts strictly after the preceding cue starts, and no cue ends after the next starts; adjoining cues and gaps are valid. The recorded `start` and `end` seconds are retained, even when they differ from the frame times. Unknown keys and missing fields are refused at each specification level and on timing cues.

`style.font` must name a declared family even when there are no cues. A timing with no cues makes an empty transparent layer; its declared fonts are still copied.

## Arithmetic and motion

Let `L` be lead and `T` be `sample_count / sample_rate` or the explicit duration. A word's scene time is `L + word.start`. Scene length is `ceil((L + T + tail) * fps)` frames, duration `frames / fps`. An event at scene time `t` first appears on `ceil(t * fps)`. Use exact BigInt fractions of the JSON numbers for addition, comparison, multiplication and ceilings. Never take a binary floating-point floor or ceiling in frame resolution. At 30 fps, 4.1 resolves to frame 123 and 4.10000000000000001 to 124. Frame indices are authoritative; reported seconds approximate those fractions.

Timing uses the same scene length, cues and event frames as compose. Each mark returns `seconds` (scene time), `frame` and `frame_after = floor(t * fps) + 1` in exact rational arithmetic, the first frame strictly past its time (`video-render`'s `frames --select after`). On a frame boundary `frame_after = frame + 1`; between frames they agree. Refuse `frame_after >= frames`.

**Motion.** Maximum travel is 0.9 seconds for a cursor and 1 second for a camera. Start at `max(0, previous arrival frame, arrival frame - ceil(travel * fps))`, with the initial state arriving on frame 0. Hold the previous state until travel, arrive exactly at the cue, and set a zero-length first move on frame 0. For elapsed travel divided by travel length, clamped to `0..1`, ease by `4u^3` below 0.5 and `1 - (-2u + 2)^3 / 2` otherwise.

Fit the full still centered, with its aspect, rounded corners and shadow. Fit a camera rect at its aspect with a margin of 4% of the smaller frame dimension on each side. Target the rect center, clamping translation to the still edges throughout travel. Center any axis where the scaled still is smaller than the frame. Cursor, callout borders, labels and ripples follow the camera. Chip and drawn captions use frame coordinates.

Place each label from the rectangle and still alone. If either side offers 80 pixels, place the label 12 pixels beside the rectangle on the roomier side. Align tops unless under 48 pixels remain below, then align bottoms. Otherwise use the roomier space above or below with a 12-pixel gap if it holds 48 pixels; failing that use the still's top left. Cap width and height to the available room, clip overflow to keep the label within the still, and fade it with the callout.

**Opacity.** Before an appearance all elements are absent. From first frame `a` use `min(1, (n-a+1)/ceil(fade-in * fps))` with fade-in times of 0.4 seconds for chip, 0.35 for callouts, 0.12 for captions and 0.08 for ripples. From until frame `b`, bound opacity by `max(0, 1-(n-b+1)/ceil(0.3 * fps))`. Ripples instead expand from 0.4 toward 1.8 over 0.5 seconds, fading to zero while centered on the cursor's click-frame position.

**Captions.** In either mode each line occupies its first frame up to the next line's start, exclusive. Display text is never matched against the take’s words, so it may use a written address or number even if the take speaks it differently. With a take the last line ends at `min(frames, ceil((L + E + 0.6) * fps))`, where `E` is the latest word end. Without a take it ends at scene frames. Fade in, then disappear on the exclusive end frame to keep adjacent lines separate.

For SRT, convert `start_frame / fps` and exclusive `end_frame / fps` to milliseconds, rounding halves upward. Refuse a cue that collapses to zero milliseconds. Preserve text verbatim. Write `HH:MM:SS,mmm`, numbered from 1, UTF-8, LF and one empty line after each cue. No cues yields an empty file.
