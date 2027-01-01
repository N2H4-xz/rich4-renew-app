# 大富翁4 电脑版（Windows / macOS）

## 单独读取本地素材的 Windows 港湾版

在 Windows x64 的 PowerShell 中从 `game` 目录执行。需要 Node.js 与 npm，安装依赖后不要把游戏原资源复制进打包目录。

```powershell
npm ci
npm ci --prefix desktop
$root = "$pwd/.cache/win-$([guid]::NewGuid())"
$env:RICH4_NO_ASSETS = '1'
$env:RICH4_PORTABLE = '1'
$env:RICH4_DIST = "$root/web"
$env:RICH4_DESKTOP_OUT = "$root/out"
node node_modules/vite/bin/vite.js build --outDir $env:RICH4_DIST
if ($LASTEXITCODE) { throw 'Vite build failed' }
Push-Location desktop
try {
  node node_modules/electron-builder/cli.js --config electron-builder.config.cjs --config.electronDist=node_modules/electron/dist --win --dir --x64
  if ($LASTEXITCODE) { throw 'Electron build failed' }
  node set-win-icon.mjs "$root/out/win-unpacked/Rich4.exe" build/icon.ico 1.4.2
  if ($LASTEXITCODE) { throw 'Icon update failed' }
  ./portable-zip.ps1 -Unpacked "$root/out/win-unpacked" -Zip "$root/Rich4-Coast.zip"
} finally { Pop-Location }
```

在输出目录中取 ZIP 和 SHA-256 校验文件。首次运行参见 [PORTABLE.txt](./PORTABLE.txt)。桌面资源选择测试使用 `node --test desktop/local-assets.test.cjs`。

素材只从本地读取。启动时优先采用拖到程序图标上的路径，随后检查环境变量 `RICH4_ASSETS`、已保存路径、程序所在目录及其父目录、下载目录和桌面。自动查找只匹配常用名称，不递归扫描磁盘。使用 `Rich4.exe --choose-assets` 重新选择。旧版本保存在 `%APPDATA%\Rich4-Coast\assets-path.txt` 的路径可以继续使用。

程序按清单检查主要地图、图像、地表、音效和语音文件的存在性。背景音乐可选。ZIP 在按需读取时校验条目，TAR 按头部建立位置索引。启动检查不对所有图片和音频逐一解码。

## 上游桌面版

同一份网页版（`game/dist`，和手机 App 一样的素材）装进 Electron 视窗；游戏从自己的 `app://` 网址载入，存档在 App 自己的浏览器储存（IndexedDB）里，派对模式照常联机。

    cd game/desktop && npm install
    RICH4_DIST=<dist 路径> RICH4_DESKTOP_OUT=<输出> npx electron-builder --config electron-builder.config.cjs --win zip --x64
    node set-win-icon.mjs <输出>/win-unpacked/Rich4.exe build/icon.ico <版本>   # exe 图标 = iPhone 图标（Mac 上不用 Wine）
    RICH4_DIST=… RICH4_DESKTOP_OUT=… npx electron-builder --config electron-builder.config.cjs --mac dir --universal
    codesign --force --deep --sign - <输出>/mac-universal/Rich4.app       # ad-hoc 签名（M 芯片要求）
    hdiutil create … -format UDZO rich4-<版本>-mac.dmg                      # 加一个 /Applications 链接

没有 Apple 开发者 ID 公证：第一次打开 Mac 版要「右键 → 打开」；Windows 版没有签名，SmartScreen 提示时点「更多信息 → 仍要执行」。
`RICH4_SHOT=图.png`（加 `RICH4_SHOT2`）可以不用手测试：等几秒截图后自动关闭。在页面里跑脚本的 `RICH4_STEPS`、`RICH4_CLICK` 只对没打包的（`npx electron .`，用 `RICH4_DIST` 指到打好的 dist）有效。

**调试入口已关（2026-12-06，防修改器）**：打包后的程序带 `--remote-debugging-port`、`--inspect` 之类的参数启动时，会自己去掉这些参数重新启动；页面开不了开发者工具；`ELECTRON_RUN_AS_NODE`、`NODE_OPTIONS` 无效（electronFuses）。

## 存檔放在遊戲目錄的 save 資料夾（Windows／macOS，2026-11-24）

每個存檔一個檔案：`save/slot-N.json`（自動存檔也是，`slot-1000…` 那幾個），先寫 `.tmp`、讀回來確認完整再換上，上一版留成 `.prev`。Windows 放在 Rich4.exe 旁邊，macOS 放在 大富翁4.app 旁邊。遊戲資料夾寫不進去（例如放在 Program Files，或 Mac 直接從「下載」裡打開被系統隔離）時，改放在使用者資料夾（AppData）裡的 save。第一次打開時，原來瀏覽器存儲（IndexedDB）裡的存檔會自動複製過來，原來那份不動。（系統設定裡不放任何存檔資料夾的選項——用戶 2026-11-24。）只有 1.3 起的新安裝包（main.cjs／preload.cjs）才有，舊安裝包靠遊戲內更新拿不到，照舊存在瀏覽器存儲。
