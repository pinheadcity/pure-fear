# PURE FEAR — Unified Project Architecture Decision

**Status:** Proposed implementation direction  
**Decision:** Unity is the canonical game project. The Three.js/WebXR build remains a preserved reference prototype and optional temporary browser demo; its runtime is not merged into Unity.

## Why this is the right split

The repository currently contains two independent implementations:

- The browser game is a Three.js 0.170 ES-module application under the repository root (`src/`, `assets/`, `index.html`).
- The native Quest game is a Unity project under `unity/PureFear/`, with its own C# gameplay systems and Unity-imported resources.

They target different runtimes, input systems, rendering pipelines, and packaging models. Combining their source files into one executable would not create a unified game; it would create two engines that must be maintained together.

The native Quest experience is the primary target, so Unity owns gameplay and runtime behavior. The browser implementation remains available as a design reference and source of potentially reusable ideas, audio, models, textures, dialogue, and level logic. Nothing is deleted merely because it is not the canonical runtime.

## Initial repository audit

The current Unity project is intentionally generated at editor setup time:

- `PureFearSetup.cs` creates the URP configuration, materials, cast prefabs, XR settings, and a minimal `Main.unity` scene.
- `PF.cs` creates the player rig and constructs the world at runtime.
- The Unity project contains 15 C# scripts and imported resource files, but the repository currently contains no committed Unity `.meta` files, scenes, prefabs, or ScriptableObject assets.
- Unity is pinned to Editor `6000.0.32f1`; the package manifest currently specifies URP `17.0.3`, Input System `1.11.2`, XR Management `4.5.0`, OpenXR `1.13.0`, and Meta XR Audio `85.0.0`.
- The setup routine catches and logs individual setup-step exceptions, then continues to its completion dialog. A visible “setup complete” message therefore does not by itself prove every setup stage succeeded.
- The browser project has a separate, much larger Three.js codebase and asset library. It includes useful authored fear-design documentation and level/creature concepts.

This is a source-level audit only. The Unity project has not yet been opened, imported, built, or profiled in the Unity Editor or on a Quest headset during this audit.

## Canonical structure going forward

- `unity/PureFear/` — sole authoritative game runtime and build target.
- `docs/` — shared creative bible, level specifications, creature briefs, scripture references, audio direction, accessibility requirements, and technical decisions.
- Root `src/`, `index.html`, and browser-specific files — preserved legacy WebXR prototype until a deliberate decision is made to retire or repurpose it.
- Root `assets/` and Unity `Resources/` — source and imported copies are inventoried before migration. Assets are migrated selectively, with provenance and license information retained.

Do not duplicate gameplay logic between JavaScript and C#. Do not make Unity depend on the browser build at runtime.

## Implementation sequence

1. **Freeze and inventory.** Keep the current main branch intact. Record source files, imported resources, licenses, and which existing concepts are worth retaining.
2. **Make Unity reproducible.** Open the project in a compatible Unity 6 editor, run setup, capture all console errors, verify generated assets and scene, and produce a baseline Quest build before changing gameplay.
3. **Repair the foundation.** Fix setup failures and project configuration first. Review XR/OpenXR and Meta audio package compatibility before changing versions. Add and commit stable Unity metadata and generated project assets where appropriate.
4. **Establish the visual benchmark.** Rebuild one short vertical slice—the hospital opening through the death transition/coffin reveal—with final-quality lighting, materials, scale, sound, animation, and interaction. Do not expand all 66 depths before this slice meets the benchmark.
5. **Migrate selectively.** Port only proven assets, audio, text, and gameplay ideas from the browser prototype. Rebuild scenes and interactions natively in Unity rather than mechanically translating JavaScript.
6. **Expand the experience.** Develop the seven-sin descent, coffin escape, biblical environments, locust sequence, pit, and pursuit maze as a coherent progression with distinct fear mechanics.
7. **Validate on hardware.** Profile Quest performance, comfort, interaction reliability, spatial audio, save/checkpoint behavior, and build reproducibility on the actual target headset.

## Non-negotiable safeguards

- No destructive cleanup of the browser prototype during the migration.
- Work on feature branches and review changes before merging into `main`.
- Preserve asset credits and license obligations when copying or converting assets.
- Do not treat procedural geometry or placeholder characters as final art.
- Do not claim a feature works until it has been tested in the Unity Editor and, where relevant, on Quest hardware.
- Maintain pause/exit access and comfort settings; horror intensity must not depend on unsafe forced camera motion.

## Immediate next deliverable

A reproducible Unity baseline audit: exact editor/import status, setup console output, generated scene/assets, Android/Quest build result, and a prioritized list of blockers. No gameplay rewrite should begin until that baseline is known.
