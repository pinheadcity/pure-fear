# PURE FEAR

A WebXR hell simulator for Meta Quest 3 (Quest Browser), with a desktop fallback (mouse/keyboard or gamepad).

**Native Quest version (Unity, recommended):** see [`unity/README.md`](unity/README.md).

**Browser version (older, lighter):** https://pinheadcity.github.io/pure-fear/

## ⚠ Content warning — adults only (18+)
Extreme horror: hell as the Bible describes it. Burning and charred bodies, the dead in heaps with worms, souls in torment,
darkness, falling, sudden loud sounds. No sexual content, no real people. No rapid strobe flashing.
VR can cause motion sickness: use snap turn, teleport, seated mode and the comfort vignette if needed.

**In VR, holding both grip buttons for 2 seconds always opens the pause / exit menu.** On desktop press Esc.

## The game: hell, as Scripture describes it
No ferrymen, no pitchforks, no cartoon devils. Four places, each read to you from the King James Bible as you walk through it.
1. **Outer Darkness** — *"a land of darkness... where the light is as darkness"* (Job 10:22). A dust plain of the dead,
   weeping and gnashing of teeth in the dark around you (Matthew 8:12). Walk toward the only light.
2. **The Bottomless Pit** — *"a smoke out of the pit, as the smoke of a great furnace"* (Revelation 9). Giants bound in
   everlasting chains on its walls (Jude 1:6). Then something rises out of the smoke.
3. **Gehenna** — the valley where *"their worm dieth not, and the fire is not quenched"* (Mark 9:44). At its end, the rich
   man in the flame calls across the great gulf (Luke 16).
4. **The Lake of Fire** — burning with brimstone (Revelation 20, 21). *"The smoke of their torment ascendeth up for ever
   and ever."*

Every soul is its own body: starved or swollen, folded double or arched back, wrung, burned through, never repeated.
And the demons are original, drawn from Scripture:
- **Legion** (Mark 5:9) — *"My name is Legion: for we are many."* The damned fused into one writhing body that turns to follow you.
- **The Nephilim** (Genesis 6:4) — starved giants at the edge of the outer darkness, always facing you, never where you last saw them.
- **The Locusts of the Abyss** (Revelation 9:7-10) — faces of men, crowns like gold, wings, and tails like scorpions.

The world is sculpted terrain, noise-displaced rock, GPU smoke and fire, and real scanned people frozen in torment.

## Controls
| | VR (Quest) | Desktop | Gamepad |
|---|---|---|---|
| Move | Left stick (or teleport, or ARM SWING: swing your arms like walking) | WASD | Left stick |
| Turn / look | Right stick (snap/smooth) | Mouse | Right stick |
| Use (hold) | Trigger | E / click | A or RT |
| Run | Left stick click | Shift | LB |
| Crouch (harder to see) | Y toggle (can be turned off) or crouch physically | C | B |
| Skip a line of dialogue | B or X | R or Enter | — |
| Pause | Hold both grips 2 s | Esc | Start |

Options include arm-swing walking on/off, the Y crouch button on/off, spoken dialogue on/off and the microphone ("they hear you").

`?unlock=all` in the URL unlocks every chapter for testing.

## Tech
Three.js 0.170 via CDN import map, plain ES modules, no build step. CC0 photo-scanned textures and props (Poly Haven),
CC0 recorded sounds (OpenGameArt), CC-BY characters and set pieces (Sketchfab), voices (ElevenLabs). See `CREDITS.md`.
Quest-friendly: merged static geometry, low-res WebP textures, fog, fixed small light set, foveation.

```
src/main.js     game loop, menus, hiding, capture
src/world.js    scripting toolkit (stages, triggers, props, decals)
src/nights.js   the four chapters
src/hell.js     hell: terrain, rock, smoke/fire, lava, crowds of the damned, chains, worms, locusts
src/cast.js     realistic characters, baked poses, voiced lines (src/lines.js)
src/hunter.js   navigation graph and the hunter AI
src/assets.js   texture / model / sound loading
src/player.js   locomotion, flashlight, noise
src/audio.js    spatial audio: samples + synthesized dread layer, microphone
src/input.js, src/ui.js, src/save.js, src/engine.js, src/textures.js
```
