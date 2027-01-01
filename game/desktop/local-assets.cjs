const fs = require('node:fs');
const { join, resolve, isAbsolute, dirname, basename } = require('node:path');
const { setImmediate: yieldThread } = require('node:timers/promises');
const { archive, safe } = require('./archive.cjs');
const required = ['maps/maps.json', 'maps/map-0.json', 'orig/manifest.json', 'hd/manifest-hd.json', 'ground/index.json', 'audio/manifest.json'];

function file(path) {
  try { const info = fs.statSync(path, {throwIfNoEntry:false}); return !!info?.isFile() && info.size > 0; }
  catch { return false; }
}

function folder(dir) {
  const roots = ['Contents/Resources/dist/assets', 'resources/dist/assets', 'dist/assets', 'assets', ''].map(sub => resolve(dir, sub));
  const score = root => required.filter(name => file(join(root, name))).length;
  const best = roots.map(path => ({path, count:score(path)})).sort((a,b) => b.count - a.count)[0];
  const base = best.count ? best.path : dir;
  return { path:base, has: name => safe(name) && file(join(base, name)),
    local: name => safe(name) ? join(base, name) : null,
    async read(name) {
      const path = this.local(name);
      if (!path || fs.statSync(path).size > 32 * 1024 * 1024) throw Error('清单异常');
      return fs.promises.readFile(path);
    }
  };
}

async function validate(source) {
  const absent = required.filter(name => !source.has(name));
  if (absent.length) throw Error('缺少关键文件：' + absent.join('、') + '。请选择完整素材或原客户端，港湾版自身的 ZIP 不含这些文件。');
  const json = async name => {
    try { return JSON.parse((await source.read(name)).toString('utf8').replace(/^\uFEFF/, '')); }
    catch { throw Error('缺失或损坏的清单：' + name); }
  };
  const [list, board, orig, hd, ground, audio] = await Promise.all(required.map(json));
  if (!Array.isArray(list?.maps) || !list.maps.some(m => m?.id === 0) || board?.map_id !== 0 ||
      list.maps.some(m => !Number.isInteger(m?.id) || typeof m.name !== 'string' || typeof m.thumbnail !== 'string'))
    throw Error('地图清单 maps/maps.json 或台湾地图 maps/map-0.json 数据无效');
  if (!orig?.archives?.['Panel.mkf']?.length) throw Error('原版图像清单 orig/manifest.json 无效');
  if (!hd?.resources || !Object.keys(hd.resources).length) throw Error('高清图像清单 hd/manifest-hd.json 无效');
  if (!ground?.maps || !Object.keys(ground.maps).length) throw Error('地表清单 ground/index.json 无效');
  if (!audio?.effect || !audio?.voice) throw Error('声音清单 audio/manifest.json 无效');

  const expected = new Set();
  for (const m of list.maps) {
    expected.add('maps/map-' + m.id + '.json');
    expected.add('maps/map-' + m.id + '.png');
    if (m.thumbnail) expected.add('maps/' + m.thumbnail);
  }
  if (source.has('maps/remake/index.json')) {
    for (const m of (await json('maps/remake/index.json')).maps) if (m.data) expected.add('maps/' + m.data);
  }
  for (const [key, e] of Object.entries(hd.resources)) {
    if (e.file) expected.add('hd/' + key.split('/')[0] + '/' + e.file);
    for (const f of e.frames || []) if (f.file) expected.add('hd/' + key + '-' + e.type + '/' + f.file);
  }
  for (const dir of ['Data','Panel','map']) {
    for (const e of orig.archives[dir + '.mkf'] || []) {
      if (dir === 'Data' && e.id === 523) continue; // omitted by bundle-assets.mjs
      const base = 'orig/' + dir + '/';
      if (e.file) expected.add(base + e.file);
      for (const f of e.frames || []) if (f.file) expected.add(base + f.file);
      if (e.frames_dir && e.frame_count > 0 && e.frame_count < 10000) {
        for (let i=0; i<e.frame_count; i++) expected.add(base + e.frames_dir + '/frame-' + String(i).padStart(3,'0') + '.' + (orig.ext || 'png'));
      }
    }
  }
  for (const [id, styles] of Object.entries(ground.maps)) {
    for (const style of styles) {
      const base = 'ground/' + id + '/' + style + '/';
      const index = base + 'manifest.json';
      if (!source.has(index)) { expected.add(index); continue; }
      const g = await json(index);
      for (const row of g.tiles || []) for (const tile of row) expected.add(base + tile);
    }
  }
  for (const type of ['effect','voice']) {
    for (const id of Object.keys(audio[type])) expected.add('audio/' + type + '/' + id.padStart(4,'0') + '.m4a');
  }
  let i = 0, missing = 0;
  const examples = [];
  for (const path of expected) {
    if (!source.has(path)) { missing++; if (examples.length < 4) examples.push(path); }
    if (++i % 500 === 0) await yieldThread();
  }
  if (missing) throw Error('缺少 ' + missing + ' 个素材文件，包括 ' + examples.join('、') + '。请检查素材版本和文件是否完整。');
  return expected.size;
}

async function openSource(path, progress) {
  if (!path || !isAbsolute(path) || !fs.existsSync(path)) throw Error('找不到素材位置，请重新选择。');
  let source;
  try {
    source = fs.statSync(path).isDirectory() ? folder(path) : await archive(path, progress);
    progress?.(100);
    await validate(source);
    return source;
  } catch (err) {
    await source?.close?.();
    throw Error((/\p{Script=Han}/u.test(err.message) ? err.message : '文件无法读取，可能已损坏或格式不支持。'));
  }
}

function candidates(app, exe = process.execPath, explicit = process.env.RICH4_ASSETS) {
  const config = join(app.getPath('userData'), 'assets-path.txt');
  let saved = '';
  try { saved = fs.readFileSync(config, 'utf8').trim(); } catch { /* first run */ }
  const paths = new Set([explicit, saved].filter(Boolean));
  const bundle = resolve(dirname(exe), '../..');
  const mac = bundle.endsWith('.app');
  const dir = mac ? dirname(bundle) : dirname(exe);
  if (mac) {
    for (const name of ['大富翁4.app','Rich4.app']) {
      paths.add(join(dir, name));
      paths.add(join('/Applications', name));
      paths.add(join(app.getPath('home'), 'Applications', name));
    }
  }
  const roots = new Set([dir, ...(mac ? [] : [dirname(dir)]), app.getPath('downloads'), app.getPath('desktop')]);
  for (const root of roots) {
    try {
      const names = fs.readdirSync(root, {withFileTypes:true});
      for (const e of names) {
        if (e.isDirectory() && (/^Rich4(?:-1\.4\.2-windows)?$/i.test(e.name) || (mac && /^(Rich4|大富翁4)\.app$/i.test(e.name)) || (e.name === 'assets' && root === dir))) {
          const d = join(root, e.name);
          paths.add(d);
          if (e.name !== 'Rich4' && fs.existsSync(join(d,'Rich4'))) paths.add(join(d,'Rich4'));
        }
        if (e.isFile() && /^rich4(?:-assets\.tar|(?:-1\.4\.2)?-(?:windows|win7)\.zip)$/i.test(e.name)) paths.add(join(root, e.name));
      }
    } catch { /* inaccessible location */ }
  }
  return [...paths].filter(p => isAbsolute(p) && fs.existsSync(p));
}

function remember(app, source) {
  const dir = app.getPath('userData');
  fs.mkdirSync(dir, {recursive:true});
  fs.writeFileSync(join(dir,'assets-path.txt'), source.path);
}

async function detect(app, progress, paths = candidates(app)) {
  let issue = '';
  for (const path of paths) {
    try { return { source:await openSource(path, n => progress(basename(path), n)) }; }
    catch (e) { if (!issue) issue = basename(path) + ' · ' + e.message; }
  }
  return { issue };
}
module.exports = { openSource, candidates, remember, detect, validate };
