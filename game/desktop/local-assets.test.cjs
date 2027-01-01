const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { join, dirname } = require('node:path');
const { tmpdir } = require('node:os');
const { openSource, candidates, detect, remember } = require('./local-assets.cjs');
const { archive } = require('./archive.cjs');
const tar = require('tar');
const { zipSync } = require('fflate');

const content = {
  'maps/maps.json':{maps:[{id:0,name:'测试',thumbnail:'map-0.png'}]}, 'maps/map-0.json':{map_id:0}, 'maps/map-0.png':'placeholder',
  'orig/manifest.json':{archives:{'Panel.mkf':[{file:'hero.png'}]}}, 'orig/Panel/hero.png':'sample',
  'hd/manifest-hd.json':{resources:{'Data/100':{type:'SMP',frames:[{file:'sprite.webp'}]}}},
  'hd/Data/100-SMP/sprite.webp':'example', 'ground/index.json':{maps:{0:['plain']}},
  'ground/0/plain/manifest.json':{tiles:[['0-0.webp']]}, 'ground/0/plain/0-0.webp':'tile',
  'audio/manifest.json':{effect:{},voice:{}}, 'maps/code.js':'ignored', 'private.json':'ignored'
};
function fixture(t) {
  const base = fs.mkdtempSync(join(tmpdir(), '港湾启动-'));
  t.after(() => fs.rmSync(base, { recursive:true, force:true }));
  const dir = join(base,'Rich4'), root = join(dir,'resources','dist','assets');
  const app = {getPath: name => join(base,name)};
  const buffers = {};
  for (const [name, data] of Object.entries(content)) {
    const file = join(root,name);
    const bytes = Buffer.from(typeof data === 'string' ? data : JSON.stringify(data));
    fs.mkdirSync(dirname(file),{recursive:true});
    fs.writeFileSync(file,bytes);
    buffers['Rich4/resources/dist/assets/' + name] = bytes;
  }
  const compressed = join(base,'rich4-1.4.2-windows.zip');
  fs.writeFileSync(compressed,zipSync(buffers));
  const bundle = join(base,'rich4-assets.tar');
  tar.c({file:bundle,cwd:dirname(root),sync:true},['assets']);
  if (process.env.COAST_TEST_TAR) fs.copyFileSync(bundle, process.env.COAST_TEST_TAR);
  return { base,dir,root,app,compressed,bundle };
}

test('macOS finds the original app beside the portable app and loads only its resources', async t => {
  const f = fixture(t);
  const original = join(f.base,'大富翁4.app');
  const resources = join(original, 'Contents', 'Resources', 'dist', 'assets');
  fs.mkdirSync(dirname(resources), {recursive:true});
  fs.cpSync(f.root, resources, {recursive:true});
  const exe = join(f.base,'大富翁4 港湾版.app','Contents','MacOS','Rich4');
  const paths = candidates(f.app,exe,null);
  assert.ok(paths.includes(original));
  assert.equal((await openSource(original)).path,resources);
  assert.ok(!paths.includes(join(f.base,'大富翁4 港湾版.app')));
});

for (const kind of ['dir','root','compressed','bundle']) {
  test('local asset source: ' + kind, async t => {
    const f = fixture(t);
    const source = await openSource(f[kind]);
    t.after(() => source.close?.());
    assert.equal((await source.read('maps/map-0.png')).toString(),'placeholder');
    for (const unsafe of ['maps/code.js','maps/../private.json','private.json','maps/missing.png','maps/..\\private.json','maps/a:foo.png']) {
      assert.equal(source.has(unsafe),false);
    }
    if (source.response) {
      const pair = await Promise.all([source.response('maps/map-0.json'),source.response('orig/Panel/hero.png')]);
      assert.equal(pair[1].headers.get('content-type'),'image/png');
      assert.equal(await pair[1].text(),'sample');
      assert.deepEqual(await pair[0].json(), { map_id:0 });
    }
  });
}
test('detect downloads, save path and fall back after moving the file', async t => {
  const f = fixture(t), exe = join(f.base,'client','Coast','Rich4.exe');
  fs.mkdirSync(f.app.getPath('downloads'));
  const download = join(f.app.getPath('downloads'),'rich4-assets.tar');
  fs.renameSync(f.bundle,download);
  assert.deepEqual(candidates(f.app,exe,null),[download]);
  const {source} = await detect(f.app,()=>{}, [download]);
  remember(f.app,source);
  await source.close();
  assert.equal(candidates(f.app,exe,null)[0],download);
  fs.renameSync(download,f.bundle);
  const second = await detect(f.app, ()=>{}, [download,f.dir]);
  assert.equal(second.source.path,f.root);
});
test('report the absent resource and reject bad ZIP or TAR',async t => {
  const f = fixture(t);
  fs.unlinkSync(join(f.root,'orig/Panel/hero.png'));
  await assert.rejects(openSource(f.root),/hero\.png/);
  fs.writeFileSync(join(f.root,'ground/index.json'),'{bad');
  await assert.rejects(openSource(f.root),/ground\/index/);
  for (const path of [f.compressed,f.bundle]) {
    fs.truncateSync(path,300);
    await assert.rejects(openSource(path));
  }
});
test('reject a map list without display names before entering the game', async t => {
  const f = fixture(t);
  fs.writeFileSync(join(f.root,'maps/maps.json'),JSON.stringify({maps:[{id:0}]}));
  await assert.rejects(openSource(f.dir), /地图清单/);
});
test('ZIP CRC mismatch is reported at read time', async t => {
  const f = fixture(t);
  const bad = Buffer.from(zipSync({'assets/maps/maps.json':Buffer.from('{}'),'assets/maps/a.png':Buffer.from('12345')},{level:0}));
  bad[bad.indexOf('12345')] = 65;
  fs.writeFileSync(f.compressed,bad);
  const source = await archive(f.compressed);
  t.after(() => source.close());
  await assert.rejects(source.read('maps/a.png'),/校验/);
});
