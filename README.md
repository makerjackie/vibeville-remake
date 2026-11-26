# VIBEVILLE

一个可以步行和环看的海岸小镇。Saffron Reach 的溪沟从风车脚下经过石桥，在染坊码头入海。Tern Inlet 的四只鹅会沿旅行者走过的路线跟到岸边。建筑、人物、动物、植被、织物和材质均在浏览器中以代码生成，参考帧只用于画面对比。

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
```

每个预设生成一张 1728×990 实拍和一张左右并排对比图。左边是视频参考，右边是 WebGL 画面。交互检查使用实际键盘和鼠标事件，还会保存燕鸥湾的夜景。性能模式使用 1920×1080、像素比 1，每个机位连续运行动画至少 222 帧，报告最后 180 帧的 rAF 间隔、绘制次数和三角形数。范围包含需要更新反射等额外绘制的帧。

- [染坊近景对比](shots/compare_saffron_t03.jpg)
- [染布村月夜对比](shots/compare_saffron_t21.jpg)
- [旅行者与鹅群近景对比](shots/compare_tern_t04.jpg)
- [燕鸥湾全景对比](shots/compare_tern_t10.jpg)
- [完整图集](shots/) 和 [1080p 实测数据](shots/performance.json)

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
village.freeze(true, 2.4)          // 固定动画采样时刻
village.freeze(false)              // 恢复动画
```

两个村庄共用一套模型和材质。渲染器合并静态构件，批量实例化植被和动物；水面通过镜像相机生成低分辨率反射，再结合岸线高度和灯的实际位置绘制碎浪、泡沫及夜间光带。最后的全屏笔触处理保留鱼鳞瓦、织物纹样与窗棂的细节。各轮取舍和差距记录在 [PROGRESS.md](PROGRESS.md)，逐镜分析见 [STYLE.md](STYLE.md)。
