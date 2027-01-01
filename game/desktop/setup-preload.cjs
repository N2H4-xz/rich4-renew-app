const { ipcRenderer, webUtils } = require('electron');
window.addEventListener('DOMContentLoaded', () => {
  const $ = id => document.getElementById(id);
  const input = $('input');
  if (process.platform === 'darwin') {
    $('folder').textContent = '选择应用或文件夹';
    input.querySelector('strong').textContent = '拖入已有的客户端或素材包';
    input.querySelector('p').textContent = '支持原版大富翁4.app、rich4-assets.tar、Windows 客户端 ZIP 和 assets 文件夹';
  }
  for (const kind of ['archive','folder']) {
    $(kind).onclick = () => ipcRenderer.send('setup:pick', kind);
  }
  window.addEventListener('dragover', e => {
    e.preventDefault();
    if (!input.hidden) input.classList.add('active');
  });
  window.addEventListener('dragleave', e => { if (!e.relatedTarget) input.classList.remove('active'); });
  window.addEventListener('drop', e => {
    e.preventDefault();
    input.classList.remove('active');
    const file = e.dataTransfer.files[0];
    if (!input.hidden && file) ipcRenderer.send('setup:pick','drop',webUtils.getPathForFile(file));
  });
  ipcRenderer.on('setup:state', (_, {message, scanning, percent}) => {
    $('progress').hidden = !scanning;
    input.hidden = scanning;
    $('title').textContent = scanning ? '正在准备游戏' : '选择你的游戏素材';
    if (scanning) {
      $('status').textContent = message;
      if (percent > 0 && percent < 100) $('bar').value = percent;
      else $('bar').removeAttribute('value');
    } else {
      $('error').textContent = message;
      $('error').hidden = !message;
      $('archive').focus();
    }
  });
});
