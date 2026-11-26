# 开发记录

## M0 · 风格研究

已逐张查看两组共 16 张关键帧，逐镜构图、调色、材质和物件清单见 STYLE.md。参考帧仅用于对比，场景中的内容以几何、着色器和程序绘制的纹理生成。选用 Three.js WebGL2，便于在目标机 Apple M2 Pro 的 Chrome/ANGLE Metal 上直接测量。第 15 秒的选择器和光线明确是 Dusk，保留为第三种光照以准确覆盖该镜头。场景以局域网本地运行交付。

## M1 · 可验证的骨架

实现全屏 WebGL2 画布、参考 UI、OrbitControls、场景/时间选择器、H 开关、16 个镜头和调试接口。pnpm build 通过。pnpm shots 在 1728×990 输出了全部 16 张实拍和 16 张左右对比图；脚本会拒绝软件渲染器。WEBGL_debug_renderer_info 实测为 ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro, Unspecified Version)。已查看 tern_t10 的首次对比，四角 UI 位置基本匹配，临时地块尚无河湾、两岸、建筑和天际线。下一步以这张远景和 t04 近景共同约束燕鸥湾地形。截图时的帧率含浏览器截图和切换开销，1080p 连续运行另测。
