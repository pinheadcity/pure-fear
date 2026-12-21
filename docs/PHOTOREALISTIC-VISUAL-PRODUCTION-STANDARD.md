# PURE FEAR — Photorealistic Visual Production Standard

## Direction

The target is grounded, photorealistic psychological horror. The player should believe the hospital, materials, spaces, and creatures could exist in the physical world. Avoid stylized silhouettes, toy-like proportions, glossy plastic surfaces, flat untextured walls, and recognizable primitive-built characters in final art.

The current Unity prologue is a gameplay blockout, not final art. The procedural creature and primitive room geometry are temporary placeholders. Do not describe them as photorealistic or production-ready.

## Rendering target

- Primary device: Meta Quest 3 standalone, Unity 6 / URP / Vulkan / OpenXR.
- Prioritize stable frame pacing and comfort over expensive effects.
- Use baked or mixed lighting for static environments; reserve realtime lights for essential moving effects.
- Use reflection probes selectively, light probes for moving characters, occlusion culling, GPU instancing, LOD groups, and texture atlases where appropriate.
- Use ASTC texture compression and platform-specific texture limits.
- Avoid relying on desktop-only features such as hardware ray tracing, heavy screen-space effects, or volumetric fog that cannot be sustained on standalone Quest.
- Keep a separate PC-VR quality tier possible without making it a dependency for the Quest build.

## Asset requirements by scene

### Hospital and corridor

Replace the greybox with a modular, physically scaled hospital room and corridor. Required visual language: worn painted plaster, stained acoustic ceiling tiles, scuffed vinyl flooring, brushed stainless steel, realistic bed linens, medical equipment, cables, wall protection rails, aged signage, and practical fluorescent fixtures. The creature must be a rigged, skinned, textured character with authored animation and believable contact shadows.

### Coffin

Use a constrained, physically plausible interior: aged timber or rough coffin lining, seams, nails, dust, scratches, fabric fibers, and realistic close-range surface detail. The lid interaction must be collision-backed and visibly respond to impacts.

### Abyss, pit, and infernal spaces

Use scanned or authored rock formations, layered terrain, physically based rock/ash/soil materials, volumetric-looking depth built from layered geometry and fog, and fire effects that remain legible at headset resolution. Large-scale silhouettes should establish scale before the player reaches them.

### Creatures

Use properly rigged humanoid or creature meshes with authored skin/material response, facial detail, deformation, and animation. A black capsule/sphere figure is acceptable only as a temporary gameplay placeholder. No final creature should depend on glowing eyes alone to read as frightening.

## Material authoring

- Use PBR albedo, normal, and (where useful) metallic/roughness maps.
- Break repetition with decals, vertex color, layered materials, and varied asset placement.
- Keep texel density consistent within a scene and avoid obvious tiling at normal viewing distance.
- Author roughness carefully: hospital paint, vinyl, linen, skin, wet surfaces, and steel must not share the same response.
- Use real-world scale and physically plausible texture frequency.

The setup now generates tileable, low-cost hospital surface albedo maps for the prologue blockout. These improve surface variation but are not a substitute for scanned production textures, detailed meshes, decals, or final character assets.

## Free asset sourcing and licensing

Prefer CC0 assets from Poly Haven and clearly licensed assets from Sketchfab or other repositories. Record the source URL, creator, license, and any attribution requirement in `CREDITS.md` before importing an asset. Do not assume an asset is free for commercial use because it is downloadable. Avoid assets with unclear redistribution or modification rights.

## Definition of done for a scene

A scene is not visually complete until:
1. No major visible surface is an untextured primitive.
2. Hero props have appropriate silhouette, material response, and believable scale.
3. The key creature is a proper rigged asset with animation, not assembled primitives.
4. Lighting, exposure, fog, and contrast remain readable and comfortable in the headset.
5. Performance is profiled on Quest 3 hardware at the target refresh rate.
6. The scene has been reviewed in-headset, not approved from a desktop screenshot alone.

## Immediate implementation status

- The hospital blockout now uses generated tileable surface materials for walls, floor, fabric, and steel when the Unity setup menu is run.
- The existing abyss environment already has imported rock/cliff meshes and PBR rock/ground texture sets.
- The opening creature and hospital geometry remain placeholders.
- No Unity Editor import/compile, APK build, or Quest 3 visual/performance test has been completed for this update.
