Round three, in a fresh session. Read BRIEF.md, STYLE.md and PROGRESS.md first to pick up where the first two rounds left off.

## 1. Fix the performance regression first

I ran `pnpm shots --perf` outside the sandbox on the M2 Pro using Metal. These 16 views were measured in one continuous run. In round one they all held 60 fps with a p95 frame time of 16.8 ms.

| Preset | fps | p95 ms | draw calls | Peak triangles |
|---|---|---|---|---|
| saffron_t00 | 58.1 | 16.8 | 121 | 1.48M |
| saffron_t03 | 59.0 | 16.8 | 102 | 1.20M |
| saffron_t06 | 56.5 | 33.3 | 102 | 1.21M |
| saffron_t09 | 49.1 | 50.0 | 121 | 1.21M |
| saffron_t12 | 43.4 | 66.6 | 121 | 1.48M |
| saffron_t15 dusk | 25.8 | 133 | 139 | 1.49M |
| saffron_t18 night | 19.3 | 200 | 127 | 1.49M |
| saffron_t21 night | 16.8 | 233 | 138 | 1.49M |
| saffron_t24 night | 13.8 | 283 | 135 | 1.49M |
| tern_t00 | 17.5 | 250 | 151 | 1.71M |
| tern_t02 | 18.2 | 250 | 78 | 1.71M |
| tern_t04 through t12 | reported 60 | 16.7 | **0** | **0** |

My reading of the results:

- Frame rate keeps falling over the course of the run. Look for resources leaking on village or lighting changes, including render targets, textures or geometry that never get disposed, and objects allocated every frame. The scene’s baseline cost alone wouldn’t explain that pattern.
- Starting at tern_t04, draw calls drop to zero. Rendering has stopped, possibly because the WebGL context was lost. Those 60 fps readings are invalid.

Find and fix the root cause. Expose `renderer.info.memory` and context loss through the debug API. Make the screenshot runner fail if draw calls reach zero or the context is lost. Add a soak test that switches village and lighting 30 times and checks that geometry and texture counts don’t keep climbing.

Verify on an actual Metal GPU with `pnpm shots --perf` and check that the renderer isn’t SwiftShader. In one continuous run, all 16 views must reach at least 58 fps with p95 at or below 17.5 ms. Aim to keep the triangle count under one million.

## 2. Color

Round two looks grayer and foggier than the source, especially in the washed-out middle distance. See shots/round2_tern_t10.jpg and shots/round2_saffron_t03.jpg. The original has stronger saturation and contrast, with clearer air. Ease back the fog and atmospheric perspective and restore the color. Compare average saturation and brightness in matching frames to guide the adjustment.

## 3. Brushwork

The strokes still disappear too readily, especially on the ground, grass and distant mountains. Bring them out while staying within the frame budget.

## Handoff

Commit each major change separately and update PROGRESS.md. Before generating new images, copy the current shots/*.jpg into shots/run2/. Use ffmpeg to create shots/round3_*.jpg with four rows, ordered source, run1, run2, run3. Finish with a summary in English and a performance table comparing all three runs.
