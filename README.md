# VIBEVILLE

一个可以步行和环看的海岸小镇。Saffron Reach 的溪沟从风车脚下经过石桥，在染坊码头入海。Tern Inlet 的四只鹅会沿旅行者走过的路线跟到岸边。建筑、人物、动物、植被、织物和笔触材质由代码生成。远海积云使用原创密度场离线生成的散射图集。参考帧用于画面对比。

## 运行

使用 Node.js 22.12 或更高版本、pnpm 和支持 WebGL2 的浏览器。在仓库根目录运行以下命令。

```sh
pnpm install --frozen-lockfile --store-dir .codex-run/pnpm-store
pnpm dev
```

打开 [本机小镇](http://localhost:5288/)。同一局域网中的设备可访问 Vite 打印的 Network 地址；本次验证使用 [192.168.1.110:5288](http://192.168.1.110:5288/)。开发服务监听 `0.0.0.0:5288`，端口被占用时会退出。生产构建使用 `pnpm build`，停止开发服务后可以运行 `pnpm preview` 查看构建结果。

## 操作

| 输入 | 效果 |
|---|---|
| 拖动画面 | 围绕当前目标旋转 |
| 滚轮或双指缩放 | 推近或拉远 |
| W / A / S / D | 相对画面的前、左、后、右移动，相机同步跟随 |
| H | 隐藏或恢复全部界面 |
| 右上两个菜单 | 选村庄和 Daylight、Dusk 或 Night。切换村庄会保留所选光照 |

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
