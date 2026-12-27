import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { brotliDecompressSync } from 'node:zlib';
import { hashes } from '../src/installer/hashes-1.6.0.js';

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

test('the Installer knows the files of every earlier 2.x release', () => {
  const read = (file: string) => fs.readFileSync(new URL('../../' + file, import.meta.url));
  const { version } = JSON.parse(read('package.json').toString());
  const releases = Array.from(read('CHANGELOG.md').toString().matchAll(/^## \[([2-9]\.[^\]]+)\]/gm), ([, release]) => release)
    .filter(release => release !== version);
  const recorded = JSON.parse(brotliDecompressSync(read('test/fixtures/installs-2.x.json.br')).toString());
  assert.deepEqual(Object.keys(recorded).sort(), releases.sort(), 'Run node test/generate-upgrade.mjs');
});

test('the version history maps every 1.6.0 command and skill to a current skill, guide or retirement', () => {
  // Claude Code installed both kinds as skills, including the full genre-knowledge-* names.
  const previous = Object.keys(hashes)
    .filter(file => file.startsWith('.claude/skills/') && file.endsWith('/SKILL.md'))
    .map(file => file.split('/')[2]);
  const history = fs.readFileSync(new URL('../../version_history.md', import.meta.url), 'utf8');
  const tables = history.split('### Names from 1.6.0')[1]?.split(/^#{2,3} /m)[0];
  assert.ok(tables, 'Missing name tables in version_history.md');
  const rows = tables.matchAll(/^\| `([\w-]+)` \| (?:`([^`]+)`|Retired\b[^|]*) *\|/gm);
  const names = Array.from(rows, ([, oldName, target]) => {
    if (['novel-checklist', 'novel-track-init', 'pre-write-checklist', 'requirement-detector'].includes(oldName)) {
      assert.equal(target, undefined, oldName);
    } else {
      assert.ok(target, `${oldName} needs a replacement`);
      const file = target.startsWith('information/') ? target : `skills/${target}/SKILL.md`;
      assert.ok(fs.existsSync(new URL('../../src/' + file, import.meta.url)), `${oldName} points to missing ${file}`);
    }
    return oldName;
  });
  assert.deepEqual(names.sort(), previous.sort());
});
