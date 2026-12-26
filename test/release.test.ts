import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import legacy from './fixtures/legacy-install.json' with { type: 'json' };

test('the package, both lockfile versions and the newest changelog release agree', () => {
  const read = (file: string) => fs.readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
  const { version } = JSON.parse(read('package.json'));
  const lock = JSON.parse(read('package-lock.json'));
  const [unreleased, newest] = read('CHANGELOG.md').split(/\r?\n/).filter(line => /^##\s/.test(line));
  assert.match(unreleased ?? '', /^##\s+\[Unreleased\]\s*$/, 'Expected Unreleased first in CHANGELOG.md');
  const release = newest?.match(/^##\s+\[([^\]]+)\]/);
  assert.ok(release, 'Missing or malformed release heading after Unreleased in CHANGELOG.md');
  assert.equal(lock.version, version, 'package-lock.json version');
  assert.equal(lock.packages[''].version, version, 'package-lock.json root package version');
  assert.equal(release[1], version, 'Newest release in CHANGELOG.md');
});

test('the README maps every previous command to its current name', () => {
  const commands = legacy.flatMap(entry => entry.paths)
    .filter(file => file.startsWith('.claude/commands/'))
    .map(file => path.basename(file, '.md'));
  const readme = fs.readFileSync(new URL('../../README.md', import.meta.url), 'utf8');
  const rows = readme.matchAll(/^\| ([a-z][\w-]*) \| `\/(novel-[\w-]+)` \|/gm);
  const names = Array.from(rows, ([, oldName, newName]) => {
    assert.equal(newName, 'novel-' + oldName.replace(/^utility-/, ''), oldName);
    return oldName;
  });
  assert.deepEqual(names.sort(), commands.sort());
});
