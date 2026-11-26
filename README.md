# VIBEVILLE 复刻版 · VIBEVILLE Remake

> **非官方复刻。** 原作是 **Danny Postma** 的 VIBEVILLE，见他的推文：<https://x.com/dannypostma/status/2125521082711244920>。本项目只参考他公开发布的视频，从零复刻出接近的效果，与原作者没有关联。
>
> **Unofficial remake.** The original VIBEVILLE is by **Danny Postma**, shown in this post: <https://x.com/dannypostma/status/2125521082711244920>. This project was rebuilt from scratch, using only his published footage as reference. It is not affiliated with the original author.

- 在线体验 / Live：<https://vibeville.ynot.games>（English: <https://vibeville.ynot.games/en/>）
- 一键复制复刻提示词和参考图 / One-click remake prompt：<https://vibeville.ynot.games/remake/>

![VIBEVILLE 复刻版](public/remake/share-zh.jpg)

## 这是怎么做出来的 / How it was made

全部代码由 OpenAI Codex CLI（`gpt-6.2-astra`）编写，在一台 Mac mini M2 Pro 上完成。Claude 负责三件事：从原视频里抽出参考帧，写需求，然后每轮看对比图、用真 GPU 复测帧率，再写下一轮的反馈。前后三轮，机器时间约 2 小时 45 分钟。最终是约 3800 行 TypeScript，只依赖 Three.js。几何体、植被、角色和笔触贴图都由代码生成，没有用外部模型或贴图。在 M2 Pro 上，16 个参考机位均约 60 fps。

All code was written by OpenAI Codex CLI (`gpt-6.2-astra`) on a Mac mini M2 Pro. Claude handled three things: extracting reference frames from the original footage, writing the brief, and reviewing each round. A review meant reading the comparison shots, re-measuring frame rates on a real GPU, and writing feedback for the next round. Machine time across three rounds was about 2 h 45 min. The result is about 3,800 lines of TypeScript, with Three.js as the only dependency. Geometry, foliage, characters and brushstroke textures are all generated in code, with no external models or textures. All 16 reference views run at about 60 fps on the M2 Pro.

想自己复刻一遍，打开 [/remake/](https://vibeville.ynot.games/remake/)，点「一键复制」，把内容交给 Codex 或其他编程 agent。提示词原文在 [`remake-kit/oneshot.zh.md`](remake-kit/oneshot.zh.md) 和 [`oneshot.en.md`](remake-kit/oneshot.en.md)。手上没有参考图的话，可以先用 [`image-prompt.zh.md`](remake-kit/image-prompt.zh.md) 生成概念图。

To try it yourself, open [/remake/](https://vibeville.ynot.games/remake/), click **Copy prompt + reference image**, and paste into Codex or any coding agent. The prompts live in [`remake-kit/`](remake-kit/).

## 版权与署名 / Credits & license

- VIBEVILLE 的创意、场景设计和原视频归 Danny Postma 所有（[原推文](https://x.com/dannypostma/status/2125521082711244920)）。
- 仓库不包含原视频。以下内容截自原作者的推文视频，只用于参考和对比，**不适用**本仓库的开源许可：
  - `refs/` 和 `public/remake/refs/` 下的参考帧
  - `public/remake/reference-grid.*`
  - `shots/` 中对比图的原片部分
- 其余代码和文字以 [MIT](LICENSE) 许可发布。
- 仓库历史改写过一次，用来移除原视频。PROGRESS.md 里提到的提交哈希是改写前的值。

VIBEVILLE's concept, scene design and original footage belong to Danny Postma. The original video is not included. The items below are stills from his footage. They are kept for reference and comparison only and are **not** covered by this repository's license:

- reference frames in `refs/` and `public/remake/refs/`
- `public/remake/reference-grid.*`
- the original-footage halves of the comparison shots in `shots/`

Everything else is MIT licensed.

---

## 开发文档（由 Codex 编写）

一个可以步行和环看的海岸小镇。Saffron Reach 的溪沟从风车脚下经过石桥，在染坊码头入海。Tern Inlet 的四只鹅会沿旅行者走过的路线跟到岸边。建筑、人物、动物、植被、织物和笔触材质由代码生成。远海积云使用原创密度场离线生成的散射图集。参考帧用于画面对比。

## 运行

使用 Node.js 22.12 或更高版本、pnpm 和支持 WebGL2 的浏览器。在仓库根目录运行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开 [本机小镇](http://localhost:5288/)。同一局域网中的设备可访问 Vite 打印的 Network 地址。开发服务监听 `0.0.0.0:5288`，端口被占用时会退出。`pnpm build` 构建生产文件，`pnpm preview` 在 5289 预览，可与开发服务同时运行。

## 操作

| 输入 | 效果 |
|---|---|
| 拖动画面 | 围绕当前目标旋转 |
| 滚轮或双指缩放 | 推近或拉远 |
| W / A / S / D | 相对画面的前、左、后、右移动，相机同步跟随 |
| H | 隐藏或恢复全部界面 |
| 右上两个菜单 | 选择藏红湾、燕鸥湾，以及白天、黄昏或夜晚。切换村庄会保留光照 |
| 中 / EN | 切换界面和教程语言，记住本次选择 |
| 如何复刻 → | 打开当前语言的一键复刻页面 |

## 复刻教程与分享

首次访问默认中文，`?lang=en` 和 `?lang=zh` 优先于浏览器保存的选择。中英文分享地址各有独立 HTML，社交平台可以直接读取 OG 和 Twitter 卡片。

| | 中文 | English |
|---|---|---|
| 游戏 | `/` | `/en/` |
| 教程 | `/remake/` | `/remake/en/` |

在教程页点击「一键复制：提示词 + 参考图」，然后粘贴到 Codex App 或 ChatGPT。接收端若只带上其中一项，旁边的小按钮可单独补复制。手头没有参考图时，可以先复制生图提示词，生成四张风格一致的概念图。

页面按语言读取 `remake-kit/oneshot.{zh,en}.md` 和 `remake-kit/image-prompt.{zh,en}.md`。构建时，`scripts/reference-grid.mjs` 用 sharp 把四张原帧和场景标签合成为 `public/remake/reference-grid.png`（2048 × 1174），并生成 WebP 供页面预览。一键复制使用同一条剪贴板记录写入纯文本、PNG 和含内嵌图片的 HTML。完整的 16 张 JPG 位于 `public/remake/refs/`。

## 构建与部署

构建机需要 Node.js 22.12+ 和 pnpm。从仓库根目录运行：

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm preview
```

在 [5289 游戏预览](http://127.0.0.1:5289/) 和 [教程预览](http://127.0.0.1:5289/remake/) 检查最终产物。`dist/` 包含全部 HTML、JS、CSS 和图片，可作为 Cloudflare Workers Static Assets 直接托管。

发布时，在已登录并管理 ynot.games 的 Cloudflare 账户下，由部署者从仓库根目录执行 `pnpm dlx wrangler@4 deploy`。`wrangler.jsonc` 指定 `./dist`、自定义域名 `vibeville.ynot.games` 和 `404-page` 模式。缺失路径使用根目录的双语 404 页。复刻提示词中的参考帧地址使用该域名。详细行为见 [Cloudflare 静态资源 404 文档](https://developers.cloudflare.com/workers/static-assets/routing/static-site-generation/)。

## 上线验收

启动 5289 的生产预览后，在另一终端运行：

```sh
pnpm shots:site
VIBEVILLE_SHOTS_URL=http://127.0.0.1:5289 pnpm shots --perf
```

第一条在 5289 预览源授予 Chrome 剪贴板权限，核对双语提示词原文、PNG 像素和带图 HTML，逐个检查 16 张参考帧，同时验证语言切换、分享卡片和慢帧时的游戏分辨率调整。只验收教程可运行 `pnpm shots:site --remake`。教程中英文整页截图保存在 `shots/site/`，桌面视口为 1440×900，触屏手机视口为 390×844。第二条在 M2 Pro 的原生 1080p 上测速，报告写入 [上线性能记录](shots/site/performance.json)。

正常浏览只为自适应画质累计前台绘制帧数和时间。一个连续三秒窗口的平均帧间隔超过 25 ms 后，当前页面将像素比调至原来的 72%，并把周期性阴影和倒影刷新的间隔加倍。渲染健康状态随时可读，生产版在首次调用 `stats()` 后开始保存详细的 180 帧采样。

## 重拍和验证

截图需要本机安装 Google Chrome，并确保 `ffmpeg` 在 PATH 中。脚本会复用 5288 上的项目服务；服务未启动时会启动临时 Vite，拍完后退出。macOS 目标机通过 Chrome 的 ANGLE Metal 后端渲染。脚本会检查显卡标识、捕获着色器错误并核对预设是否覆盖每张参考帧。

```sh
pnpm shots
pnpm shots tern_t04 saffron_t21
pnpm shots --interactions
pnpm shots --perf
pnpm shots --soak
```

每个预设生成一张 1728×990 实拍和一张左右并排对比图。左边是视频参考，右边是 WebGL 画面。交互检查使用实际键盘和鼠标事件，还会保存燕鸥湾的夜景。

`--perf` 在同一 Metal 页面上以 1920×1080、像素比 1 连续测量全部预设。每镜头等待 222 个实际绘制的动画帧，统计最后 180 个帧间隔。间隔包括等待 GPU 的时间，绘制次数和三角形数包括阴影、反射及全屏处理。遇到空绘制、上下文丢失、低于 58 FPS 或 P95 超过 17.5 ms 会以非零状态退出。[逐镜数据](shots/performance.json)

`--soak` 先预热两个村庄的三种光照，再连续切换 30 次，每次至少绘制 12 帧。脚本逐次对照已预热的几何体和贴图数量。[浸泡记录](shots/soak.json)

### 第三轮画面对照

`pnpm shots:round3` 将每个机位的原片、run1、run2、run3 以原始尺寸上下拼接。`node scripts/colors.mjs` 根据相同机位的实拍计算饱和度、亮度和中景明暗跨度。[染坊近景](shots/round3_saffron_t03.jpg) · [燕鸥湾全景](shots/round3_tern_t10.jpg) · [色彩数据](shots/color.json)

### 第二轮画面对照

`pnpm shots:round2` 使用 ffmpeg，将每个机位的原片、第一轮和第二轮按此顺序从上到下拼接。三层均保留各自的原始分辨率。第一轮的 33 张 JPG 已完整备份。[第一轮图集](shots/run1/)

- [Saffron 染坊近景](shots/round2_saffron_t03.jpg)
- [Saffron 月夜与石拱](shots/round2_saffron_t21.jpg)
- [Tern 河湾近景](shots/round2_tern_t04.jpg)
- [Tern 远山与柏树林](shots/round2_tern_t10.jpg)

默认的 `pnpm shots --perf` 使用硬件 Chrome。若启动独立 Chrome 受限，可在本机 Chrome 打开独立采样页，保持该页在前台，再执行 `pnpm shots --local-tab --perf`。本机接收器只监听 127.0.0.1:5299。它从该标签页接收显卡标识和 16 个机位的原生 1920×1080 帧间隔，完成后写入 `shots/performance.json`。同一入口也支持用 `pnpm shots --local-tab` 拍图。[本地采样页](http://127.0.0.1:5288/scripts/capture.html)

视觉复核可显式选择 Chromium Headless Shell，设置 `VIBEVILLE_REVIEW_BROWSER` 为可执行文件路径后运行 `pnpm shots --software-review`。该模式使用 SwiftShader。附加 `--workload` 会在 1080p 记录逐镜绘制次数和三角形数，帧率须用硬件采样。第一轮的 Metal 帧时间和第二轮的固定机位负载分别归档。[第一轮性能基线](shots/run1/performance.json) · [第二轮 1080p 绘制负载](shots/run2/workload.json)

## 调试接口

以下命令可以在浏览器开发者工具的控制台运行。

```js
const village = window.__VIBEVILLE__
village.presets                    // 16 个参考帧名称
village.setPreset('saffron_t21')   // 还原村庄、光照、相机与角色位置
village.setScene('tern')           // 'tern' 或 'saffron'
village.setTime('night')           // 'day'、'dusk' 或 'night'
village.camera()                   // 当前相机与轨道目标坐标
village.player()                   // 旅行者的世界坐标
village.flock()                    // 四只鹅的平面坐标
village.stats()                    // GPU、分辨率、帧间隔与绘制统计
village.stats().memory             // renderer.info.memory 中的 geometries 和 textures
village.health()                   // 当前 contextLost、累计丢失次数、空绘制和成功渲染帧数
village.freeze(true, 2.4)          // 固定动画采样时刻
village.freeze(false)              // 恢复动画
```

两个村庄共用一套模型和材质。渲染器合并静态构件，批量实例化植被和动物；水面通过镜像相机生成低分辨率反射，再结合岸线高度和灯的实际位置绘制碎浪、泡沫及夜间光带。最后的全屏笔触处理保留鱼鳞瓦、织物纹样与窗棂的细节。各轮取舍和差距记录在 [PROGRESS.md](PROGRESS.md)，逐镜分析见 [STYLE.md](STYLE.md)。
