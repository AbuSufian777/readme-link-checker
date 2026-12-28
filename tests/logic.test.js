'use strict';
const assert = require('assert');
const L = require('../js/logic.js');
let passed = 0;
function t(name, fn) { fn(); passed++; console.log('ok -', name); }

t('parseRepoUrl full url', () => {
  assert.deepStrictEqual(L.parseRepoUrl('https://github.com/royaldeveloper-rajgiri/dukaan-khata'),
    { owner: 'royaldeveloper-rajgiri', repo: 'dukaan-khata' });
});
t('parseRepoUrl shorthand + .git', () => {
  assert.deepStrictEqual(L.parseRepoUrl('owner/repo.git'), { owner: 'owner', repo: 'repo' });
});
t('parseRepoUrl rejects junk', () => {
  assert.strictEqual(L.parseRepoUrl(''), null);
  assert.strictEqual(L.parseRepoUrl('https://example.com/a/b'), null);
  assert.strictEqual(L.parseRepoUrl('https://github.com/onlyowner'), null);
});
t('extract markdown, image, html, autolink; skip anchors/mailto; dedupe', () => {
  const md = '[Site](https://a.com) ![logo](img/logo.png) <a href="https://b.com">b</a> ' +
    '<https://c.com> [x](#section) [m](mailto:a@b.com) [again](https://a.com)';
  const urls = L.extractLinks(md).map(x => x.url);
  assert.deepStrictEqual(urls, ['https://a.com', 'img/logo.png', 'https://b.com', 'https://c.com']);
});
t('resolve relative link against raw base', () => {
  assert.strictEqual(L.resolveLink('docs/guide.md', 'o', 'r', 'main'),
    'https://raw.githubusercontent.com/o/r/main/docs/guide.md');
  assert.strictEqual(L.resolveLink('./LICENSE', 'o', 'r'),
    'https://raw.githubusercontent.com/o/r/main/LICENSE');
  assert.strictEqual(L.resolveLink('https://x.com/y', 'o', 'r'), 'https://x.com/y');
});
t('classify ok / redirect / broken / slow', () => {
  assert.strictEqual(L.classify(200, false, 100).group, 'ok');
  assert.strictEqual(L.classify(200, true, 100).group, 'redirect');
  assert.strictEqual(L.classify(301, false, 100).group, 'redirect');
  assert.strictEqual(L.classify(404, false, 100).group, 'broken');
  assert.strictEqual(L.classify(0, false, 100).group, 'broken');
  assert.strictEqual(L.classify(200, false, 5000).slow, true);
});
t('summarize counts and pass/fail', () => {
  const s = L.summarize([{ group: 'ok' }, { group: 'redirect', slow: true }, { group: 'broken' }]);
  assert.deepStrictEqual(s, { total: 3, ok: 1, redirect: 1, broken: 1, slow: 1, pass: false });
  assert.strictEqual(L.summarize([{ group: 'ok' }]).pass, true);
});
t('rawReadmeUrls tries main then master', () => {
  const u = L.rawReadmeUrls('o', 'r');
  assert.ok(u[0].includes('/main/README.md') && u[1].includes('/master/README.md'));
});

console.log('\n' + passed + ' tests passed');
