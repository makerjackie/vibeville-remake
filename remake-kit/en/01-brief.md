# Remake VIBEVILLE, a stylized 3D village for the browser

## Background

On November 25, 2026, Danny Postma shared two videos of **VIBEVILLE**, a 3D village he built with Astra 6.2. The original post is at https://x.com/dannypostma/status/2125521082711244920. We have the footage, but no source code or public build. Recreate the village from scratch and get as close as you can to how the footage looks and feels.

Look in `refs/`:

- `refs/*.jpg` contains 16 frames, each 1728 pixels wide. The names follow the pattern `saffron_tXX` and `tern_tXX`, where XX is the timestamp in seconds.
- Optionally, download the clips from the post with yt-dlp, put them in `refs/video/` and use ffmpeg to extract any other frames you need.

Study every reference frame before you start.

## What to look for in the footage

Check these observations against the images yourself.

**Interface.** Overlay HTML on the canvas.

- Top left: a sunburst beside a widely spaced VIBEVILLE wordmark in dark forest green.
- Top right: a translucent cream panel with rounded corners and two menus, one for the village (Saffron Reach or Tern Inlet), the other for lighting (Daylight or Night).
- Bottom left: the village name in large cream serif type with a faint shadow.
- Bottom right: “Drag to orbit · Scroll to zoom · WASD to walk · H to hide”.
- Press H to hide or restore the entire interface.

**Art direction**

- Use faceted, low-poly geometry with hand-painted surfaces. Brush marks should be visible on grass, tree crowns, mountains and water. Aim for the painterly feel of Ghibli and Sea of Thieves.
- Work in warm, saturated colors: orange autumn foliage, dark green cypresses, umbrella pines, purple lavender, scarlet poppies and golden wheat.
- Give the houses red or teal fish-scale roof tiles, cream plaster, dark timber frames and arched windows. One deep-blue timber house bears a sun emblem.
- Paint white ripples on turquoise water and a line of foam along the bank. The houses and boat should cast reflections.
- Use atmospheric perspective and broad brush marks on the distant faceted peaks. Set rounded, dimensional clouds in a pale cyan sky.
- Keep shadows and ambient occlusion soft.

**Saffron Reach, the dyers’ village**

A hilltop windmill turns its red sails above a deep-blue stilt house and several red-roofed homes with smoking chimneys. Hang red, yellow and blue lengths of dyed cloth from lines. Under the market canopy sit three vats filled with yellow, red and blue dye. On the right, cloth spirals around a tall tower beside drying racks. Include a stone arch bridge, steps up the hill, wheat and vegetable plots, sheep and geese. Give the dock a striped awning and a small sailboat. Add street lamps, barrels, a handcart, orange crates and clay pots.

**Tern Inlet**

Build a curved inlet and sandy shore, a striped canopy over the dock and a moored sailboat. Place a blue stilt house, a red-tiled cottage, a barn and sheep on the banks. Plant lavender, poppies and wildflowers in the grass. A flock of birds crosses the distant sky in a V.

**The traveler**

Give the traveler a straw hat, red scarf and large backpack. WASD moves them, with swinging arms, a visible stride and a following camera. About four geese trail behind.

**Night**

Use deep blues and a visible moon. Give the windows a warm yellow glow and make the lamps and lanterns actual point lights. Stretch thin streaks of reflected light across the water. Moonlight should pick out the windmill and buildings.

**Ambient motion**

Turn the windmill, send smoke up the chimneys and birds across the sky. Rock the boat, move the water and stir the grass and flags in the wind. Give the sheep and geese idle animations.

## Technical constraints

- Use TypeScript, Vite and Three.js. Choose WebGPU/TSL or WebGL2, whichever you can run reliably in Chrome.
- Make every asset yourself. Generate geometry in code, paint or procedurally generate textures, use Blender from the command line if installed, or use image generation for original textures and concept art. **Do not download third-party models or textures.**
- Target a steady 60 fps at 1080p in Chrome on M2 Pro-class hardware. Keep draw calls under control, batch geometry and instance repeated objects.
- Start the dev server with `--host 0.0.0.0 --port 5288`.
- Write files only inside this repository.

## Set up the review loop first

Follow the approach in OpenAI’s “Building games with Astra”.

1. Expose `window.__VIBEVILLE__` with controls for village, lighting and camera preset, plus readings for frame time, draw calls and triangle count.
2. Give **every reference frame** a matching camera preset. Pay attention to the framing.
3. Write a Playwright command, `pnpm shots`, that visits each preset and saves a screenshot in `shots/`. Use ffmpeg to place it beside the matching source frame in `shots/compare_*.jpg`. Use a real GPU, for example with `channel: 'chrome'`. Check `WEBGL_debug_renderer_info` to rule out SwiftShader and record the renderer in PROGRESS.md.
4. At the end of each pass, inspect the comparisons yourself, list the differences and revise the scene. Repeat until you can see the gap closing.

## Milestones

Commit and update PROGRESS.md after each milestone.

- **M0, art study.** Analyze the references and write STYLE.md with the palette, materials, brushwork, lighting and prop lists for both villages. Generate style studies or texture samples if helpful.
- **M1, foundation.** Set up the project, HTML overlay, orbit and zoom, village and lighting menus, debug API and screenshot comparisons.
- **M2, Tern Inlet.** Start with the simpler village. Complete it with the walking traveler, following geese and both daylight and night.
- **M3, Saffron Reach.** Build the second village with all its identifying landmarks and props.
- **M4, polish.** Finish the painterly post-processing, reflections, night lighting, ambient animation and performance work. Document setup and controls in README.

## Handoff

Finish with a summary in English. Cover what works, how to run it, the LAN address, where to find the comparisons, the remaining differences and the three changes most worth pursuing next.
