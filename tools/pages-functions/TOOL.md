---
name: pages-functions
description: Compiles a site's functions folder offline into the three files needed to deploy a static site with Cloudflare Pages Functions.
runs: local
asks:
  - compile my Cloudflare Pages Functions locally
  - bundle the functions folder for a static Pages site
  - which routes did Wrangler include in the Pages bundle?
  - prepare the routing files for our Pages Functions upload
  - compile our Pages Functions without signing in to Cloudflare
  - which source files went into this Pages Functions build?
---

# Pages Functions

Run this tool through the person's helper before `cloudflare.pages.deploy_with_functions`. It compiles with pinned Wrangler 4.136.3 and Node.js 22 or newer. The build works offline without a Cloudflare sign-in. If the helper is absent, tell the person the functions could not be compiled on their machine.

## Commands

Run these commands from the installed tool directory. To locate it, see `helper/TOOLS.md`.

```sh
node scripts/pages-functions.js help
node scripts/pages-functions.js build --functions /abs/site/functions --assets /abs/site/dist --out /abs/work/functions-build
```

`help`, `--help` and `-h` print usage and exit 0 without installing anything. For a build, all three paths are required and absolute. Quote paths containing spaces. Checks use the real paths after resolving symlinks.

| Flag | What to supply |
|---|---|
| `--functions <dir>` | The existing functions directory with at least one route Wrangler can compile. |
| `--assets <dir>` | The existing static build directory. Wrangler receives it as `--build-output-directory` for routing. |
| `--out <dir>` | A missing or empty directory outside the tool. Neither input may contain the output or sit inside it. |
| `--install` | The person's consent to download missing dependencies. |

Unknown commands and flags are refused by name. There is no `--env` option.

## First install

The script imports its consent check from ../../lib/consent.js in the helper. That module belongs to `documentor/browser-runtime`. If Wrangler is missing and no valid consent is recorded, the tool stops before fetching anything. Relay its opening question verbatim. It names the download and explains that a yes also covers future Wiser installs, including after updates. On yes, repeat the same build with `--install`, or use `WISER_ALLOW_INSTALL=1` for an authorized unattended run. The tool reads nothing from stdin. With valid recorded consent it can install and build in one run.

Installation uses `npm ci` to fetch the pinned Wrangler and its dependencies from the npm registry. The install uses about 210 MB including the workerd runtime. Dependencies stay in the tool's `node_modules/` for reuse, and npm keeps its own cache. Explicit consent is recorded in a person-scoped `.wiser-consent` in the platform user-config directory and a matching copy marker where available. See `helper/RUNNING.md` for install consent.

## Build output

| File in the output directory | Contents |
|---|---|
| `_worker.bundle` | The compiled worker with empty metadata bindings. |
| `_routes.json` | Version 1 include and exclude rules. |
| `functions-filepath-routing-config.json` | Wrangler's file-path routing configuration. |
| `build.json` | Provenance with `tool`, `tool_version`, `wrangler`, canonical `functions` and `assets` paths, sorted `sources` entries of `{ path, sha256 }`, and UTC `built_at`. Hashes cover regular files under the functions directory, skipping hidden names and `node_modules`. |

A successful build exits 0 and prints one JSON object to stdout. It contains `ok: true`, canonical `out`, `files` with a name and byte count (`bytes`) for each of the four files, `routes` with `include` and `exclude`, the installed `wrangler` version and the number of hashed `sources`. On failure stdout is empty, stderr reports the problem and the exit code is 1. A Wrangler failure includes its exit status and diagnostic, including when the functions folder has no routes.

The deploy action uploads the first three files. It requires `build.json` as provenance and returns it without uploading it. Its recorded assets path must match the directory being deployed, and its functions directory must sit outside that directory. Compilation itself only prepares files. Configure any D1 binding on the Pages project with `cloudflare.pages.bind_d1`. The deploy action refuses bundles that carry bindings.

Wrangler runs in a fresh system temporary directory named with the prefix `wiser-pages-functions-`. It receives no Cloudflare credential. Its home, logs, working files and update cache stay there. Metrics and error reporting are off, and both registry settings for the update check point to a closed loopback port even on error. The tool removes the temporary directory on success or failure. An externally killed process can leave those files and compiled output until system cleanup. On Windows the profile and application-data paths also point inside the run. Windows execution is unverified.
