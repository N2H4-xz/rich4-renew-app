# 大富翁4 重制版 App（rich4-renew-app）

## 港湾版 · Windows 10 / 11 x64 和 macOS 通用版

[下载两个平台的安装包及校验文件](https://github.com/N2H4-xz/rich4-renew-app/releases/latest) · [Windows 说明](game/desktop/PORTABLE.txt) · [Mac 说明](game/desktop/MAC.txt) · [构建说明](game/desktop/README.md)

**联机分散出生**　请全员更新到 v1.4.2-coast.4，重新建房开局。派对模式会尽量让玩家之间相隔 8 至 12 格或更远，地图拥挤时会缩短间距。单机和有旧版玩家的房间仍沿用原来的随机出生规则。

本分支基于 [iam567/rich4-renew-app v1.4.2](https://github.com/iam567/rich4-renew-app/tree/v1.4.2)。新增棋盘、角色与界面表现、独立缩放和定位，修复联机大厅电脑席位显示。新版普通牌池开局只有一张均富卡，与普通 1.4.2 混玩时沿用旧版规则。

**第一次启动需要已有的本地素材。** 解压港湾版后双击 `Rich4-Coast/Rich4.exe`。程序会查找已有素材，未找到时把本地的 `rich4-assets.tar` 或 `rich4-1.4.2-windows.zip` 拖入窗口即可，无需解压素材包。也可选择已有的 `Rich4` 或 `assets` 文件夹。请保留选中的文件或目录，后续更新沿用所选位置。本版不附带上游独立素材包，不覆盖原程序，不接受上游热更新。

## 上游项目介绍

大富翁4是我童年最喜欢的游戏，现在闲着没事的时候，我还是喜欢拿出来玩上一会。一玩就很容易沉浸进去。
4代的成功，让我对接下来推出的5代大感失望。
本来他可以把4代美化一下，游戏机能更新一下，就可以算得上是一个很棒的游戏了。
但他却偏偏选择发售他们认为很好玩的新的游戏机制。

既然他们不懂得做游戏，那么就由我来做吧。
高解析度重制版的 App 源码：Vite + TypeScript 遊戲本體，Capacitor 打包成 iOS App。
規則依原版反組譯還原（見 `docs/rules/`），另有新玩法「大富豪模式」（東京／大阪／札幌／九州／沖繩 12 人全國戰）。

同时也增加了新地图新玩法——歌舞伎町。在夜生活的世界里，有一套独立的事件系统与建筑风格。
更多的玩法，等我想到了就慢慢的更新。

完整素材（原版提取、高清重繪、地圖、地表、音效）不放進 Git，放在 Releases 的 `rich4-assets.tar`；地圖製作與生圖工具不在這裡。

## 游戏截图

| | |
|:---:|:---:|
| <img src="screenshots/01-title.jpg" width="420" alt="标题画面"><br>标题画面 | <img src="screenshots/02-classic-taiwan.jpg" width="420" alt="原版台湾地图"><br>原版台湾地图 |
| <img src="screenshots/03-tokyo.jpg" width="420" alt="东京"><br>东京（大富豪模式五城之一） | <img src="screenshots/04-kabukicho.jpg" width="420" alt="歌舞伎町"><br>新地图：歌舞伎町 |
| <img src="screenshots/05-jiqing-tiananmen.jpg" width="420" alt="激情岁月"><br>新地图：激情岁月 | <img src="screenshots/06-lottery.jpg" width="420" alt="乐透彩券行"><br>乐透彩券行 |
| <img src="screenshots/07-missile-film.jpg" width="420" alt="飞弹动画"><br>道具和高级卡片的电影动画 | <img src="screenshots/08-party-taunt.jpg" width="200" alt="派对模式"><br>派对模式：联机对战与嘲讽 |

下载：[最新版安装包](https://github.com/iam567/rich4-renew-app/releases/latest)（安卓 APK、iPhone IPA、Windows、Mac）

## 目錄
- `game/src/core` 規則引擎（回合、地產、股票、卡片、道具、事件、大富豪模式）
- `game/src/ui` 畫面與動畫
- `game/ios` iOS 工程、`game/android` 安卓工程（Capacitor 7）
- `game/scripts` 素材連結、打包、安裝到 iPhone
- `docs/rules` 規則文件

## 執行
```bash
cd game
npm install
# 素材：下載 Releases 裡的 rich4-assets.tar（和 .sha256），檢查後解壓到 game/public
gh release download assets -p 'rich4-assets.tar*'
shasum -a 256 -c rich4-assets.tar.sha256
mkdir -p public && tar -xf rich4-assets.tar -C public
npm run dev
npm test
npm run ios      # 打包並安裝到已連接的 iPhone
npm run package  # 出安裝包到 game/release/：安卓 APK（可直接安裝）＋ 未簽名 iOS IPA
```

## 授權
GPL-3.0-or-later（規則研究引用 mytbk/rich4，見 `THIRD_PARTY.md`）。Releases 裡的大富翁4 原遊戲資源及其重繪不在此授權範圍，僅供私人使用。
