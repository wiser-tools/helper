---
name: image
description: Applies local edits to an existing image or composites an overlay over a base image, and writes the result as a PNG, JPEG, or WEBP
version: 0.4.0
runs: local
asks:
  - crop this photo to a square
  - convert my screenshot to WebP
  - resize this banner to 1200 pixels wide
  - put our watermark over the corner of this photo
  - adjust the saturation of this product image
  - center this cutout on a transparent canvas
---

# Image

Both commands need Wiser's local helper because sharp is a native package that reads and writes images on the person's machine. Without the helper, say which edit or composite needs it and which image it would have written. Point to `helper/RUNNING.md` for setup, leave that file unmade and continue independent work.

Use `edit` to crop a photograph to a frame, convert a screenshot, adjust colour or place a cutout at measured coordinates on an empty canvas. Use `compose` for two existing images, such as a prepared watermark over a photograph. Neither operation generates artwork. For changes to what a picture depicts, use `illustrator/media-generator`. Render vector, HTML, Mermaid or a live page at the intended size with `documentor/render` (`svg`, `html`, `mermaid`, `url` respectively). For video use `illustrator/video-edit`. If the requested operation is unclear, ask before changing the image.

## Running an image command

Call the helper's `run_tool` with tool `image`, script `image.js` and the arguments below. The shell equivalent starts in this tool's directory. No arguments, `help`, `--help` or `-h` print usage. Use `edit help` or `compose help` for one command (also `--help` or `-h`). Help exits 0 without loading sharp.

```bash
node scripts/image.js edit --file /work/photo.png --output /work/photo-card.jpg --crop 1200x1200 --resize 600x600
node scripts/image.js compose --base /work/photo-card.jpg --overlay /work/watermark.png --output /work/marked.png
```

A successful edit or composite writes one image and prints one JSON object to stdout, exit 0. A refusal leaves stdout empty, explains the cause on stderr and exits 1. Installation progress, a clipped placement or a stretched overlay can also reach stderr on success. Use the exit code to distinguish a note from a failure.

**First use.** Node 18 or newer and the tool's lockfile are required. The lockfile pins sharp at 0.33.5 and its platform dependencies. If they are missing, tell the person what will be fetched from the npm registry, the estimated installed size (about 17 MB) and where it goes. Install only with their yes under `helper/RUNNING.md` because the download changes their machine. If the helper cannot save the yes, it reports that consent may be needed next time. Both commands accept `--install` to authorize that run. An unattended run can carry consent with `WISER_ALLOW_INSTALL=1`, and later runs can use recorded consent. The installer reads no answer from stdin. It uses the lockfile in the tool directory, records consent and can write npm's cache and logs. An unwritable tool directory, a failed install, mismatched or missing manifests, or a missing sharp manifest after install stops the run. Check the directory permissions, Node version and shipped files before retrying. Neither command accepts `--env` or reads credentials. After installation, image work is local, uses no network and has no per-run charge.

**Paths and replacement.** Supply absolute paths so a change of working directory cannot select the wrong file. Name the destination file, including its extension. A directory at that path is refused. Use the work folder in the owning root. Both commands refuse destinations resolving inside this tool, including aliases, to protect its installed files. Missing output parents are created when writing. Existing files require the specific permission below. Name what would be lost and use a fresh output when the earlier version is needed. The tool makes no backup.

| Destination | Permission |
|---|---|
| New file outside the tool | Neither flag |
| Separate existing output, either command | `--overwrite` permits replacing that file |
| `edit` output resolving to the input path | Refused even with `--overwrite`. Choose a separate file and keep the original until the result is checked |
| `compose` writing to the base | `--confirm` permits flattening the overlay onto the base. The original cannot be recovered from the composite |

Usage and replacement checks precede dependency installation and image decoding. Unknown commands and unknown options are refused so a typo cannot silently drop an operation or change its destination. Pass each value flag once with its value. `compose` also refuses stray positional arguments.

## What it writes

| What | Where |
|---|---|
| Edited or composited image | See **Paths and replacement** under [Running an image command](#running-an-image-command) for output files, and [compose](#compose) for writing back to `--base` with `--confirm`. |
| Node packages | `node_modules/` in this tool’s directory, from `registry.npmjs.org`. **First use** gives the pinned version, size and npm cache and log writes. |
| Install consent | Installs follow `helper/RUNNING.md`, which says what consent records. |

## edit

`node scripts/image.js edit --file <path> --output <path> [operations] [--overwrite] [--install]`

`--file` must be an existing decodable raster file outside the tool, including after resolving links. Supported inputs are PNG, JPEG, WEBP, GIF, AVIF and TIFF. An SVG path is refused because flattening it at its declared size can lose fonts or detail. `--output` is required. Its resolved extension chooses the encoder (case-insensitive). PNG uses compression level 9, JPEG (`.jpg`, `.jpeg`) and WEBP use quality 90. JPEG flattens transparency. With no operations, the run simply re-encodes the image.

Operations run in the order below regardless of argument order. Each uses the dimensions the previous step left. Omit an operation to leave that property alone.

| Option, in execution order | Effect and valid values |
|---|---|
| `--rotate N` | Clockwise 90, 180 or 270 degrees. A quarter turn swaps width and height before cropping. |
| `--crop WxH` | Centre crop. Each dimension clamps to the available pixels. |
| `--resize WxH` | Stretch to exactly those dimensions. Crop to the target aspect ratio first to avoid distorting the subject unless stretching was requested. |
| `--grayscale` | Convert to single-channel gray. |
| `--blur N` | Gaussian blur, 0.3–1000 inclusive. |
| `--brightness N` | Multiply brightness by a positive factor. Below 1 darkens, above 1 lightens, 1 is neutral. |
| `--contrast N` | Multiply contrast by a positive factor around mid-gray (128). Default 1. |
| `--sharpness N` | Range 1–11. Default 1. Sharpens by N minus 1 when that difference reaches 0.000001. Use blur to soften. |
| `--canvas WxH` | Place the edited pixels without scaling on a transparent frame of exactly this size. Requires PNG or WEBP to preserve alpha. |
| `--at X,Y` | Top-left position in whole pixels on that canvas, default `0,0`. Negative coordinates are valid. Without `--canvas` there is no frame to position against and the run refuses. |

Sizes are two positive whole numbers (e.g. `1440x810`). Offsets use a comma (e.g. `120,-40`). Numeric adjustments use plain unsigned decimals without units or exponents. Malformed dimensions, offsets and out-of-range adjustments are refused.

Pixels extending outside the canvas are clipped. The tool preserves the frame and the placed image's scale and reports the clipped dimensions on stderr. If this was unintended, check the offset against the **edited** image and adjust placement, resize or ask about a larger canvas. Never enlarge it on a guess. If X or Y starts past the right or bottom edge (including on that edge), the run refuses before opening the image. A wholly off-frame placement to the left or top refuses once edited dimensions are known, because a blank file could be mistaken for a finished picture.

### Result

```json
{"output":"/work/photo-card.jpg","format":"jpeg","width":600,"height":600,"sourceWidth":1800,"sourceHeight":1400,"bytes":48213}
```

`output` is the resolved file path. `format` is `png`, `jpeg` or `webp`. `width` and `height` measure the written image (the frame on a canvas run), `sourceWidth` and `sourceHeight` the original, and `bytes` the written file size.

## compose

`node scripts/image.js compose --base <path> --overlay <path> [--output <path>] [--overwrite] [--confirm] [--install]`

`--base` and `--overlay` are required absolute paths to existing decodable images. The base supplies the pixel dimensions. The overlay stretches edge to edge, without preserving aspect ratio. Prepare it at the base's shape to avoid distortion. There are no position, offset, scale, opacity or blend options. Prepare those features in the artwork itself, rendering words, shapes or gradients to a transparent overlay first. Run once per base for a batch, or once per layer using the previous result as the next base.

The overlay is drawn at full strength over the base. Its alpha determines how much of the base shows through. An opaque overlay hides the base. PNG (compression 9) preserves any remaining transparency. JPEG (quality 90) turns transparent pixels black. Use PNG when no format was requested. Only `.png`, `.jpg` and `.jpeg` destinations are accepted, including the base's extension for an in-place run.

Omitting `--output` writes back to the base. Naming the base explicitly or through another path to the same file also counts as in-place. Without `--confirm` the command stops and names the base at risk. `--overwrite` alone cannot authorize that loss. Conversely, `--confirm` alone cannot replace an occupied separate output. The command never prompts on stdin. It encodes the whole image before creating missing parent directories and writing the result, so an encoding failure leaves the base intact.

### Result

| Field | Meaning |
|---|---|
| `base`, `overlay` | Resolved input paths |
| `output`, `inPlace` | Resolved destination and whether it identifies the base |
| `format`, `width`, `height` | `png` or `jpeg`, and the base's dimensions in pixels |
| `overlayResized` | True if either overlay dimension differed. A note on stderr gives both sets of dimensions |
| `bytes` | Written file size |

## Troubleshooting

For a path-resolution refusal, check the named file, readable ancestors and symbolic links. For a read or decode error, open the named input as an image. A filename extension alone cannot establish its format, and a base without positive dimensions cannot size an overlay. For an operation or extraction failure during placement, check the edited dimensions, the portion remaining on canvas and the imaging library's allocation limits. For a composite encoding failure, check that both inputs decode. For a directory or write failure, verify that every parent is or can be a writable directory and the requested image fits in memory. An unsuccessful run returns no success JSON.
