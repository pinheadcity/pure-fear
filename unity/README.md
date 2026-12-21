# PURE FEAR: native Quest build (Unity)

Hell as Scripture describes it, as a native Meta Quest app. The opening begins with a hospital death, a fall through the seven deadly sins, and a coffin escape before the 66-depth descent.
Adults only (18+). Extreme horror. Hold **both grips for 2 seconds** at any time to pause / exit.

## What you need (one time)
1. **Unity Hub** (https://unity.com/download), then install **Unity 6.0.32f1 (6000.0.32f1)** with the modules
   **Android Build Support** + **OpenJDK** + **Android SDK & NDK Tools**.
2. On the Quest 3: enable **Developer Mode** (Meta Horizon app on your phone → Devices → your headset →
   Headset settings → Developer mode). A free Meta developer account is required.
3. **Meta Quest Developer Hub** on your PC (to install the app onto the headset), and a USB-C cable.

## Build it
1. Unity Hub → **Add → Add project from disk** → choose the `unity/PureFear` folder of this repo. Open it
   (use the pinned 6000.0.32f1 editor version). First import takes a while.
2. If Unity asks to restart for the **new Input System**, say **Yes**.
3. Top menu **Pure Fear → 1. Set Up Everything**. (Re-run it after a restart.) It configures the Quest
   renderer, OpenXR with Meta Quest support, Android settings, the characters, materials and the scene. Setup reports failed steps instead of displaying a false success message.
4. Run **Pure Fear → 0. Verify Project** and resolve any reported missing package, asset, scene, or prefab.
5. Top menu **Pure Fear → 2. Build APK for Quest** → produces `Builds/PureFear.apk`.
6. Plug in the Quest, open Meta Quest Developer Hub, drag `PureFear.apk` onto the device. On the headset it
   appears under **Library → Unknown Sources**.

## Optional free GitHub APK build

The repository includes a manual GitHub Actions workflow that can build the Quest APK using Unity Personal and GameCI. It requires the Unity license and account secrets to be configured in GitHub; **never paste those credentials into chat or commit them**. See [the CI build instructions](../docs/UNITY-CI-BUILD.md).

To try it without building: connect the Quest with **Quest Link** and press **Play** in Unity.
On a PC with no headset, Play runs a desktop version (WASD, mouse, E use/drag, F cover the ember, C crouch, Esc pause).

## Controls (Quest)
| | |
|---|---|
| Move / turn | left stick / right stick (snap 45°, smooth in Options) |
| Grab, drag the dead, climb chains | grip (hold), move your hand, release |
| Cover the ember (hide your light) | half-squeeze the left grip around it |
| Relight the ember | hold it in a fire |
| Crouch / hide | physically crouch (hide in hollows when the locusts come) |
| Menus | point with the right hand, trigger |
| Pause | both grips, 2 seconds |

## Opening prologue

New Game starts in a hospital room. A creature approaches as the heartbeat slows; the player is consumed, falls through seven distinct sin emblems, then wakes inside a coffin and must break the lid open. The prologue transitions directly into Outer Darkness (depth I), where the existing ember-and-fire gameplay begins. The options menu includes **FALL MOTION: REDUCED** to slow and darken the falling sequence for VR comfort. During the coffin escape, repeatedly pull a controller trigger (or press E / click on desktop) to force the lid off.

## The Descent: 66 depths (about 666 minutes)
BEGIN THE DESCENT and keep going down. Each depth is built to take about ten minutes; a clock in the pause menu
shows your total time in hell, and how long each depth took is logged (Unity Console / adb logcat: "[Pure Fear] depth N took X min").

- **Four hand-built set pieces** (below) stand at depths **1, 22, 44 and 66** (the finale).
- **The other 62 depths are generated** from their number (the same depth is always the same place):
  one of eight places out of Scripture: **Sheol** (the dust, Daniel 12:2), **the Ash Plain**, **the Furnace**
  (Matthew 13:42), **Tophet** (the valley of slaughter, Jeremiah 7:32), **the Chains of Darkness** (2 Peter 2:4),
  **the Sea of the Dead** (Revelation 20:13), **the Sides of the Pit** (Isaiah 14:15) and **the Worm that Dieth Not**
  (Isaiah 66:24). Each has two or three trials on the way down: relight cairns in the dark, follow a voice crying out,
  drag the dead out of a choked pass, cross a channel of fire on crust, go down into a pit and climb out by chain,
  keep a vigil by a guttering fire while they circle. Then find the way down: a hole in the ground, glowing far below.
- **It gets worse as you go**: more and faster hunters, the stalker from depth 3, giants in the dark places,
  the burnt one that moves when unseen every fourth depth, Legion every eleventh.
- Progress saves at every trial; **DEPTHS REACHED** lets you return to any depth you have reached.

## The four hand-built places (depths 1, 22, 44, 66)
1. **Outer Darkness**: a black plain. An ember is your only light and it is dying. Find three cairns and give them fire.
   The blind ones hunt by light and sound; cover the ember, move slowly. Giants watch from the edge of sight.
   Something is always behind you.
2. **The Bottomless Pit**: get past Legion, then go down the ledge cut into the wall of the pit, climbing down chains
   hand over hand. The chained ones lunge at anything that hurries. When the buzzing rises, get into a hollow and stay low.
3. **Gehenna**: follow the voice crying out. The pass is choked with the dead: drag them aside while the burnt one
   comes closer every time you look away.
4. **The Lake of Fire**: cross the fire on floating crust to the black rock. Never stand still beside the ones in it.

Caught or fallen? You go back to the last cairn / ledge / checkpoint in that place.

## Sound ("6D" spatial audio): play it with headphones or the Quest's speakers turned up
- Every sound in the world runs through **Meta XR Audio** HRTF spatialization (package `com.meta.xr.sdk.audio`):
  it is placed above, below, behind or beside you and stays put as you move and turn (full 6-degrees-of-freedom tracking).
- **At your ear**: breathing and whispers inches from your head; voices of the lost that **circle behind you**.
- **Occlusion**: a sound behind rock or around a canyon wall comes through muffled.
- **Doppler**: every locust carries its own buzz and screams past you; things that rush you bend in pitch.
- **Footsteps** under everything that hunts you, so you hear where it is and that it is coming.
- **A 360-degree bed** of wind and fire standing around you, and the echo of each place (the shaft of the pit, the open plain).
- If Unity cannot find the Meta spatializer, the setup step says so in the Console and sound falls back to plain panning.

## Making it look even more real
Drop any **humanoid** character FBX (for example a realistic zombie / horror character pack from the Unity Asset
Store) into `Assets/PureFear/Resources/Cast/`, then run **Pure Fear → 1. Set Up Everything** again. They are
added to the cast automatically: they become souls in the crowds, the stalkers, the hunters and Legion.

## Credits
Characters: Renderpeople / 1-3D.com via Sketchfab (CC-BY). Rocks, cliffs, dead trees, textures: Poly Haven (CC0).
Sounds: OpenGameArt (CC0). Voices: ElevenLabs. Scripture: King James Version (public domain). See `../CREDITS.md`.
