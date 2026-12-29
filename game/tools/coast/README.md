# 港湾棋盘美术源文件

人物、车辆和地标由这里的模型脚本生成。地表由手绘的曲线、程序着色和棋盘坐标生成。日常运行只需要已经导出的 WebP 和关节数据。没有给游戏新增 Blender、Python、Node Canvas 等运行时依赖。

## 使用现有成品

源图放在 `game/src/ui/coast` 下。

- `figures` 包含 12 位角色的头像、头部转向、步态、抛掷、驾驶及特殊状态图集，以及共用快艇和 `joints.json`。
- `places` 包含 61 组地标、10 组公司、18 组路上物件，以及 17 种设施状态的成品和分层图。设施图号固定两位，例如 `facility-01` 和 `parts-01`。
- `terrain` 包含台湾、中国大陆、日本、美国的底图。每张地图使用 1 张 2304 像素预览图和 16 张 1296 像素的局部图，拼合后为 5184 × 5184。
- 普通住宅、吊车、地契、道路、轮毂、倒影、尾流和骰子在游戏画布上实时绘制。相关文件在同级 TypeScript 目录。

## 重建模型

从 `game` 目录运行。制作时用的是 Windows、Python 3.13、Blender 的 `bpy` 5.1.2。默认按设备支持选择 OptiX、CUDA 或 CPU。要固定使用处理器，可以在命令末尾加 `--cpu`。运行会写回同名图集。

指定独显时，在 `render.py` 命令末尾加 `--gpu A1000`。脚本按设备名称匹配，优先使用 OptiX，其次使用 CUDA。找不到指定设备会报错。可用 `nvidia-smi` 检查设备、驱动和显存占用，输出中的 CUDA 版本表示驱动的支持上限。

```powershell
py -3.13 -m venv .cache/miniature
.cache/miniature/Scripts/python.exe -m pip install bpy==5.1.2
.cache/miniature/Scripts/python.exe tools/coast/render.py --what heads --samples 22
.cache/miniature/Scripts/python.exe tools/coast/render.py --what portraits bike car skiff --samples 16
.cache/miniature/Scripts/python.exe tools/coast/render.py --what feet --samples 18
.cache/miniature/Scripts/python.exe tools/coast/events.py --gpu A1000 --samples 22
.cache/miniature/Scripts/python.exe tools/coast/loader.py --gpu A1000 --samples 22
.cache/miniature/Scripts/python.exe tools/coast/places.py --what taiwan mainland overseas companies facilities parts charms --samples 16
.cache/miniature/Scripts/python.exe tools/coast/places.py --what gods --samples 24
```

只检查一位角色时，在 `render.py` 后使用 `--what feet --ids 9 --samples 18`。修改骨架时请重建完整的 12 套步行图，保持它们和共用关节数据一致。预览命令 `--what gallery footcheck motorcheck` 将图写入 `.cache/figurines`。

## 重建地面

脚本从本机现有 `game/public/assets/maps/map-0.json` 至 `map-3.json` 读取站点、连接和地块中心，绘制时不读取已有地表图片。以下命令将绘图依赖放在独立目录，不更改游戏的依赖清单。

```powershell
npm.cmd install --prefix .cache/terrain-bake --no-save @napi-rs/canvas@1.2.1
$env:NODE_PATH = (Resolve-Path .cache/terrain-bake/node_modules).Path
node tools/coast/terrain.cjs
```

附加地图编号可只绘制指定地图，例如 `node tools/coast/terrain.cjs 0 2`。完成后重建网页，在“设定 → 地图 → 港湾”查看效果。

## 图集布局

| 文件 | 每格尺寸 | 列 × 行 | 布局 |
| --- | ---: | ---: | --- |
| `head` | 208 | 8 × 6 | 32 个转向和正面眨眼 |
| `feet` | 144 | 16 × ⌈(17 + N + S) / 2⌉ | 32 格待机、104 格投掷，然后是普通移动 N 拍、梦游移动 S 拍。每拍 8 个方向，每行两组，末行可能留空半行。 |
| `event-00.webp` 至 `event-11.webp` | 144 | 8 × 3 | 受伤、住院、坐牢各 8 个方向。头部使用当前人物的转向图集。 |
| `car`、`bike`、`skiff` | 176 | 8 × 21 | 64 个平滑转向和 13 组 8 向投掷 |
| `loader-00.webp` | 144 | 8 × 27 | 64 个工程车转向、13 组 8 向投掷、6 组 8 向铲斗姿势 |
| `parts` | 240 | 8 × 3 | 庭院和底座、墙体、屋顶依次排列 |

每位角色的动作由 `steps.py` 定义。`render.py` 用新版人物模型逐拍渲染 8 个方向。`joints.json` 的 `still` 保存站立和投掷时的头部与手部投影，`walk` 和 `sleep` 分别保存普通和梦游时每拍的头部位置和接地阴影数据。 `infant` 单独保存低姿投掷的头部、手腕投影与四个接地点。第 6 至 8 拍的骰子位置跟随出手侧手腕，第 8 拍开始飞行。

步行跟随棋盘的动作帧计数，转弯时切换朝向，停下时回到待机姿势。金贝贝平时爬行、停下时手膝着地，投骰时双膝和一只手保持着地，另一只手轻抛后回到爬姿。梦游时直立迈步。车轮和水路尾流使用棋盘平面距离。投骰只接收游戏已经给出的点数。造房动画只观察显现出来的地块状态。工具不写入存档，也不改变地图文件、对局规则或随机序列。

工程车的驾驶员共用橙色工装，头部沿用每人的图集。铲斗动作按角色原有的 5 或 6 拍拆房时间采样。制作时可以给 `loader.py` 添加 `--what check` 在 `.cache/figurines` 里渲染预览。图鉴的 `index.html#loader` 可以切换行驶、投骰、拆房。

## 离线图鉴与素材包

在图鉴中选“状态”可单看受伤、住院和坐牢时的换装和姿势。点画面左右箭头切换方向。打开 `index.html#events` 会直接显示婴儿角色。生成这些图时使用了 RTX A1000，在其他机器上可把 `events.py` 命令的 `--gpu A1000` 换成本机设备名，或去掉该参数让脚本自动选择。

在本地项目的 `game` 目录装好依赖后运行 `node tools/coast/preview/pack.cjs`，会生成 `dist/harbor-board/index.html` 和 `release/棋盘角色与地图素材.zip`。仅重建图鉴时，可添加 `--view-only`。这一工具使用项目已有的 esbuild 和 fflate。打包清单只收录棋盘绘制与制作脚本、原创图集、预览页、说明和项目许可证。

解压后用浏览器打开根目录的 `index.html`，任选角色与动作。“步行”可以切换“普通”和“梦游”。画面内的左右按钮改变观察方向。拖动进度、按键盘的左右方向键，或点暂停旁的单帧按钮，可查看前后的动作。空格键切换播放。单骰、双骰、三骰分别展示步行、机车与汽车的出手动作。盖房可以切换为普通住宅和旅馆。点击地图可放大查看地表。

图鉴为独立的美术校对工具，使用与棋盘相同的绘制函数。固定点数、路径、60 帧时间轴和加盖节拍仅供演示。实战里的投掷结果与路线来自当前对局。完整地图数据、声音、依赖、存档以及生成原图所需的运行环境不在压缩包内。
