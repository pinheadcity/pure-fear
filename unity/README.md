# PURE FEAR: native Quest build (Unity)

Hell as Scripture describes it, as a native Meta Quest app: four places you have to survive, not ride through.
Adults only (18+). Extreme horror. Hold **both grips for 2 seconds** at any time to pause / exit.

## What you need (one time)
1. **Unity Hub** (https://unity.com/download), then install **Unity 6 LTS (6000.0.x)** with the modules
   **Android Build Support** + **OpenJDK** + **Android SDK & NDK Tools**.
2. On the Quest 3: enable **Developer Mode** (Meta Horizon app on your phone → Devices → your headset →
   Headset settings → Developer mode). A free Meta developer account is required.
3. **Meta Quest Developer Hub** on your PC (to install the app onto the headset), and a USB-C cable.

## Build it
1. Unity Hub → **Add → Add project from disk** → choose the `unity/PureFear` folder of this repo. Open it
   (if Hub offers a newer 6000.0 version, accept). First import takes a while.
2. If Unity asks to restart for the **new Input System**, say **Yes**.
3. Top menu **Pure Fear → 1. Set Up Everything**. (Re-run it after a restart.) It configures the Quest
   renderer, OpenXR with Meta Quest support, Android settings, the characters, materials and the scene.
4. Top menu **Pure Fear → 2. Build APK for Quest** → produces `Builds/PureFear.apk`.
5. Plug in the Quest, open Meta Quest Developer Hub, drag `PureFear.apk` onto the device. On the headset it
   appears under **Library → Unknown Sources**.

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

## The four places
1. **Outer Darkness**: a black plain. An ember is your only light and it is dying. Find three cairns and give them fire.
   The blind ones hunt by light and sound; cover the ember, move slowly. Giants watch from the edge of sight.
   Something is always behind you.
2. **The Bottomless Pit**: get past Legion, then go down the ledge cut into the wall of the pit, climbing down chains
   hand over hand. The chained ones lunge at anything that hurries. When the buzzing rises, get into a hollow and stay low.
3. **Gehenna**: follow the voice crying out. The pass is choked with the dead: drag them aside while the burnt one
   comes closer every time you look away.
4. **The Lake of Fire**: cross the fire on floating crust to the black rock. Never stand still beside the ones in it.

Caught or fallen? You go back to the last cairn / ledge / checkpoint in that place.

## Making it look even more real
Drop any **humanoid** character FBX (for example a realistic zombie / horror character pack from the Unity Asset
Store) into `Assets/PureFear/Resources/Cast/`, then run **Pure Fear → 1. Set Up Everything** again. They are
added to the cast automatically: they become souls in the crowds, the stalkers, the hunters and Legion.

## Credits
Characters: Renderpeople / 1-3D.com via Sketchfab (CC-BY). Rocks, cliffs, dead trees, textures: Poly Haven (CC0).
Sounds: OpenGameArt (CC0). Voices: ElevenLabs. Scripture: King James Version (public domain). See `../CREDITS.md`.
