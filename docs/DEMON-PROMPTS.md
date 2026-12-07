# The demons: Hunyuan3D (free)

Five base models, made on hy3d.tencent.ai (Text-to-3D, model 3DGeneration-V3.1, 50k faces; 4 free generations a day).
Every figure in the game is reshaped in code from these (src/demons.js: limb, neck and torso lengths, hunch, arm and head
pose, wasting, skin tint and wetness, stuttering head and arm motion), so no two figures look alike.

The site rejects gore words (corpse, raw flesh, blood, self-inflicted). Framing each prompt as a "dark fantasy horror
game character" with plain descriptions passes. Prompts must stay under 500 characters.

After download, shrink for the web (PNG textures to 2048 px JPEG, about 26 MB to about 2 MB):
`C:\Python312\python.exe -I tools\shrink_glb.py raw.glb assets\chars\<name>.glb`

## damned.glb (the lost souls)
> Dark fantasy horror game character, realistic style: a gaunt, very thin undead man standing in A-pose, arms out at 45 degrees, feet apart, facing forward. Scorched black cracked skin like burnt charcoal with glowing deep red cracks, visible ribs, hollow dark eye sockets, long thin face with open mouth, torn ash-grey cloth wrapped around the waist. Full body, single figure, neutral lighting, no base.

## gadarene.glb (the man among the tombs, Mark 5:3-5)
> Dark fantasy horror game character, realistic style: a gaunt wild man standing in A-pose, arms out at 45 degrees, feet apart, facing forward. Long matted filthy black hair and beard, wide staring eyes, broken iron shackles locked on both wrists and ankles with snapped chain links hanging from them, dirty scratched skin covered in grave dust, ragged torn loincloth. Full body, single figure, neutral lighting, no base.

## watcher.glb (the chained giants, Jude 6)
> Dark fantasy horror game character, realistic style: an unnaturally tall and very thin pale humanoid standing in A-pose, arms out at 45 degrees, feet apart, facing forward. Limbs much too long, fingers much too long, grey waxy skin with deep cracks, a completely smooth face with no eyes and no nose, only a wide lipless mouth full of many small human teeth, a heavy rusted iron collar around the neck with a broken chain hanging down. Full body, single figure, neutral lighting, no base.

## locust.glb (the locusts of the abyss, Revelation 9:7-10)
Generated facing +x; src/demons.js turns it.
> Dark fantasy horror game creature, realistic style: a giant locust the size of a horse on six long jointed insect legs, front view. Its head has a pale human man's face, long tangled dark hair, open mouth full of lion's teeth, a thin gold crown. Body covered in overlapping plates of rusted iron armour, folded veined insect wings, a long segmented scorpion tail curled up over the back with a stinger. Single creature, neutral lighting, no base.

## legion.glb (Legion, Mark 5:9, "for we are many")
> Dark fantasy horror game creature, realistic style: a hulking monster three metres tall made of many grey human figures fused together into one body, standing upright on several human legs, many thin arms reaching out in all directions, many human faces pressed out of its wrinkled grey skin with wide open mouths, torsos and limbs merged together. Full body, front view, single creature, neutral lighting, no base.

Preview them all: serve the repo folder and open `demons-test.html`.
