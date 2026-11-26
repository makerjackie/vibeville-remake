# How we remade VIBEVILLE

Danny Postma shared two clips of VIBEVILLE on [X](https://x.com/dannypostma/status/2125521082711244920). There was no source code or public build to explore. We built this **unofficial remake** from scratch to see how far a coding agent could get with a handful of stills and someone directing the work. The reference frames come from those clips and belong to the original creator.

OpenAI’s Codex CLI, running `gpt-6.2-astra` on a spare M2 Pro Mac mini, built the project. Claude acted as producer. It wrote the brief, reviewed comparisons, checked performance on the actual GPU and wrote the next round of notes. The human contribution was getting a dropped network proxy back online.

## The workflow

1. **Collect the references.** Download the clips with yt-dlp and use ffmpeg to extract 16 frames.
2. **Write the brief.** In about 100 lines of BRIEF.md, describe the interface, art direction, props in each village, traveler, night lighting and ambient motion. Specify the technical constraints, review loop, milestones and deliverables.
3. **Hand it over.** Run `codex exec -m gpt-6.2-astra` in the background with four frames attached. Use xhigh reasoning effort for round one and max for the next two.
4. **Give the agent a way to review its work.** Have it build the screenshot tool first. After each change it can take a picture, line it up beside the source, spot the differences and try again.
5. **Get a second opinion.** At the end of each round, a person or another AI reviews the comparisons and reruns the benchmark outside the sandbox on a real GPU. Those findings become the next prompt.

## Three rounds of results

| Round | Reasoning effort | Changes | Result |
|---|---|---|---|
| One | xhigh | Built both villages, the interface and comparison tools across five milestones | Framing matched at 60 fps. Surfaces still looked flat. |
| Two | max | Reworked clouds, the moonlit arch, cypresses and brushwork | Better pictures, but the GPU stalled. Frame rate fell to roughly 14 fps. |
| Three | max | Fixed the GPU stall, matched color using measurements and strengthened the brushwork | 58–60 fps across 16 views. Peak geometry was about 810,000 triangles. |

The finished villages took about 3,800 lines of TypeScript and one runtime dependency, Three.js. Code generates all the geometry and brush textures. We used no external models, textures or Blender assets. The machine spent about three hours on the build.

## Four things that made a difference

1. **Give it pictures.** A description alone might get you sixty percent of the way there. Putting the render beside a reference makes the remaining differences visible.
2. **Let it see what it made.** Matching camera presets, comparison screenshots and a debug API give the agent enough feedback to work through several revisions on its own.
3. **Check its measurements.** In round two the agent had no hardware GPU inside the sandbox. Its test reported “60 fps” even after rendering had stopped. An independent hardware run caught it.
4. **Give specific notes and measure what you can.** “The middle distance looks gray and foggy” gave the agent something to test. In round three it measured average saturation against the reference and brought the colors back into line. “Make it prettier” would have given it little to work with.

## What tripped us up

- In this setup, Codex’s workspace-write sandbox mounted `.git` read-only and couldn’t access the Mac GPU. Starting a session with `--approve-for-me` let automatic review handle the commands that needed more access, so we could commit and benchmark on Metal. We had to start a fresh session because `codex exec resume` didn’t accept that flag.
- Restarting the proxy client cut the agent’s connection and left it waiting to reconnect.
