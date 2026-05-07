import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('dashboard script does not schedule automatic refresh', async () => {
  const source = await readFile(new URL('../public/dashboard.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /setInterval/);
  assert.doesNotMatch(source, /setTimeout/);
});

test('dashboard script wires manual refresh button to load data', async () => {
  const source = await readFile(new URL('../public/dashboard.js', import.meta.url), 'utf8');
  assert.match(source, /refresh-button/);
  assert.match(source, /addEventListener\('click', load\)/);
});
