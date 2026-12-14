---
book: {{title}}
---

# {{heading}}

`publisher/book-publisher/TOOL.md` holds the input contract and command checks.
`book-config.yaml` holds this book's build settings.

## Standing

{{completionCondition}}

## Layout

| Path | Holds |
|------|-------|
| `chapters/` | Ordered chapter files, one per chapter |
| `assets/` | Assets the chapters reference |
| `book-config.yaml` | Build configuration read by the tool |
| `publish/` | Build outputs |
| `<does-this-thing>.playbook.md` | A plan for this book, per `wiser-expert/references/playbook.md` |
| `zArchive/` | Recovery, per `wiser-expert/references/conventions.md` Archives |

## Production requirements

{{productionRequirements}}

## Manuscript changes

{{manuscriptChanges}}
