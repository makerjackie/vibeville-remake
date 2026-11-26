# When you have no footage: a two-stage prompt

First ask Astra to generate the references (stage A). Once you’ve agreed on the look, use the VIBEVILLE workflow to build it (stage B). An interactive Codex session works well for the art review. For the build, leave `codex exec` running in the background.

---

## Stage A. Set the art direction before writing code

I want to make a small stylized 3D village that runs in a browser. You can explore freely and walk a character around. It doesn’t need game mechanics. Start with image generation. Hold off on code until we’ve agreed on the look.

- **View and materials.** Look down at a seaside village from an oblique angle, as if it were a model on a table. Use faceted low-poly geometry with painted gouache surfaces. Give the grass, tree crowns, mountains, rocks and water short strokes that follow their forms. Vary warmth and value within each patch of color. Think Ghibli and Sea of Thieves for the painterly finish.
- **Palette.** Use rich, warm colors. Plant orange autumn trees among dark conical cypresses and a few umbrella pines. Add lavender purple, poppy red and golden wheat. Paint white ripples on teal water and foam at the shoreline. Put rounded cumulus clouds in a pale cyan sky and let distant faceted mountains fade into the air.
- **Buildings.** Give the houses scalloped red or teal roof tiles, cream walls, dark timber frames, arched windows and smoking chimneys. Include a deep-blue stilt house with a sun emblem and a hilltop windmill.
- **Village life.** A sailboat rests beside a dock with a striped canopy. Add geese, a few sheep, lamps, barrels, a handcart and lines of brightly dyed cloth.
- **Traveler.** A straw hat, red scarf and large backpack.

Make four views:

1. A wide aerial view.
2. A close view at the dock.
3. A night view with the moon, lit windows and street lamps. Break their reflections into narrow streaks across the water.
4. The traveler up close with geese following behind.

I’ll review them one at a time. Revise the images until I say the art is approved. Then save the approved images in `refs/` and write `STYLE.md` with hex colors, materials and brushwork, day and night lighting, and a prop list.

---

## Stage B. Build from the approved refs/ and STYLE.md

Build a stylized 3D village for the browser. Match the approved concept art in `refs/` and follow `STYLE.md`.

**Experience**

- Drag to orbit and scroll to zoom.
- WASD moves the traveler. Animate their stride and arm swing, have the camera follow and let the geese trail behind.
- Put village and lighting menus (Daylight, Dusk, Night) at the top right. H hides the interface.
- Turn the windmill, send up chimney smoke, fly birds overhead, rock the boat and stir the grass and flags.

**Technical constraints**

- Use TypeScript, Vite and Three.js.
- Build original assets. Generate geometry in code and make textures procedurally or with image generation. Do not download third-party models or textures.
- Aim for a steady 60 fps in Chrome at 1080p on an M2 Pro. Stay within one million triangles and instance repeated objects. Keep grass and flowers out of the water reflection pass.
- Run the dev server with `--host 0.0.0.0 --port 5288`.

**Set up the review loop before building the scenes**

1. Expose `window.__GAME__` with village, lighting and camera controls. Report frame time, draw calls, triangle count, `renderer.info.memory` and whether the WebGL context has been lost.
2. Match a camera preset to every approved image in `refs/`.
3. Implement `pnpm shots` with Playwright and `channel: 'chrome'`. Capture each preset and use ffmpeg to put concept art and render side by side. Check that the renderer isn’t SwiftShader and make the script fail on zero draw calls or context loss.
4. Implement `pnpm shots --perf` to benchmark every view consecutively on one page. Add a soak test with 30 village and lighting changes. Check that resource counts stay bounded.
5. After every round, inspect the comparisons, list discrepancies, make changes and capture again. Review each scene at least twice.

**Milestones.** Commit and update PROGRESS.md after each one.

- M1: foundation, interface, camera, debug API and screenshot script.
- M2: the first village, traveler and geese, in daylight and at night.
- M3: the second village.
- M4: painterly post-processing, water reflections, night lighting, performance and README.

Make the tradeoffs yourself and record the reasons in PROGRESS.md. Keep working without stopping to ask me. Finish with a summary in English of what you built, how to run it, where to find the comparisons, the remaining differences from the concept art and the three most worthwhile next steps.
