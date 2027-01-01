// Portable build: read game data in place. Never serve code or saves from the selected directory.
const fs = require('node:fs');
const { join, resolve, isAbsolute } = require('node:path');
const required = ['maps/maps.json', 'maps/map-0.json', 'orig/manifest.json', 'hd/manifest-hd.json', 'ground/index.json', 'audio/manifest.json'];

function findAssets(dir) {
  if (!dir || !isAbsolute(dir)) return null;
  return ['resources/dist/assets', 'dist/assets', 'assets', ''].map(s => resolve(dir, s))
    .find(base => required.every(f => fs.statSync(join(base, f), { throwIfNoEntry: false })?.isFile())) || null;
}

function localFile(root, path) {
  if (!root || !/^\/assets\/(maps|orig|hd|ground|audio)\//.test(path) ||
      !/\.(json|png|webp|jpe?g|m4a|mp3|ogg|wav|gif|bin)$/i.test(path)) return null;
  const pieces = path.slice('/assets/'.length).split('/');
  if (pieces.some(s => !s || /[\\:\0]|[. ]$/.test(s))) return null;
  const f = join(root, ...pieces);
  return fs.statSync(f, { throwIfNoEntry: false })?.isFile() ? f : null;
}

function selectAssets(app, dialog) {
  const config = join(app.getPath('userData'), 'assets-path.txt');
  let saved;
  try { saved = fs.readFileSync(config, 'utf8').trim(); } catch { /* first run */ }
  for (const dir of [process.env.RICH4_ASSETS, saved, join(process.execPath, '..', '..', 'Rich4')]) {
    try { const base = findAssets(dir); if (base) return base; } catch { /* choose another folder */ }
  }
  for (;;) {
    const paths = dialog.showOpenDialogSync({
      title: '选择已有的 Rich4 文件夹（含 Rich4.exe）或已解压的 assets 文件夹',
      properties: ['openDirectory'], buttonLabel: '使用此处的游戏素材',
    });
    if (!paths?.length) return null;
    let base;
    try { base = findAssets(paths[0]); } catch { /* unreadable folder */ }
    if (base) {
      try { fs.writeFileSync(config, base); } catch { /* ask again next time */ }
      return base;
    }
    dialog.showMessageBoxSync({ type: 'warning', message: '未找到完整的游戏素材',
      detail: '请先解压已有的 v1.4.2 电脑版，再选中含 Rich4.exe 的 Rich4 文件夹。也可选择同时包含 maps、orig、hd、ground、audio 的素材文件夹。' });
  }
}
module.exports = { findAssets, localFile, selectAssets };
