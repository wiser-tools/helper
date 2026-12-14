# Markdown deck format (keynote-render)

Use Markdown with `sync --md` to edit a native Keynote deck. The heading numbers are labels. The order of the sections determines which Keynote slide receives each update.

## Example

```markdown
# Optional deck title

## Slide 1. Cover title

layout: title

On slide:

Cover title

Subtitle or deck tagline

Presenter notes:

What the presenter says on this slide.

## Slide 2. Body slide

layout: bullets
texts.subtitle: Lead-in line ending in a colon:

On slide:

- First bullet
- Second bullet

Closing rule line as plain prose after the list.

Presenter notes:

1. Takeaway: ...
2. ...

## Slide 3. Image-led

layout: photo
image: assets/diagram.png

On slide:

Short label over or under the visual

Presenter notes:

...
```

### Headings

- `## Slide N. Title` or `## Slide N: Title`, preferred; `N` is documentary (order is file order).
- `## Title` alone is also a slide boundary when it is not a reserved non-slide heading.

### Optional per-slide keys (before `On slide:`)

| Key | Meaning |
|-----|---------|
| `layout: <intent-or-master>` | Brand layout intent, or exact master name |
| `image: <path>` | Image path, absolute or relative to the markdown file |
| `texts.<key>: <text>` | Secondary text by brand semantic key or numeric index |

### Blocks

| Label | Holds |
|-------|-------|
| `On slide:` / `On-slide:` | Visible slide copy |
| `Presenter notes:` / `Notes:` | Presenter notes (not on the slide image) |
| `**Visual (full slide):** path` | Image path (course-shape style) |

### On-slide parsing

- A first line that restates the heading title is treated as the title, not a bullet.
- A short lead-in line ending in `:` before any list becomes `texts.subtitle` when no explicit `texts.subtitle` is set.
- List markers (`-`, `*`, `1.`) are stripped; each item becomes one body line. Keynote bullet masters turn newlines into bullets.
- Non-list prose lines stay as body lines (closing rules, short statements).
- Inline `**bold**` / `*italic*` / `` `code` `` markers are stripped for Keynote placeholders.

## Course decks and sync

Numbered course slides use the same format. An introductory `**Purpose:**` line is ignored. To select a master for a new slide, add `layout:` before the on-slide copy.

Sync matches slides by position, reports title mismatches and patches supplied content. It preserves the existing master. Named images replace the slide's existing images. Additional Markdown sections append slides. Trailing slides found only in Keynote are kept unless `--allow-delete` is supplied. Review `ops`, the applied changes and, after a patch, `archivePath` in the result.
