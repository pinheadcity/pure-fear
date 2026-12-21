# PURE FEAR — Hospital-to-Coffin Vertical Slice

**Implementation branch:** `feature/unity-hospital-prologue`  
**Runtime:** Unity 6.0.32f1, Meta Quest 3 target  
**Entry:** New Game loads depth zero, then the existing Outer Darkness chapter (depth I).

## Player-facing sequence

1. **Hospital / final breath.** The player begins immobilized in a dim hospital room. The heart monitor, heartbeat, distant footsteps, and a creature waiting in the doorway establish the threat before it approaches. The creature closes the distance slowly, leans into the player's face, and the screen cuts to black.
2. **Seven deadly sins.** The player falls through seven labeled, color-coded vortex bands. Each band has orbiting debris moving around a descending spiral. The descent accelerates rather than presenting unrelated characters spinning in place.
3. **Coffin.** The player wakes in a confined coffin. Seven successful trigger/use presses force the lid open, with haptics and impact audio. The player can move out; a timeout prevents a hard progression lock if an input device fails.
4. **Existing game.** Completing the prologue hands off to depth I, Outer Darkness. The existing ember, cairns, scripture, and fire objective remain the next playable chapter; depth II remains the Bottomless Pit.

## Code changes

- `Scripts/HospitalPrologue.cs`: new depth-zero chapter; generated hospital set, creature silhouette, heartbeat/footstep/eating audio cues, Psalm 116:3 and Psalm 88:6 readings, seven-sin spiral descent, coffin interaction and transition.
- `Scripts/Descent.cs`: maps depth zero to `HospitalPrologue`; preserves the 66 existing depths and all their indices.
- `Scripts/PF.cs`: new-game menu starts at depth zero; title and pause UI handle the prologue; a persistent reduced-motion option is available.
- `Editor/PureFearSetup.cs`: setup failures are reported as failures rather than a false success dialog; adds a project preflight menu and checks before APK build.
- `tools/ai-team/unity_source_audit.py`: offline structural and resource audit.
- `.github/workflows/unity-source-audit.yml`: free GitHub Actions audit; no model API calls or paid services.

## Verification status

The GitHub Actions audit checks repository structure, the pinned Unity version, package declarations, required scripts, referenced audio assets, prologue routing, and basic C# delimiter balance.

**It is not a C# compiler.** This environment has not run the Unity Editor, generated the Unity scene/prefabs, built an APK, or tested the sequence on a Quest headset. The project must still be opened in Unity 6000.0.32f1, then run:

1. `Pure Fear > 1. Set Up Everything`
2. `Pure Fear > 0. Verify Project`
3. Press Play and test the complete prologue on desktop.
4. Test with Quest Link, then build and install the Android APK.
5. Validate physical coffin interaction, frame pacing, audio spatialization, and comfort on Quest 3.

## Known production risks to review

- The current creature and hospital set are procedural greybox art made from Unity primitives. They establish blocking and timing, not final character/asset quality.
- The falling camera motion may cause VR discomfort. A reduced-motion option now slows the descent and darkens the view; it still requires Quest comfort testing.
- The coffin interaction uses controller trigger/use input rather than true hand-tracked physics. A later pass should add hand contact and push feedback if the Meta XR interaction stack is available.
- Existing runtime content is generated in code and depends on the Editor setup step producing materials, cast prefabs, and the main scene.
- Audio is loaded from the repository's existing `Resources/Audio` assets; no new third-party audio was introduced.

## Acceptance gates

- The hospital sequence begins on New Game and cannot be walked through before the opening animation starts.
- The player can look around but cannot locomote during the hospital, fall, or closed-coffin phases. Hospital lighting uses slow power fluctuations, not rapid strobing.
- The creature remains attached to its own rig while approaching and leaning toward the player.
- Each of the seven sins is visible in order during the downward movement.
- The coffin requires deliberate input to open, provides clear feedback, and cannot soft-lock.
- The transition enters Outer Darkness without returning to the main menu.
- Scripture text is shown accurately as KJV Psalm 116:3 and Psalm 88:6.
- No Unity build or Quest compatibility claim is made until tested in the actual editor/device environment.
