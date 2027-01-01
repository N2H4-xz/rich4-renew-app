const { BrowserWindow, ipcMain, dialog } = require('electron');
const { join, basename, isAbsolute } = require('node:path');
const { detect, openSource, remember } = require('./local-assets.cjs');

async function setup(app) {
  const win = new BrowserWindow({ title:'港湾版 · 素材设置', width:620, height:490, useContentSize:true,
    resizable:false, maximizable:false, autoHideMenuBar:true, backgroundColor:'#fff9e9', show:false,
    webPreferences:{ preload:join(__dirname,'setup-preload.cjs'), sandbox:true, contextIsolation:true, devTools:false } });
  win.webContents.setWindowOpenHandler(() => ({action:'deny'}));
  win.webContents.on('will-navigate', e => e.preventDefault());
  let busy = true;
  const update = (message, scanning = true, percent = 0) => {
    if (!win.isDestroyed()) win.webContents.send('setup:state', { message, scanning, percent });
  };
  const progress = (name, n) => update(n === 100 ? '正在核对素材清单…' : '正在读取 ' + name + '  ·  ' + n + '%', true, n);
  let finish;
  const result = new Promise(resolve => { finish = resolve; });
  win.once('closed', () => finish(null));
  function ready(source) {
    if (win.isDestroyed()) { void source.close?.(); return; }
    try { remember(app,source); }
    catch { dialog.showMessageBoxSync(win, {message:'本次可正常使用，但下次启动需要重新选择素材。'}); }
    finish({ source, win });
  }
  function idle(reason = '') {
    busy = false;
    update(reason, false);
    if (!win.isDestroyed()) win.show();
  }
  async function choose(path) {
    busy = true;
    update('正在打开 ' + basename(path) + '…');
    try { ready(await openSource(path, n => progress(basename(path), n))); }
    catch (e) { idle(e.message); }
  }
  const event = 'setup:pick';
  ipcMain.on(event, async (e, kind, path) => {
    if (busy || win.isDestroyed() || e.sender !== win.webContents) return;
    if (kind === 'drop' && typeof path === 'string' && isAbsolute(path)) return choose(path);
    busy = true;
    const folder = kind === 'folder';
    try {
      const { filePaths } = await dialog.showOpenDialog(win, folder
        ? process.platform === 'darwin'
          ? {title:'选择已有的大富翁4.app 或素材文件夹', properties:['openDirectory','openFile'], filters:[{name:'Mac 客户端',extensions:['app']}]}
          : {title:'选择 Rich4 或 assets 文件夹', properties:['openDirectory']}
        : {title:'选择本地素材包', properties:['openFile'], filters:[{name:'游戏素材包',extensions:['tar','zip']}]});
      if (filePaths.length) return choose(filePaths[0]);
      idle();
    } catch { idle('无法打开文件选择窗口，请将文件直接拖到这里。'); }
  });
  await win.loadFile(join(__dirname,'setup.html'));
  const timer = setTimeout(() => { if (!win.isDestroyed()) win.show(); }, 550);
  const arg = process.argv.slice(1).find(v => isAbsolute(v) && (/\.(tar|zip)$/i.test(v) || require('node:fs').statSync(v,{throwIfNoEntry:false})?.isDirectory()));
  if (arg) await choose(arg);
  else if (process.argv.includes('--choose-assets')) idle();
  else {
    const {source, issue} = await detect(app, progress);
    if (source) ready(source);
    else idle(issue);
  }
  const selected = await result;
  clearTimeout(timer);
  ipcMain.removeAllListeners(event);
  return selected;
}
module.exports = { setup };
