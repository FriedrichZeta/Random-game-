# RPG: weapons in hand, people, a bigger world and more to do

Status: in progress. Asked after the first play test: too little content, the map looks bad and is small, the
NPCs look bad, and weapons don't show in the hand.

## Weapons in hand

- The place asks for R15 avatars (`StarterPlayer.GameSettingsAvatar = R15` in the project file).
- The kit is held with `Weld`s that carry their offset in C0, instead of WeldConstraints made before the parts
  reach the workspace.
- The server rebuilds the kit when the avatar's body parts arrive or are swapped after spawn (appearance
  loading, bundles) and once the appearance has loaded, so the weapon can't be left behind on a replaced hand.
- An R6 avatar (if the game setting is ever R6 or player's choice) gets its weapon at the bottom of the right arm.

## People

Townsfolk are real R15 rigs (`Logic/NpcRig.luau`, built by `RigBuilder.npc`): HumanoidRootPart (anchored, it
blocks players), the 15 R15 body parts on the R15 Motor6Ds, a Humanoid with RigType R15, and a name tag with
their name and title. Clothing is colour on the body parts (shirt on the torso and arms, trousers on the legs,
shoes, skin on head and hands) plus parts welded on: a face (eyes, brows, mouth), one of five hair styles, and
extras such as aprons, beards, hats, helmets, hoods, capes, tabards, robes and held props (staff, hammer, mug,
spear, bow, scroll, basket). Each has an idle (`NpcRig.idlePose`): wiping the counter, hammering, polishing a
mug, leaning on a staff, standing guard, reading, fidgeting, all with breathing; the head and a little of the
waist still turn to look at you. Every character stays under 40 parts. Idles stop past 140 studs.
