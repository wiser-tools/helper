import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { constants } from 'node:fs';
import { lstat, open, readFile, readdir, realpath } from 'node:fs/promises';
import { delimiter, dirname, isAbsolute, join, parse, sep } from 'node:path';
import { helperDir, installations, isInstalled } from './installations.mjs';
import { resultLimit } from './tools.mjs';

export const toolsDir = join(helperDir, 'tools');
const outputLimit = 100_000;
const timeout = 10 * 60_000;

async function requireDirectory(path) {
  if (!(await lstat(path)).isDirectory()) throw new Error('Expected an installed directory');
}

function installedDir(name, base, allowLibrary = false) {
  if (typeof name !== 'string' || !isInstalled(name)) throw new Error('Unknown tool');
  const entry = installations.get(name);
  if (entry.library && !allowLibrary) throw new Error('Unknown tool');
  return join(base, entry.library ?? name);
}

async function toolDir(name, base, allowLibrary) {
  const path = installedDir(name, base, allowLibrary);
  await requireDirectory(base);
  await requireDirectory(path);
  return path;
}

export async function readPage(name, base = toolsDir) {
  const dir = await toolDir(name, base, true);
  const entry = installations.get(name);
  if (entry.library) return entry.page;
  const page = join(dir, 'TOOL.md');
  if (!(await lstat(page)).isFile()) throw new Error('Invalid TOOL.md');
  return readFile(page, 'utf8');
}

async function manifestFiles(base) {
  const path = join(dirname(base), 'BUILD-MANIFEST.json');
  const unreadable = new Error('This helper has no readable build manifest, so it serves no tool files.');
  try {
    const entry = await lstat(path, { bigint: true });
    if (!entry.isFile()) throw unreadable;
    const handle = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
    try {
      const stat = await handle.stat({ bigint: true });
      if (!stat.isFile() || stat.dev !== entry.dev || stat.ino !== entry.ino) throw unreadable;
      const manifest = JSON.parse(await handle.readFile('utf8'));
      const files = manifest?.files;
      if (!files || typeof files !== 'object' || Array.isArray(files) || !Object.hasOwn(manifest, 'files')) throw unreadable;
      return files;
    } finally {
      await handle.close();
    }
  } catch {
    throw unreadable;
  }
}

export async function readToolFile(name, path, base = toolsDir, limit = resultLimit) {
  try {
    const files = await manifestFiles(base);
    const dir = installedDir(name, base);
    if (typeof path !== 'string' || !path.length || path.length > 1024 || /[\\:\0]/.test(path))
      throw new Error('Invalid tool file path');
    const segments = path.split('/');
    if (segments.some(part => !part || part === '.' || part === '..')) throw new Error('Invalid tool file path');
    const key = 'tools/' + name + '/' + path;
    if (!Object.hasOwn(files, key))
      throw new Error(path + ' is not a file this tool shipped with, so the helper does not serve it.');

    // Mirror lib/files.mjs privatePath in the standalone helper, including directory names.
    const privateName = /^(?:\.env|credentials?(?:\.|$)|id_(?:rsa|dsa|ecdsa|ed25519)(?:\.|$))|\.(?:pem|key|p12|pfx)$/i;
    const forbidden = part => privateName.test(part) || !part || part.startsWith('.') || part.toLowerCase() === 'node_modules';
    if (segments.some(forbidden)) throw new Error('Invalid tool file path');

    await requireDirectory(base);
    await requireDirectory(dir);
    const root = await realpath(dir);
    let folder = root;
    for (const segment of segments.slice(0, -1)) {
      folder = join(folder, segment);
      await requireDirectory(folder);
    }
    const file = join(folder, segments.at(-1));
    const entry = await lstat(file, { bigint: true });
    if (!entry.isFile() || entry.nlink !== 1n) throw new Error('Expected a regular file with one link');
    const resolved = await realpath(file);
    if (!resolved.startsWith(root + sep) || resolved.slice(root.length + 1).split(sep).some(forbidden))
      throw new Error('Invalid tool file path');

    const handle = await open(resolved, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
    try {
      const stat = await handle.stat({ bigint: true });
      if (!stat.isFile() || stat.nlink !== 1n || stat.dev !== entry.dev || stat.ino !== entry.ino)
        throw new Error('Expected a regular file with one link');
      if (stat.size > 4 * limit) throw new Error('Tool file exceeds the byte limit of ' + (4 * limit));

      // Read one byte beyond the measured size to detect growth without buffering an unbounded file.
      const size = Number(stat.size);
      const bytes = Buffer.alloc(size + 1);
      let used = 0;
      while (used < bytes.length) {
        const { bytesRead } = await handle.read(bytes, used, bytes.length - used);
        if (!bytesRead) break;
        used += bytesRead;
      }
      if (used !== size) throw new Error('Tool file changed while reading');
      const content = bytes.subarray(0, used);
      if (createHash('sha256').update(content).digest('hex') !== files[key]?.sha256)
        throw new Error(path + ' has changed since the helper was installed, so the helper does not serve it.');
      if (content.includes(0)) throw new Error('Tool file contains a NUL byte');
      let text;
      try { text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(content); }
      catch { throw new Error('Tool file is not valid UTF-8'); }
      if (text.length > limit) throw new Error('Tool file has ' + text.length + ' characters, over the limit of ' + limit);
      return text;
    } finally {
      await handle.close();
    }
  } catch (error) {
    if (error.syscall) throw new Error('Cannot read tool file');
    throw error;
  }
}

export async function listTools(base = toolsDir) {
  let entries;
  try {
    await requireDirectory(base);
    entries = await readdir(base, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  const names = entries.filter(entry => entry.isDirectory() && isInstalled(entry.name) && !installations.get(entry.name).library)
    .map(entry => entry.name).sort();
  return Promise.all(names.map(async name => {
    const { expert } = installations.get(name);
    const page = await readPage(name, base);
    const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(page);
    const description = frontmatter && /^description:[ \t]+(.+)$/m.exec(frontmatter[1]);
    if (!description) throw new Error('Missing TOOL.md description for ' + name);
    return { name, expert, description: description[1].trim() };
  }));
}

// Interpreter probes run with a small environment, no stdin and no stderr, in their own process group (on Windows,
// as one process), and are killed as a whole when they overrun or the call is cancelled, so a wrapper that forks
// cannot hold the call open.
const probeEnvironment = name => /^(?:PATH|HOME|USERPROFILE|SYSTEMROOT|WINDIR|PATHEXT|TMPDIR|TEMP|TMP|LANG|LC_ALL|LOCALAPPDATA|APPDATA|PYENV)$|^(?:PYENV|ASDF)_/i.test(name);
function probeOutput(file, args, { signal, timeout = 10_000, cwd }) {
  return new Promise(resolve => {
    const group = process.platform !== 'win32';
    const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => probeEnvironment(name)));
    let child;
    try {
      child = spawn(file, args, { cwd, env, shell: false, detached: group, stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true });
    } catch { resolve(undefined); return; }
    let text = '', done = false;
    const finish = value => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', stop);
      child.stdout.destroy();
      resolve(value);
    };
    function stop() {
      try {
        if (group && child.pid) process.kill(-child.pid, 'SIGKILL');
        else child.kill('SIGKILL');
      } catch {}
      finish(undefined);
    }
    const timer = setTimeout(stop, timeout);
    signal?.addEventListener('abort', stop, { once: true });
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', chunk => { if (text.length < 65_536) text += chunk; });
    child.once('error', () => finish(undefined));
    child.once('close', code => finish(code === 0 ? text : undefined));
  });
}

// What an interpreter reports: its minor version and the executable that answered, written as UTF-8 bytes whatever
// the console's code page, so a path outside ASCII arrives intact.
const probe = 'import sys; sys.stdout.buffer.write(("%d.%d\\n" % sys.version_info[:2] + (sys.executable or "") + "\\n").encode("utf-8", "surrogateescape"))';
async function report(file, options) {
  const text = await probeOutput(file, ['-I', '-c', probe], options);
  const match = text !== undefined && /^3\.(0|[1-9]\d*)\r?\n(.+?)\r?\n?$/.exec(text);
  return match && isAbsolute(match[2]) ? { minor: Number(match[1]), executable: match[2] } : undefined;
}

// The interpreter name a PATH entry offers, or undefined. Windows runs only an .exe without a shell, and matches names in any case.
export function interpreterName(file, windows = process.platform === 'win32') {
  const name = windows ? /^(.+)\.exe$/i.exec(file)?.[1]?.toLowerCase() : file;
  if (name === undefined) return;
  if (/^python3\.(0|[1-9]\d*)$/.test(name) || name === 'python3' || windows && name === 'python') return name;
}

// The installs the Windows launcher lists with `py -0p`: a line per install, " -V:3.12 *" (or " -3.12-64") then its absolute path.
export function launcherInstalls(text) {
  const installs = [];
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*-(?:V:)?3\.(0|[1-9]\d*)(?:-(?:32|64|arm64))?\s+(?:\*\s+)?(.+?)\s*$/.exec(line);
    if (match && isAbsolute(match[2])) installs.push({ name: 'py -V:3.' + match[1], file: match[2], minor: Number(match[1]) });
  }
  return installs;
}

// A tool that declares requires-python runs with the newest python3.N in its range, then python3, each judged by the
// version it reports. Candidates come from absolute PATH entries in PATH order, every copy of a name, and on Windows
// also from the installs the py launcher lists; a zero-byte Windows app alias is skipped, so the Store never opens.
// The first probe runs from the filesystem root, so no version file above the helper picks a pyenv or asdf version.
// The executable that answered is then probed again from the tool's own folder, where it will run, and is used only
// if it reports itself and a version in range. The caller never names the interpreter.
export async function pythonFor(entry, path = process.env.PATH ?? '', { signal, timeout, cwd = helperDir, windows = process.platform === 'win32' } = {}) {
  if (!entry.python) return windows ? 'python' : 'python3';
  signal?.throwIfAborted();
  const { range, min, below = Infinity } = entry.python;
  const root = parse(cwd).root, inRange = minor => minor >= min && minor < below;
  const found = [], tried = [];
  let launcher;
  for (const dir of path.split(delimiter).filter(dir => dir && isAbsolute(dir))) {
    let names;
    try { names = await readdir(dir); } catch { continue; }
    for (const file of names.sort()) {
      if (windows && /^py\.exe$/i.test(file)) launcher ??= join(dir, file);
      const name = interpreterName(file, windows);
      if (name === undefined) continue;
      const minor = /^python3\.(\d+)$/.exec(name)?.[1];
      if (minor !== undefined && !inRange(Number(minor))) continue;
      if (windows && (await lstat(join(dir, file)).catch(() => undefined))?.size === 0) {
        if (!tried.includes(name + ' is an app alias')) tried.push(name + ' is an app alias');
        continue;
      }
      found.push({ name, file: join(dir, file), minor: minor === undefined ? undefined : Number(minor) });
    }
  }
  if (launcher) {
    const listed = await probeOutput(launcher, ['-0p'], { signal, timeout, cwd: root });
    signal?.throwIfAborted();
    if (listed !== undefined) found.push(...launcherInstalls(listed).filter(({ minor }) => inRange(minor)));
  }
  const rank = ({ name, minor }) => minor !== undefined ? 1000 - minor : name === 'python3' ? 2000 : 3000;
  // A stable sort keeps PATH order within each name, and PATH ahead of the launcher's list for a version.
  for (const { name, file } of found.sort((a, b) => rank(a) - rank(b))) {
    const answer = await report(file, { signal, timeout, cwd: root });
    signal?.throwIfAborted();
    let note = answer ? name + ' is 3.' + answer.minor : name + ' did not report a version';
    if (answer && inRange(answer.minor)) {
      const check = await report(answer.executable, { signal, timeout, cwd });
      signal?.throwIfAborted();
      if (check && inRange(check.minor) && check.executable === answer.executable) return answer.executable;
      note = name + ' did not report the same Python from the tool folder';
    }
    if (!tried.includes(note)) tried.push(note);
  }
  throw new Error('This tool needs Python ' + range + ', and no interpreter on PATH matches'
    + (tried.length ? ': ' + tried.join(', ') + '.' : ': none of python3 or python3.N in range is on PATH.'));
}

// Continue draining both pipes after reaching their limits so a noisy child can exit.
function capture(stream) {
  let text = '';
  let truncated = false;
  stream.setEncoding('utf8');
  stream.on('data', chunk => {
    const room = outputLimit - text.length;
    if (chunk.length > room) truncated = true;
    text += chunk.slice(0, room);
  });
  return () => {
    if (!truncated) return text;
    const note = '\n[truncated to 100,000 characters]';
    const prefix = text.slice(0, outputLimit - note.length).replace(/[\uD800-\uDBFF]$/, '');
    return prefix + note;
  };
}

export async function runTool({ tool, script, args }, base = toolsDir, signal) {
  const cwd = await toolDir(tool, base);
  if (typeof script !== 'string' || !script || /[/\\:\0]/.test(script) || script === '.' || script === '..') {
    throw new Error('script must name a file directly inside scripts/');
  }
  if (!Array.isArray(args) || !args.every(arg => typeof arg === 'string' && !arg.includes('\0'))) {
    throw new Error('args must be an array of strings without NUL characters');
  }
  const scripts = join(cwd, 'scripts');
  await requireDirectory(scripts);
  const file = join(scripts, script);
  if (!(await lstat(file)).isFile()) throw new Error('script must be a regular file directly inside scripts/');
  const group = process.platform !== 'win32';
  // A tool's scripts are Node or Python. Python runs with python3, or with an interpreter in the range the tool declares.
  // Node classifies only the lower-case extensions, and the check refuses any other spelling.
  const python = /\.py$/i.test(script);
  if (!python && !/\.[cm]?js$/.test(script)) throw new Error('script must be a .js, .mjs, .cjs or .py file');
  const command = python ? await pythonFor(installations.get(tool), undefined, { signal, cwd }) : process.execPath;
  signal?.throwIfAborted();
  const child = spawn(command, python ? [file, ...args] : ['--', file, ...args], {
    cwd, shell: false, detached: group, stdio: ['ignore', 'pipe', 'pipe'],
  });
  const stdout = capture(child.stdout);
  const stderr = capture(child.stderr);
  let timedOut = false;
  const stop = () => {
    if (!child.pid) return;
    try {
      if (group) process.kill(-child.pid, 'SIGKILL');
      else child.kill('SIGKILL');
    } catch (error) {
      if (error.code !== 'ESRCH') throw error;
    }
  };
  const timer = setTimeout(() => { timedOut = true; stop(); }, timeout);
  signal?.addEventListener('abort', stop, { once: true });
  try {
    const [exitCode, exitSignal] = await new Promise((resolve, reject) => {
      child.once('error', reject);
      child.once('close', (code, reason) => resolve([code, reason]));
    });
    return { exitCode, signal: exitSignal, timedOut, stdout: stdout(), stderr: stderr() };
  } finally {
    signal?.removeEventListener('abort', stop);
    clearTimeout(timer);
  }
}
