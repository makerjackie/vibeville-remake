# Recreate VIBEVILLE in one pass: a stylized 3D coastal village for the browser

The attached 2×2 grid shows four stills from Danny Postma’s VIBEVILLE footage (https://x.com/dannypostma/status/2125521082711244920):
- Top left: Saffron Reach, Daylight. A close-up of the dyers’ workshop.
- Top right: Saffron Reach, Night. A wide view of the village.
- Bottom left: Tern Inlet, Daylight. A close-up of the dock and the traveler.
- Bottom right: Tern Inlet, Daylight. A wide view of the inlet.

All 16 reference frames (1728 px wide) are available at `https://vibeville.ynot.games/remake/refs/<name>.jpg`. Use these names:
saffron_t00, saffron_t03, saffron_t06, saffron_t09, saffron_t12, saffron_t15, saffron_t18, saffron_t21, saffron_t24, tern_t00, tern_t02, tern_t04, tern_t06, tern_t08, tern_t10, tern_t12.
Download them all into `refs/` and study each one before you start.

**You have one pass. There will be no second round of feedback.** Finish the work independently without stopping to ask questions. When you need to make a trade-off, use your judgment and record your reasoning in PROGRESS.md.

## What to build
Build a 3D village you can explore freely in the browser. It needs two scenes, a choice of lighting and a playable character. No game objectives are necessary.

**Interface** (HTML over the canvas)
- Top left: a sunburst next to the widely spaced wordmark `VIBEVILLE`, both in dark forest green.
- Top right: a translucent cream panel with rounded corners and two dropdowns, one for the scene and one for the time of day (Daylight / Dusk / Night).
- Bottom left: the current scene name in large cream serif type with a subtle shadow.
- Bottom right: a small hint reading “Drag to orbit · Scroll to zoom · WASD to walk · H to hide”.
- Press H to hide or restore the entire interface.

**Controls**
- Drag to orbit and scroll to zoom.
- Move the traveler with WASD. Animate their arm swing and stride, and have the camera follow.
- Give the traveler a straw hat, a red scarf and a large backpack. Four geese follow behind.

**Saffron Reach (the dyers’ village)**
- A hilltop windmill with turning red sails.
- A dark blue timber house on stilts, with a sun emblem on the wall and arched windows.
- Several red-tiled houses with smoking chimneys.
- Red, yellow and blue lengths of dyed fabric hanging on a line.
- Three dye vats beneath a market pavilion, filled with yellow, red and blue dye respectively.
- A tall tower wrapped in a spiral of colorful fabric, with a drying rack nearby.
- A stone arch bridge leading to stone steps up the hill.
- Wheat fields, vegetable plots, sheep and geese.
- A striped awning over the dock and a small sailboat moored alongside.
- Street lamps, barrels, a handcart, baskets of oranges and clay pots.
- A huge pale gray rock arch in the distance, in the upper left of the view.

**Tern Inlet**
- A bend in the river with a sandy beach.
- A dock with a striped awning and a moored sailboat.
- A blue stilt house, a red-tiled cottage, a barn and sheep.
- Lavender, poppies and wildflowers in the grass.
- A distant flock of birds flying in a V formation.

**Night**
- A deep blue palette, a moon and hand-painted clouds in the night sky.
- Warm yellow light in the windows. Use actual point lights for street lamps and lanterns.
- Narrow, broken reflections of lights on the water.
- Moonlight catching the edges of buildings and trees.

**Ambient animation**: turn the windmill sails, send smoke up the chimneys and birds across the sky, rock the boat gently, move the water, sway the grass and fabric in the wind, and give the sheep and geese idle animations.

## Art direction (where the look can go wrong)
1. **The brushwork gives the village its character.** Use faceted low-poly geometry with hand-painted gouache strokes on every surface. Make short, directional strokes visible on grass, tree crowns, mountains, rocks, water and roofs. Vary both temperature and value within each patch of color. Layer original brush textures using world-space coordinates or triplanar mapping, letting them affect both the color and the transition between light and shadow. Avoid flat low-poly fills and conventional toon shading.
2. **Trees.** Build the crowns of orange autumn broadleaf trees from clusters of painted leaves. Use plenty of dark green, tapering cypresses and just a few umbrella pines.
3. **Clouds.** Build fluffy cartoon cumulus clouds with volume, bright sunlit tops and blue-gray undersides. Avoid flat, jagged bands.
4. **Mountains and rocks.** Combine low-poly facets with brush marks that follow the rock strata. Use atmospheric perspective on distant mountains.
5. **Color.** Keep colors saturated and clear. Keep the middle distance from looking gray or washed out, and use fog and atmospheric perspective sparingly. Check the result numerically: calculate average saturation and brightness for the reference frames and your screenshots, and bring them within a few percentage points of each other.
6. **Water.** Use turquoise water with white painted ripples, a line of foam at the shore and visible reflections of houses and boats.

## Technical requirements
- Use TypeScript, Vite and Three.js (WebGL2), with three as the sole runtime dependency.
- Make every asset yourself. Generate geometry in code and textures procedurally, or use image generation for original textures. Do not download third-party models or textures.
- Target a steady 60 fps in Chrome at 1080p on an M2 Pro or equivalent GPU. Stay under one million triangles and instance repeated objects.
- **Water reflections can exhaust the GPU:**
  - Render only major objects such as tree crowns, buildings, boats and characters into the reflection. Use a sparse terrain mesh and skip individual flowers, grass and paving stones.
  - Do not switch render targets partway through drawing the main scene into a multisampled target.
  - Update reflections and shadows on different frames.
  - Keep at most two frames queued on the GPU.

  These issues caused GPU timeouts and resets in an earlier build.
- Prevent resource leaks when switching scenes or lighting. Dispose of render targets, textures and geometry when they are no longer needed.
- Run the dev server with `--host 0.0.0.0 --port 5288`.

## Verification (set this up before working on the art)
1. Expose a debugging interface at `window.__VIBEVILLE__` that can:
   - Switch scenes and lighting, and select camera presets.
   - Report frame times, draw calls, triangle counts, `renderer.info.memory` and whether the WebGL context has been lost.
2. Match each reference frame with a camera preset that reproduces its viewpoint.
3. `pnpm shots`: use Playwright (`channel: 'chrome'`) to capture every preset. Use ffmpeg to place each capture beside its reference frame in `shots/compare_*.jpg`. Fail the script if the draw call count is zero or the context is lost.
4. `pnpm shots --perf`: measure frame rates across all presets in a single page session. `pnpm shots --soak`: switch scenes and lighting 30 times in succession and verify that geometry and texture counts do not grow.
5. Use `WEBGL_debug_renderer_info` to confirm that rendering runs on a real GPU. If the sandbox only offers SwiftShader, explicitly write “Performance unverified” in PROGRESS.md. Never draw performance conclusions from software-rendered frame rates.
6. For each scene, do at least three passes: capture screenshots, inspect the comparisons, list the discrepancies and revise the scene.

## Milestones (commit and update PROGRESS.md after each one)
- M0 — Style study. Write STYLE.md with the palette (hex values), materials, brushwork, lighting and an inventory for each scene.
- M1 — Foundation. Build the interface, camera, debug API, screenshot tools and performance scripts.
- M2 — Tern Inlet. Start with this simpler scene. Include the traveler, the geese and all three lighting settings: Daylight, Dusk and Night.
- M3 — Saffron Reach. Include every landmark and all three lighting settings: Daylight, Dusk and Night.
- M4 — Polish. Refine brushwork, clouds, reflections, night lighting, ambient animation and color matching. Run performance and soak tests, and finish the README.

## Delivery
Finish with a summary in English covering:
- What you built and how to run it.
- Where to find the comparison images.
- A table of measured performance, including the renderer used.
- Where the result still differs from the reference frames.
