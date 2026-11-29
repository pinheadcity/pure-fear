# PURE FEAR

A WebXR hell simulator for Meta Quest 3 (Quest Browser), with a desktop fallback (mouse/keyboard or gamepad).

**Play:** https://pinheadcity.github.io/pure-fear/

## ⚠ Content warning — adults only (18+)
Extreme horror set in hell: graphic depictions of the damned suffering, burning bodies, torture, demons, being hunted
and caught, sudden loud sounds and darkness. No sexual content, no real people. No rapid strobe flashing.
VR can cause motion sickness: use snap turn, teleport, seated mode and the comfort vignette if needed.

**In VR, holding both grip buttons for 2 seconds always opens the pause / exit menu.** On desktop press Esc.

## The game: a descent through hell
You do not remember dying. A voice at your shoulder (the Guide) walks you down, circle by circle. Fully voiced (ElevenLabs).
1. **The Gate** — a canyon lined with the kneeling dead, down to a mouth of bone the height of a cathedral. Read the words above it.
2. **The River** — a seated ride across a river of fire in the ferryman's boat. The drowning reach for the boat.
3. **The Plain** — an endless line of the dead walking under a rain of fire, watched by pig-faced herders.
   Walk *in* the line, at its pace, and they won't look twice. Step out or run and they come for you.
4. **Dis** — the burning city: rows of open, burning graves, and the Butcher at his work. Cross it without being seen.
5. **The Ice** — the bottom. It isn't fire. Souls frozen under the ice, and something enormous, frozen to the waist, still chewing.

Inspired by the medieval idea of hell's circles. Original writing; no real people.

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
src/nights.js   the five circles
src/hell.js     hell: sky, lava, embers, crowds of the damned, cliffs, cages
src/cast.js     realistic characters + voiced lines (src/lines.js)
src/hunter.js   navigation graph and the hunter AI
src/assets.js   texture / model / sound loading
src/player.js   locomotion, flashlight, noise
src/audio.js    spatial audio: samples + synthesized dread layer, microphone
src/input.js, src/ui.js, src/save.js, src/engine.js, src/textures.js
```
