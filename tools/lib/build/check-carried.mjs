import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, lstatSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { SPECS } from './copy-assets.mjs';
import { TOOLS } from './one-file.mjs';

function check(helper) {
  const work = mkdtempSync(join(tmpdir(), 'wiser-carried-'));
  try {
    const covered = new Set([...Object.keys(SPECS), ...TOOLS]);
    mkdirSync(join(work, 'tools'));
    copyFileSync(join(helper, 'TOOLS.md'), join(work, 'TOOLS.md'));
    for (const name of ['lib', ...covered]) {
      cpSync(join(helper, 'tools', name), join(work, 'tools', name), {
        recursive: true,
        filter(path) {
          if (basename(path) === 'node_modules') return false;
          if (lstatSync(path).isSymbolicLink()) throw Error('Unexpected link in the built helper: ' + path);
          return true;
        }
      });
    }
    for (const name of covered) {
      const args = ['ci', '--offline', '--ignore-scripts', '--no-audit', '--no-fund'];
      const npm = process.platform === 'win32' ? ['cmd.exe', '/d', '/c', 'npm.cmd'] : ['npm'];
      const result = spawnSync(npm[0], [...npm.slice(1), ...args], {
        cwd: join(work, 'tools', name), encoding: 'utf8'
      });
      if (result.error) throw result.error;
      if (result.status !== 0) {
        process.stderr.write(result.stderr);
        throw Error(`${name}: package installation failed; run npm ci in tools/${name} to prepare the cache`);
      }
    }
    const build = join(work, 'tools/lib/build');
    const stale = [];
    for (const [label, args] of [
      ...Object.keys(SPECS).map(name => [name, [join(build, 'copy-assets.mjs'), name, '--check']]),
      [TOOLS.join(', '), [join(build, 'one-file.mjs'), '--check']]
    ]) {
      const result = spawnSync(process.execPath, args, { cwd: work, stdio: 'inherit' });
      if (result.error) throw result.error;
      if (result.status !== 0) stale.push(label);
    }
    // The build's report keeps only the last lines of standard output, so the refusal names what failed there.
    if (stale.length) {
      console.log('Not current: ' + stale.join('; ') + '. Rebuild with the builder named in build/COPIES.md.');
      process.exitCode = 1;
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

try {
  if (!process.env.HELPER_DIR) throw Error('Set HELPER_DIR to the built helper.');
  check(resolve(process.env.HELPER_DIR));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
