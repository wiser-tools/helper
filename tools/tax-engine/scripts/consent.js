/**
 * Plugin-copy consent for first-run installs.
 *
 * Same semantics as the base plugin's consent helper. A domain plugin cannot
 * import a file from another plugin, because the two are installed in separate
 * directories, so this tool carries the semantics itself. Node built-ins only.
 *
 * API:
 *   pluginRoot(fromFile) -> string | null
 *     Walk from the resolved script to the nearest enclosing tools/<tool>/.
 *     Return the helper's realpath only for a real tools directory with a
 *     regular TOOLS.md beside it.
 *   parsedInstallFlag(argv, valueFlags) -> boolean
 *     True when argv carries a bare --install that is not the value of a flag
 *     in valueFlags. Does not read process.argv.
 *   flagAuthorised(install, env) -> boolean
 *     True when the tool's parsed install flag is true, or WISER_ALLOW_INSTALL=1
 *     in env (process.env when env is omitted). Does not read process.argv.
 *     A value whose text is --install is not consent.
 *   installAuthorised(fromFile, install, env) -> boolean
 *     True when flagAuthorised(install, env), or when .wiser-consent at the
 *     plugin root records a realpath equal to the current plugin root. A
 *     missing, unreadable, or mismatched marker is not consent. help never
 *     calls this.
 *   writeConsent(fromFile, tool, install, env) -> void
 *     When flagAuthorised(install, env), write .wiser-consent at the plugin
 *     root: one JSON object with realpath, date (YYYY-MM-DD), and the tool
 *     that wrote it, mode 0600. A mismatched marker is overwritten. Called at
 *     the moment an authorised install runs, so a survey check without
 *     --install never reaches it.
 */

import { randomUUID } from 'node:crypto';
import {
  closeSync, constants, fstatSync, lstatSync, openSync, readFileSync,
  realpathSync, renameSync, rmSync, writeFileSync
} from 'node:fs';
import { basename, dirname, join } from 'node:path';

const MARKER_NAME = '.wiser-consent';

export function pluginRoot(fromFile) {
  try {
    let dir = dirname(realpathSync(fromFile));
    for (;;) {
      const parent = dirname(dir);
      if (parent === dir) return null;
      if (basename(parent) === 'tools') {
        const root = dirname(parent);
        if (!lstatSync(parent).isDirectory() || !lstatSync(join(root, 'TOOLS.md')).isFile()) return null;
        return realpathSync(root);
      }
      dir = parent;
    }
  } catch {
    return null;
  }
}

/**
 * A bare `--install` in `argv`, ignoring tokens that belong to `valueFlags`.
 * The next word after a value flag is its value, including a value spelled
 * `--install`. This does not read `process.argv`.
 * @param {readonly string[]} argv
 * @param {ReadonlySet<string>} [valueFlags]
 * @returns {boolean}
 */
export function parsedInstallFlag(argv, valueFlags) {
  const flags = valueFlags || new Set();
  const values = new Set();
  for (let index = 0; index < argv.length; index += 1) {
    if (values.has(index)) continue;
    if (flags.has(argv[index])) values.add(index + 1);
  }
  for (let index = 0; index < argv.length; index += 1) {
    if (values.has(index)) continue;
    if (argv[index] === '--install') return true;
  }
  return false;
}

/**
 * @param {boolean} install the tool's parsed bare `--install`, never an argv scan
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {boolean}
 */
export function flagAuthorised(install, env) {
  const source = env || process.env;
  return install === true || source.WISER_ALLOW_INSTALL === '1';
}

export function installAuthorised(fromFile, install, env) {
  if (flagAuthorised(install, env)) return true;
  const root = pluginRoot(fromFile);
  if (!root) return false;
  try {
    const marker = join(root, MARKER_NAME);
    // A FIFO must reach fstat without waiting for a writer.
    const fd = openSync(marker, constants.O_RDONLY | (constants.O_NOFOLLOW || 0) | (constants.O_NONBLOCK || 0));
    try {
      const info = fstatSync(fd);
      if (!info.isFile()) return false;
      if (!constants.O_NOFOLLOW) {
        const entry = lstatSync(marker);
        if (!entry.isFile() || entry.dev !== info.dev || entry.ino !== info.ino) return false;
      }
      const data = JSON.parse(readFileSync(fd, 'utf8'));
      return typeof data?.realpath === 'string' && data.realpath === root;
    } finally {
      closeSync(fd);
    }
  } catch {
    return false;
  }
}

export function writeConsent(fromFile, tool, install, env) {
  if (!flagAuthorised(install, env)) return;
  const root = pluginRoot(fromFile);
  if (!root) return;
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const body = `${JSON.stringify({
    realpath: root,
    date: `${now.getFullYear()}-${month}-${day}`,
    tool
  })}\n`;
  try {
    const marker = join(root, MARKER_NAME);
    const temporary = `${marker}.tmp-${randomUUID()}`;
    const flags = constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | (constants.O_NOFOLLOW || 0);
    const fd = openSync(temporary, flags, 0o600);
    try {
      try {
        writeFileSync(fd, body);
      } finally {
        closeSync(fd);
      }
      renameSync(temporary, marker);
    } catch {
      rmSync(temporary);
    }
  } catch {
    // The authorised install still proceeds; the next tool will ask again.
  }
}
