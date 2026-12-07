# PURE FEAR: fear design for the hell simulator

The goal: the most frightening game a person has played. A hell simulator: the one place people fear most, because it never ends.
Every design choice below comes from what research says frightens people, and every place and creature comes from Scripture (KJV).

## 1. What the research says frightens people most

| Finding | Source | What it means for the game |
|---|---|---|
| **Fear of the unknown** is likely *the* fundamental fear, underneath fear of death and of pain. | Carleton 2016, *J. Anxiety Disorders* 41:5-21 | Withhold. Darkness, partial glimpses, things heard and not seen. Never show a demon fully in good light until late. Never explain the rules. |
| **Anticipation beats the jump scare.** Fear peaks when you know something is coming but not *when*. Spatial sound and agency matter more than jolts. | VR horror studies (arXiv 2312.15582; Vive dev blog) | A "dread director": tension builds on an unpredictable schedule; most threats never arrive; the ones that do, arrive when you've relaxed. |
| **Uncanny valley:** almost-human things (corpses, mannequins come to life, prosthetics) repel us, *more so when moving*. Photoreal faces with small proportion errors and mismatched eyes are the most disturbing. | Mori 1970; PMC4264966 and follow-ups | Demons are *corrupted people*, not monsters: limbs 10-20% too long, joints bending the wrong way, eyes the wrong size or missing, too many teeth, motion that is wrong (frozen, then too fast). |
| **Screams are "rough"** (loudness wobbling 30-150 times a second). Roughness goes straight to the amygdala's danger system; the rougher, the more disturbing. | Arnal et al. 2015, *Current Biology* | Every demon voice and alarm is built rough. Ordinary speech is not, so a voice that turns rough mid-sentence is instantly wrong. |
| **Low sound below hearing** raises cortisol and irritability without people noticing. | *Frontiers in Behavioral Neuroscience* study (2025 coverage); Tandy's 19 Hz | Near-infrasonic rumble (as low as headphones/speakers can go) under the frightening places; silence it in "safe" places so the body learns the difference. |
| **Disgust** (rot, worms, wounds, contamination) is its own route to fear. | Psychology Today summary; uncanny-valley pathogen theory | "The worm that dieth not": things crawling, wet sounds close to the ear, skin that is wrong. |
| **Evolved fears** (heights, being hunted, the dark, snakes and insects, crowds) are easiest to trigger. | Preparedness research; YouGov phobia survey | Falling into the pit, swarms, being hunted by sound, enclosed spaces, crowds of the damned that turn to look at you. |
| **Loss of someone you love** ranks near the top of what people fear. | Chapman Survey of American Fears 2025 | The great gulf (Luke 16): a voice you trust calling from where you can never reach. |

Not supported well enough to lean on: trypophobia as a universal trigger (use sparingly, as texture only).

## 2. Design pillars

1. **You are not safe anywhere, and you never know when.** Variable timing, false calm, threats that only move when unseen.
2. **Show less.** The scariest demon is the one at the edge of the light. Full reveals are rare and earned.
3. **Wrong people, not monsters.** Every demon was human-shaped once. The wrongness is in proportion, motion and faces.
4. **It is about you.** Your name whispered (asked at the start), your breath heard through the microphone, your own hands burning, your own voice spoken back by something else.
5. **It never ends.** "And in those days shall men seek death, and shall not find it" (Revelation 9:6). Death returns you. The ending is a beginning, worse.
6. **Sound first.** Headphones mandatory. Rough voices, sounds at the ear, below-hearing rumble, true silence used as a weapon.

## 3. The storyline: one night that lasts forever

**Prologue: The Last Breath.** A hospital bed. A flatline. The lights go. You hear them close the lid: you are in a coffin (VR: walls inches from your face), earth falling on it. *"Thou hast laid me in the lowest pit, in darkness, in the deeps"* (Psalm 88:6).

**The Judgment.** Books opened (Revelation 20:12). Your name read. A voice you trust says *"I never knew you: depart from me"* (Matthew 7:23). The floor is gone.

Then down, each depth built on one fear:

| Depth | Scripture | The fear |
|---|---|---|
| **Outer Darkness** | Matthew 8:12; Job 10:22 | The unknown. One dying light. Weeping and teeth grinding all around in the dark. Things that only move when you don't look. |
| **Sheol: the grave** | Isaiah 14:11 ("the worm is spread under thee, and the worms cover thee") | Being buried. Crawling through earth and bone in spaces too tight to stand. Disgust. |
| **The Bottomless Pit** | Revelation 9:1-11 | Falling, heights, the swarm. The locusts as Scripture describes them: faces of men, hair of women, teeth of lions, iron breastplates, scorpion tails. Their king, Abaddon. |
| **The Tombs: Legion** | Mark 5:2-9 | The man among the tombs who breaks every chain, and what is in him: *"My name is Legion: for we are many."* Dozens of bodies fused into one thing, many voices in unison. |
| **Gehenna** | Mark 9:44 | The worm and the fire that never stop. Being hunted through the burning valley. |
| **The Great Gulf** | Luke 16:23-26 | Loss. Across the gulf, the place you can't go and the people you'll never reach. They can see you. |
| **The Lake of Fire** | Revelation 20:14-15; 21:8 | The second death. Then *"the smoke of their torment ascendeth up for ever and ever: and they have no rest day nor night"* (Revelation 14:11). |

**There is no ending.** After the lake you wake on the hospital bed again. The flatline. The lid. This time something is already in the coffin with you. Each cycle is worse: harder, darker, more of them.

## 4. The demons (all from Scripture, all human-shaped and wrong)

- **The Locusts of the Abyss** (Revelation 9:7-10): human faces on armoured, too-many-jointed bodies; the sound of their wings is *"as the sound of chariots of many horses running to battle"*.
- **Legion** (Mark 5): a mass of bodies moving as one; when it speaks, every mouth speaks.
- **The Gadarene** (Mark 5:3-5): naked, chains broken off his wrists, cutting himself with stones, *"crying"* among the tombs. Hunts by sound.
- **The Watchers** (Jude 6, "in everlasting chains under darkness"): giants chained to the pit walls. Too tall, faces too smooth. They only turn when your back is turned.
- **The Accuser** (Revelation 12:10): never seen clearly. Speaks your name, and later speaks in your own recorded voice.
- **The damned:** crowds who stop weeping and turn to look at you at the same moment.

How they move: freeze, then snap; frame-skipping (they animate at a lower rate than the world, which reads as wrong); crawling backwards; heads that keep turning.

## 5. Systems to build

1. **Dread director:** a tension level that rises and falls on an irregular schedule and chooses what happens (a sound behind you, a figure at the light's edge, silence, a chase). Most build-ups resolve into nothing.
2. **Fear audio:** rough-voice synthesis on every demon, near-infrasonic beds, sounds at the ear, the player's name, microphone breath detection (already partly in the game).
3. **Demon builder:** realistic human bodies deformed per demon (bone lengths, joint limits broken, faces altered), skin shaders (charred, flayed, wet), wrong motion.
4. **The loop:** each cycle raises difficulty, darkness and density, and remembers what scared you.
5. **Comfort and safety stay:** the content warning, hold both grips 2 s to pause/exit, seated mode, snap turn.

## 6. What it needs that code alone can't give

Realistic demons need realistic human base bodies. The game's current figures are leftovers from an earlier game (a woman in a suit, a doll, a man in work clothes), which is why they look like copy-paste mannequins. Options:
- **A. Free scanned bodies (CC0/CC-BY), deformed in code.** No cost. Good, not great.
- **B. Buy a professional horror creature/character pack** (typically tens of dollars). Best realism for the money; must allow web use.
- **C. AI-generated 3D models.** Costs credits per model; quality varies.

## 7. Order of work (each step playable on PC before the next)

1. Remove the leftover cast from hell; dread director; fear audio.
2. Prologue and Judgment.
3. Demon builder and the first two demons (the Gadarene, the Watchers).
4. Rework the depths one at a time, in story order.
5. The loop.
