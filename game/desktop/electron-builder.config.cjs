// electron-builder for 大富翁4 on Windows / macOS (scripts/desktop.mjs). The game's build (RICH4_DIST, the same dist/ as the
// phone apps, ~1.6 GB of art) goes in as plain resources next to the app, not into the asar.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const version = JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf8')).version;
const coastMac = process.platform === 'darwin' && process.env.RICH4_PORTABLE === '1';
// RICH4_ELECTRON=22.3.27: the Windows 7 / 8 build (Electron 22 is the last for them; main.cjs serves the game by
// the file protocol there).
module.exports = {
  ...(process.env.RICH4_ELECTRON ? { electronVersion: process.env.RICH4_ELECTRON } : {}),
  appId: coastMac ? 'io.github.n2h4-xz.rich4coast' : 'pro.areu.rich4',
  productName: coastMac ? '大富翁4 港湾版' : '大富翁4',
  executableName: 'Rich4',
  copyright: 'Rich4 remake',
  extraMetadata: { version, ...(process.env.RICH4_PORTABLE === '1' ? { coastPortable: true } : {}) },
  directories: { output: process.env.RICH4_DESKTOP_OUT || join(__dirname, 'out'), buildResources: 'build' },
  files: ['main.cjs', 'preload.cjs', 'lan-relay.cjs', 'local-assets.cjs', 'archive.cjs',
    'setup.cjs', 'setup-preload.cjs', 'setup.html', 'package.json'],
  extraResources: [{ from: process.env.RICH4_DIST || join(__dirname, '..', 'dist'), to: 'dist' }],
  asar: true,
  // 修改器 (the user 2026-12-06, main.cjs SHIPPED): the shipped exe is no Node and takes no debugger of its own
  electronFuses: { runAsNode: false, enableNodeOptionsEnvironmentVariable: false, enableNodeCliInspectArguments: false },
  compression: 'store',            // the art is WebP / MP3 already: nothing to gain, much time to lose
  electronLanguages: ['zh-TW', 'zh-CN', 'en-US', 'ja'],
  mac: { target: [{ target: 'dir', arch: ['universal'] }], category: 'public.app-category.board-games', icon: 'build/icon.png',
         identity: null, hardenedRuntime: false, gatekeeperAssess: false, x64ArchFiles: '**/*',
         ...(coastMac ? { extendInfo: { NSLocalNetworkUsageDescription: '用于在同一网络中查找或创建游戏房间。' } } : {}) },
  win: { target: [{ target: 'zip', arch: ['x64'] }], icon: 'build/icon.ico', signAndEditExecutable: false },
};
