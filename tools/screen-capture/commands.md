# Screen Capture command reference

Use these commands through the helper after applying the [host and permission checks](TOOL.md#quick-start). For any capture or redaction, apply the person's [privacy rules](TOOL.md#inputs).

## Usage

Prefix each command below with `python3 scripts/capture.py`. Each flag belongs only to the commands named. Values follow their flag as a separate argument. Unknown flags, positional extras and repeated single-use flags are refused. Only `--term` and `--region` repeat.

| Command | Required arguments and purpose |
|---------|--------------------------------|
| `help` | Print the complete usage. No extra arguments |
| `check` | Survey this interpreter, packages, programs and permissions. Never install |
| `windows --app [name]` | List that app's on-screen windows and its main window id |
| `size --app [name] --width [n] --height [n]` | Size its front window. Optionally position it with both `--x` and `--y`. Read back bounds and confirm it is the main window |
| `click --app [name] --x [n] --y [n]` | Move, pause 0.12 seconds, press the left button, pause 0.06 seconds and release |
| `move --app [name] --x [n] --y [n]` | Move the pointer. Use `--park` instead of both coordinates to park it |
| `key --app [name] --key [name]` | Send one supported key without modifiers |
| `still --app [name] --output [file.png]` | Capture the main window by its id, without a shadow |
| `record --app [name] --seconds [n] --output [file.mov]` | Record one window by its id, pointer shown, at the rate screencapture writes |
| `run --recipe [file.json] --output [new directory]` | Validate and execute one recipe, writing raw stills and a receipt |
| `compare --a [run directory] --b [run directory]` | Compare matching raw still ids in two existing run directories. Write no artifact |
| `redact --input [file] --output [file] --report [file.json]` | Redact a PNG or MOV/MP4, then check the written candidate before releasing the output |
| `verify --input [file] --report [file.json]` | Check a PNG or every frame of a MOV/MP4 as written. Change no input |

| Flag | Commands and effect | Default / bounds |
|------|---------------------|------------------|
| `--app [name]` | windows, size, click, move, key, still, record: exact app name | Required. Nonblank, no control characters |
| `--width [n]`, `--height [n]` | size: window dimensions in points | Both required. Positive integers |
| `--x [n]`, `--y [n]` | size: global position in points. Click/move: window-relative point | size: omitted keeps position, or give both signed integers. click/move: both finite and nonnegative, strictly below width/height |
| `--park` | move: pointer 60 points left of the window at its vertical middle | Off. Mutually exclusive with coordinates |
| `--key [name]` | key: one of `escape`, `return`, `tab`, `space`, `up`, `down`, `left`, `right` | Required. Lowercase. No modifiers or arbitrary typing |
| `--seconds [n]` | record: native recording duration | Required. Finite number greater than 0, at most 600 seconds |
| `--recipe [path]` | run: readable JSON file | Required. Absolute, resolved extension `.json` |
| `--a [path]`, `--b [path]` | compare: existing run directories, each containing `raw/` | Both required. Absolute |
| `--input [path]` | redact, verify: existing source file | Required. Absolute, resolved extension `.png`, `.mov` or `.mp4` |
| `--output [path]` | still: new PNG. Record: new MOV. Run: new directory. Redact: new PNG for a still or MP4 for video | Required for those commands. Absolute. Parent exists. Outside this tool |
| `--report [path]` | redact, verify: new JSON report | Required. Absolute. Parent exists. Outside this tool |
| `--term [text]` | redact, verify: email address, name or computer username to find. Repeat as [Inputs](TOOL.md#inputs) requires | None. Each nonblank. See [Inputs and redaction](TOOL.md#inputs) |
| `--region [x,y,w,h]` | redact only: exact rectangle in the decoded frame's pixels, bypassing fitting, on every frame. A still uses the image's own pixels | None. Repeatable. Nonnegative integer x/y, positive integer width/height, entirely within the input frame |
| `--fps [n]` | redact only, recordings only: decode and output rate | 30. Finite positive number. verify takes no rate flag |
| `--install` | windows, size, click, move, key, still, record, run, compare, redact, verify: authorize the pinned package install and finish the command | Off. Refused by check and help |
| `--help` | Print full usage before dependency checks. A desktop command on another operating system gives the macOS refusal first | Off. Top-level alias for help. Extra unknown flags are still refused |

### Driving a window

Supply click/move coordinates in window-relative points from the current top-left after activation, strictly inside the right and bottom edges. For a region, scale x and width by image pixel width / capture receipt `bounds.width`, and y and height by image pixel height / `bounds.height`. Give `--region` integer pixels. Only `size` uses global coordinates for position.

The tool activates the app before each action, including sizing and capture, and waits for an on-screen window even across desktop Spaces. Before each in-window pointer event it rechecks focus and hit-tests against the front-to-back list, including the menu bar, Dock and notifications. A covering window, even the app's own sheet or menu, refuses the event. Parking is outside the window and checks focus only. Use `move --park` or a recipe's `park` before capture to exclude the pointer. Recordings otherwise show it.

Keys go to the focused window of the frontmost app without a coordinate test. If the app’s largest layer-0 window changes after selection, **every key, including escape, is refused**. Ask the person to operate that window. If the selected window is unchanged but another visible window of this app overlaps it in front at any level, only `escape` may pass (`selected_window_in_front:false`), since another key could choose an item or accept a dialog. A nonoverlapping menu bar icon and fully transparent windows do not count. When the app's menu, dialog or sheet changes the main window or covers the click point, stop and ask the person to operate it, or correct the recipe before retrying. Otherwise continue with the selected window and its current bounds.

The tool always releases a pressed key or button, including on lost focus or interruption, with fallback to the app alone. If the app quits, a lone key-up still goes out to prevent a repeating key. Sending mouse-up to a different window could act on it, so the tool leaves the button down and stops. Ask the person to press and release the mouse button once before any retry.

### Recording a walkthrough

For scripted motion, start `record` in the background for the walkthrough's duration, drive the window with a `run` recipe or individual commands, then wait for `record` to exit and read its result before redaction. For a person-driven recording, tell them the duration first and wait for the recording to finish. For a still sequence, use `run`. Recipes have no recording step.

### Recipe JSON

```json
{
  "app": "TextEdit",
  "window": {"width": 900, "height": 650, "x": 100, "y": 80},
  "steps": [
    {"click": [120, 90]},
    {"move": [140.5, 100]},
    {"key": "escape"},
    {"park": true},
    {"wait_ms": 250},
    {"still": "after-dialog"}
  ]
}
```

The top-level object requires `app` and `steps`, accepts only optional `window`, and forbids duplicate JSON keys. `steps` is a list, which may be empty. Optional `window` requires numeric positive integer `width` and `height`. Signed integer `x` and `y` are optional together. No strings or booleans stand in for numbers. When `window` is present, sizing runs before the listed steps and counts as step 1 in `run.json`, in the receipt's `steps` count, and in `recipe stopped at step N`. Without `window`, step 1 is the first listed step.

Each step has exactly one of these keys, with no other fields:

| Step | Value and bounds |
|------|------------------|
| `click` | Two numeric, finite, nonnegative window-relative points `[x,y]`. Current bounds checked at execution |
| `move` | Same coordinate format and bounds as click |
| `park` | Literal `true` |
| `key` | One lowercase key from the flag's closed set |
| `wait_ms` | Integer from 0 to 60000 inclusive, not a boolean |
| `still` | Unique id, case-insensitive across the recipe. 1 to 80 ASCII letters, digits, hyphens or underscores, starting with a letter or digit |

The whole recipe is validated before any install, directory creation or action. During execution, it writes `raw/<id>.png` and `run.json`. Each attempted step records its kind, status and result. Still steps also record file and RGBA-pixel hashes and window geometry. The recipe's window id is the one selected by sizing, or by the first window action when sizing is absent. A later window action refuses when that id changes. A refused step stops later steps and leaves the receipt and any earlier raw captures for diagnosis. Correct the recipe or app state and retry in a new directory.

## Output

Except for help text, success is one JSON object on stdout and exit 0. Failure is stderr only, stdout empty, exit 1. A check finding is a refusal for redact/verify, whereas the dependency survey `check` still exits 0 with false fields.

| Command | Receipt or artifact |
|---------|---------------------|
| `check` | `ok`, `python`, `launching_app` (an app name or `unknown`, present whether or not either permission is granted), package records (`required`, `version`, `installed`), `programs`, permission objects. Absent permissions also name `app` and `pane` |
| `windows` | `ok`, `windows` (id, title, layer, bounds), `main` id or null |
| `size` | `ok`, actual `bounds` in points |
| `click`, `move` | `ok`, global `point` actually used |
| `key` | `ok`, `key` sent, `selected_window_in_front` |
| `still`, `record` | `ok`, window `id`, `bounds`, absolute `output`. Raw PNG or MOV |
| `run` | `ok`, `output`, `steps` count, `recipe_sha256`. `run.json` records the steps, hashes, geometry and refusals described under Recipe JSON, whose numbering includes sizing |
| `compare` | `ok`, per-id `stills` with `same_size`, `identical`, `differing_pixels`, `box`. `only_a`, `only_b`. It compares RGBA pixels, not file hashes. Unequal sizes yield null count/box and both sizes. Identical images yield zero and null box |
| `redact` | `ok`, `output`, `kind`, `frames`, `frames_with_found_box`, `frames_added_by_tracking`, region count, `check`, stage `seconds`, video `colour_tags` (null for stills), `report`, engine `versions` |
| `verify` | `ok`, `kind`, `check`, `report`, stage `seconds`, engine `versions`. No changed image/video |

A file-processing report has `ok`, `kind`, `frames`, `distinct_frames`, `hits_per_engine` and `hits`. A check with no readable match has zero counts for `vision` and `tesseract` and an empty hits list. It is a check of these matchers, not proof that all private content is absent. Report and comparison boxes are exclusive `[left, top, right, bottom]`. `--region` instead takes `x,y,width,height`.

## Troubleshooting

Read the message on stderr, then correct the named input, host or state. The helper's running guide is `helper/RUNNING.md`. For permissions use [Quick Start](TOOL.md#quick-start) before asking the person to change settings.

| Message | What to do |
|---|---|
| `unknown command` | Read help and use a listed command |
| `unknown option` | Read that command's flags. Remove the extra argument |
| `[flag] was repeated` | Give it once. Only term and region repeat |
| `[flag] needs a value` | Supply a separate value argument |
| `[flag] is required` | Supply it from the command table |
| `macOS is required for this command` | Run on macOS. See the declared platform gap |
| `--app must be a nonblank app name without control characters` | Use the exact macOS app name |
| `[field] has an invalid numeric value` | Use the flag or recipe bounds above |
| `move needs either --x and --y or --park` | Give both coordinates or park alone |
| `unsupported --key` | Use a listed lowercase key without modifiers |
| `--seconds must be greater than 0 and at most 600` | Choose a finite duration greater than zero and at most 600 |
| `--output must resolve to .png` | Use a new PNG path |
| `--output must resolve to .mov` | Use a new MOV path |
| `--recipe must resolve to JSON` | Use a readable `.json` file |
| `recipe is not readable JSON` | Correct the JSON and its file permissions |
| `JSON repeats a key` | Give every key once |
| `recipe needs app and steps, with optional window only` | Use only the required fields and optional window |
| `window needs width and height, with optional x and y only` | Give dimensions and no other fields beyond optional x/y |
| `window x and y must be given together` | Give both or omit both |
| `recipe window values must be numbers` | Use JSON numbers within the stated integer bounds |
| `recipe steps must be a list` | Use a JSON array |
| `each recipe step must have exactly one known key` | Use one step kind per object |
| `recipe click and move need two numbers` | Use `[x,y]` with numeric values |
| `recipe park must be true` | Use literal `true` |
| `recipe wait_ms must be an integer from 0 to 60000` | Use a JSON integer in range |
| `still id must be unique (case-insensitive)` | Follow the id bounds and choose a new id |
| `unknown recipe step` | Use click, move, park, key, wait_ms or still |
| `--term is empty` | Supply nonblank text, or omit that term |
| `--fps must be finite and positive` | Use 30 unless another positive rate is needed |
| `--fps applies to recordings` | Omit fps for stills |
| `--region must be x,y,w,h` | Use nonnegative integer x/y and positive width/height |
| `--region falls outside the image` | Use the input's pixels, which for a still are the image's own pixels. Apply Driving a window's conversion for points |
| `--input must resolve to PNG, MOV or MP4` | Convert to a supported format first |
| `--output must be PNG for a still or MP4 for a recording` | Match the output format to the input kind |
| `input, output and report must be different files` | Choose distinct new destinations |
| `[path] must be absolute` | Pass a full absolute path |
| `path cannot be resolved` | Repair permissions or the loop, then retry |
| `path cannot be screened` | Check folder permissions |
| `[path] names the connector key` | Choose a work file outside credential storage |
| `[path] is in the credential directory` | Choose a work file outside it |
| `[path] identifies a file in the credential directory` | Hard link identifies a reserved file. Choose a different work file |
| `[path] cannot screen the credential directory` | Reserved directory cannot be inspected. Repair its permissions. Do not bypass the screen |
| `[path] resolves inside the tool` | Choose a work destination in the person's project |
| `[path] already exists` | Use a new destination. Nothing is overwritten |
| `[path] parent is absent` | Create the declared work directory first |
| `[path] is not a readable file or directory` | Check the source path and permissions |
| `packages missing` | The pinned cache is absent or incomplete and install consent is missing. Say the opening question to the member word for word. Hosts, paths and flags are details for acting on their answer, per [Quick Start](TOOL.md#quick-start) |
| `wheel install failed` | Remove the named incomplete `.venv`, check `python3 -m venv`, wheel support and writability, then retry with consent |
| `the .venv interpreter is incomplete` | Remove the incomplete `.venv` and retry an authorized install as described in [setup](SETUP.md#2-packages) |
| `missing tesseract` | Make `tesseract --version` pass per [Dependencies](TOOL.md#dependencies) |
| `missing ffmpeg` | Make `ffmpeg -version` pass per [Dependencies](TOOL.md#dependencies) |
| `ffmpeg has no libx264 encoder` | Make `ffmpeg -hide_banner -encoders` list `libx264`, then retry |
| `missing ffprobe` | Make `ffprobe -version` pass per [Dependencies](TOOL.md#dependencies) |
| `missing screencapture` | Make `command -v screencapture` pass |
| `Screen Recording permission is required` | The person grants the named app that permission in the named pane |
| `Accessibility permission is required` | The person grants the named app that permission in the named pane |
| `window list unavailable` | Grant Screen Recording and retry |
| `no on-screen layer-0 window for the named app` | App has no eligible window or its name is wrong. Open its window and confirm the exact app name |
| `System Events sizing failed` | Sizing failed or macOS denied it. Apply the [app-name decision](TOOL.md#inputs) first. For a permission failure, grant Accessibility and, when requested, Automation to the launching app |
| `System Events returned invalid bounds` | Sizing readback is malformed. Check Accessibility and retry |
| `window bounds differ from the requested size or position` | App rejected size/position, often its minimum size. Use dimensions the app supports |
| `the sized window is not the app's main window` | Front window and largest window differ. Close the app's other windows and retry |
| `app could not be activated` | App is not running or activation failed. Apply the [app-name decision](TOOL.md#inputs) before opening the named app or retrying |
| `named app is not frontmost with a window on screen` | The app did not come forward with a window on screen, such as one that is minimized. Restore its window and retry |
| `named app is not frontmost` | Focus changed or activation failed. Bring it forward and retry after checking state |
| `the app's main window changed during the recipe` | Another largest layer-0 window replaced the chosen id. A key is refused before sending. Follow Driving a window's menu, sheet and dialog decision. Retry only with a corrected recipe or app state in a new directory |
| `another window covers that point` | Menu bar, Dock, notification or window, including the app's own menu or sheet, won the hit test. Follow Driving a window's menu, sheet and dialog decision for the app's own window. For another obstruction, clear it and recheck the target |
| `another window of the app is in front of the selected one` | A dialog or another window of the app is in front, and the key is not escape. Close it with `escape` or ask the person to operate it, then retry |
| `the app quit while a button was pressed` | The app ended while the mouse button was down. No mouse release was sent elsewhere. Ask the person to press and release the mouse button once by hand before any retry |
| `point is outside the window` | Recalculate window-relative points |
| `mouse event could not be created` | macOS failed to create an event. Check Accessibility and retry |
| `keyboard event could not be created` | macOS failed to create a key event. Check Accessibility and retry |
| `screencapture failed` | Check Screen Recording, the window and destination |
| `screencapture wrote no file` | Check Screen Recording and retry |
| `recipe stopped at step N` | Inspect run.json at that step, correct state or recipe, retry in a new directory. Earlier actions are not undone |
| `run has no raw directory` | Select a directory containing raw stills |
| `run has an invalid still id` | Use an unmodified run |
| `Vision cannot open a frame` | Check the input image |
| `Vision OCR failed` | Confirm macOS supports Vision and retry |
| `Tesseract OCR failed` | Check `tesseract --version` and that the frame is readable |
| `parallel OCR failed` | A worker error other than the tool's own refusal. A worker's Vision, Tesseract or frame-size refusal reaches the caller by its own message. Check pinned packages and readable input frames. Use the specific message's row for the tool's own refusal |
| `[operation] could not start` | Video decode, encode or colour operation could not launch. Check `ffmpeg -version` and `ffprobe -version` |
| `[operation] failed` | Check format, directory permissions, disk space and FFmpeg's libx264 support |
| `video decoded to zero frames` | Empty video or unsuitable decode rate. Check duration and redaction fps. Verify accepts no fps |
| `frame dimensions changed` | Recording dimensions vary. Normalize dimensions before redaction |
| `encoded video frame count changed during decode` | Written candidate lost or gained frames. Output is withheld. Check FFmpeg and retry |
| `redaction check found readable content` | Output is withheld. Inspect report `hits` and follow the repair decision under [Redaction and its limits](TOOL.md#redaction-and-its-limits) |
| `output check found readable content` | Inspect report `hits` and follow the repair decision under [Redaction and its limits](TOOL.md#redaction-and-its-limits) |
| `--output appeared during the run` | Another writer took the name. Choose a fresh output and report name |
| `processing failed or was interrupted` | Unhandled file, native or interruption error. Its body is suppressed. Check input, package cache, permissions and disk space, then retry |
