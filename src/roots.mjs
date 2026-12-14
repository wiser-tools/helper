import { constants } from 'node:fs';
import { lstat, mkdir, open, realpath } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, join, relative, resolve, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RootsListChangedNotificationSchema } from '@modelcontextprotocol/sdk/types.js';

// Resolve existing ancestors even when the log or a reported folder is new.
async function canonical(path) {
  try {
    return await realpath(path);
  } catch (error) {
    if (error.code !== 'ENOENT' || dirname(path) === path) throw error;
    if ((await lstat(path).catch(e => { if (e.code !== 'ENOENT') throw e; }))?.isSymbolicLink()) {
      throw new Error('Cannot resolve a symbolic link');
    }
    return join(await canonical(dirname(path)), basename(path));
  }
}

async function appendOutsideRoots(log, roots, record) {
  const path = await canonical(log);
  const normalize = p => process.platform === 'linux' ? p : p.normalize('NFD').toLowerCase();
  for (const root of roots) {
    const diff = relative(normalize(await canonical(root)), normalize(path));
    const outside = diff === '..' || diff.startsWith('..' + sep) || isAbsolute(diff);
    if (!outside) {
      throw new Error('Log location is inside a reported root');
    }
  }
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  const handle = await open(log, constants.O_CREAT | constants.O_APPEND | constants.O_WRONLY |
    constants.O_NOFOLLOW | constants.O_NONBLOCK, 0o600);
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.nlink !== 1) throw new Error('Log must be a regular, unshared file');
    await handle.appendFile(JSON.stringify(record) + '\n');
  } finally {
    await handle.close();
  }
}

export function observeRoots(server) {
  const log = resolve(process.env["WISER_HELPER_LOG"] || join(homedir(), ".wiser-tools-helper", 'roots.jsonl'));
  const knownFolders = new Set();
  const records = [];
  let pending = Promise.resolve();

  async function observe(event) {
    const capabilities = server.getClientCapabilities();
    const record = { time: new Date().toISOString(), event, clientInfo: server.getClientVersion(),
      capabilities, declaresRoots: capabilities?.roots !== undefined };
    if (record.declaresRoots) {
      try {
        record.answer = await server.listRoots({}, { timeout: 10_000 });
        for (const { uri } of record.answer.roots) {
          try {
            knownFolders.add(fileURLToPath(uri));
          } catch (error) {
            // A foreign host in a file URI need not map to a path on this OS.
            // Keep its original URI in the answer and still check all local roots.
            record.error = error.message;
          }
        }
      } catch (error) {
        record.error = error.message;
      }
    } else {
      record.error = 'Client did not declare roots';
    }
    try {
      await appendOutsideRoots(log, knownFolders, record);
    } catch (error) {
      record.logError = error.message;
      console.error('Roots log:', error.message);
    }
    records.push(record);
  }

  function enqueue(event) {
    pending = pending.then(() => observe(event));
    return pending;
  }
  server.oninitialized = () => enqueue('initialized');
  server.setNotificationHandler(RootsListChangedNotificationSchema, () => enqueue('list_changed'));
  return async () => { await pending; return records.slice(); };
}
