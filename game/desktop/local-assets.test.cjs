const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { join, dirname } = require('node:path');
const { tmpdir } = require('node:os');
const { findAssets, localFile, selectAssets } = require('./local-assets.cjs');

test('portable startup accepts a game folder or asset folder and remembers the selection', t => {
  const dir = fs.mkdtempSync(join(tmpdir(), 'coast-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const root = join(dir, 'Rich4', 'resources', 'dist', 'assets');
  const put = name => {
    const path = join(root, name);
    fs.mkdirSync(dirname(path), { recursive: true });
    fs.writeFileSync(path, '{}');
  };
  assert.equal(findAssets(dir), null);
  for (const path of ['maps/maps.json','maps/map-0.json','orig/manifest.json','hd/manifest-hd.json','ground/index.json','audio/manifest.json','maps/code.js','private.json']) put(path);
  assert.equal(findAssets(root), root);
  assert.equal(findAssets(join(dir, 'Rich4')), root);
  const app = { getPath: () => dir };
  assert.equal(selectAssets(app, { showOpenDialogSync: () => undefined }), null);
  assert.equal(selectAssets(app, { showOpenDialogSync: () => [join(dir, 'Rich4')] }), root);
  assert.equal(selectAssets(app, {}), root);
  assert.equal(localFile(root, '/assets/maps/map-0.json'), join(root, 'maps', 'map-0.json'));
  for (const path of ['/assets/maps/code.js', '/assets/maps/../private.json', '/assets/private.json', '/assets/maps/missing.png', '/assets/maps/..\\private.json']) {
    assert.equal(localFile(root, path), null);
  }
});
