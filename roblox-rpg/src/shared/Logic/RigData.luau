--!strict
-- Primitive-part tables for the enemy rigs, the arrow and the player kit (look notes
-- section 3). Plain data: positions are studs, rotations are degrees for
-- CFrame.Angles(rx, ry, rz). Read by the server (building), the client (posing) and the
-- Lune specs (RigMath.spec checks the axis signs, the club floor clearance and the
-- Archer's IK against these numbers).

-- Every colour is a palette colour and every part SmoothPlastic, Neon for the eyes and the Warden's visor
-- (docs/superpowers/specs/2026-12-15-rpg-lowpoly-style.md, 2.12 and 2.13).
local Palette = if script then require(script.Parent.Palette) else (require :: any)("./Palette")
local C = Palette.C
local SP = "SmoothPlastic"

local Y90 = { 0, 90, 0 } -- a Cylinder's length along Z
local NONE = { 0, 0, 0 }

local function P(name, shape, size, offset, rot, color, material, extra)
	local p = {
		name = name,
		shape = shape,
		size = size,
		offset = offset,
		rot = rot or NONE,
		color = color,
		material = material,
	}
	if extra then
		for k, v in extra do
			p[k] = v
		end
	end
	return p
end

local RigData = {}

---------------------------------------------------------------------------- Bandit Grunt (3.5)

RigData.Grunt = {
	kind = "Grunt",
	feet = -3.35,
	hipHeight = 2.35, -- feet 3.35 below the HRP centre, HRP half height 1.0
	joints = {
		{ name = "RootJoint", part0 = "HumanoidRootPart", part1 = "Torso", c0 = { 0, 0, 0 }, c1 = { 0, 0, 0 } },
		{ name = "Neck", part0 = "Torso", part1 = "Head", c0 = { 0, 1.10, 0 }, c1 = { 0, -0.75, 0 } },
		{ name = "RightShoulder", part0 = "Torso", part1 = "RightArm", c0 = { 1.65, 0.75, 0 }, c1 = { 0, 0.80, 0 } },
		{ name = "LeftShoulder", part0 = "Torso", part1 = "LeftArm", c0 = { -1.65, 0.75, 0 }, c1 = { 0, 0.80, 0 } },
		{ name = "RightHip", part0 = "Torso", part1 = "RightLeg", c0 = { 0.55, -1.10, 0 }, c1 = { 0, 1.10, 0 } },
		{ name = "LeftHip", part0 = "Torso", part1 = "LeftLeg", c0 = { -0.55, -1.10, 0 }, c1 = { 0, 1.10, 0 } },
	},
	-- frame "HRP": offset from the HRP; frame "Club": RightHand.CFrame * Angles(clubAngles)
	clubAngles = { 60, 0, 0 },
	parts = {
		P("HumanoidRootPart", "Box", { 2, 2, 1 }, { 0, 0, 0 }, nil, C.INK, SP, { transparency = 1 }),
		P("Torso", "Box", { 2.3, 2.2, 1.3 }, { 0, 0, 0 }, nil, C.CLOTH_RED, SP),
		P("Belt", "Box", { 2.42, 0.32, 1.42 }, { 0, -0.95, 0 }, nil, C.WOOD_DARK, SP, { weld = "Torso" }),
		P("FurCollar", "Box", { 2.7, 0.4, 1.6 }, { 0, 1.2, 0 }, nil, C.STONE, SP, { weld = "Torso" }),
		P("Tabard", "Box", { 1.3, 1.2, 0.12 }, { 0, -1.7, -0.62 }, nil, C.WOOD, SP, { weld = "Torso" }),
		P("Head", "Box", { 1.1, 1.1, 1.1 }, { 0, 1.85, 0 }, nil, C.SKIN_MID, SP),
		P("Hood", "Box", { 1.66, 1.5, 1.2 }, { 0, 2.05, 0.2 }, nil, C.WOOD_DARK, SP, { weld = "Head" }),
		P("HoodPeak", "Wedge", { 1.4, 0.8, 1.0 }, { 0, 3.2, 0.45 }, nil, C.WOOD_DARK, SP, { weld = "Head" }),
		P("Mask", "Box", { 1.14, 0.56, 0.12 }, { 0, 1.6, -0.60 }, nil, C.INK, SP, { weld = "Head" }),
		P("Eyes", "Box", { 0.80, 0.12, 0.10 }, { 0, 1.98, -0.58 }, nil, C.FIRE, "Neon", { weld = "Head" }),
		P("RightArm", "Box", { 0.95, 2.0, 0.95 }, { 1.65, -0.05, 0 }, nil, C.CLOTH_RED, SP),
		P("RightHand", "Box", { 0.70, 0.70, 0.70 }, { 1.65, -1.40, 0 }, nil, C.SKIN_MID, SP, { weld = "RightArm" }),
		P("LeftArm", "Box", { 0.95, 2.0, 0.95 }, { -1.65, -0.05, 0 }, nil, C.CLOTH_RED, SP),
		P("LeftHand", "Box", { 0.70, 0.70, 0.70 }, { -1.65, -1.40, 0 }, nil, C.SKIN_MID, SP, { weld = "LeftArm" }),
		P("RightLeg", "Box", { 1.05, 2.2, 1.05 }, { 0.55, -2.2, 0 }, nil, C.WOOD_DARK, SP),
		P("LeftLeg", "Box", { 1.05, 2.2, 1.05 }, { -0.55, -2.2, 0 }, nil, C.WOOD_DARK, SP),
		P("RightBoot", "Box", { 1.15, 0.8, 1.35 }, { 0.55, -2.95, -0.1 }, nil, C.INK, SP, { weld = "RightLeg" }),
		P("LeftBoot", "Box", { 1.15, 0.8, 1.35 }, { -0.55, -2.95, -0.1 }, nil, C.INK, SP, { weld = "LeftLeg" }),
		P("ClubShaft", "Box", { 0.34, 2.0, 0.34 }, { 0, -0.70, 0 }, nil, C.WOOD, SP, { frame = "Club", weld = "RightArm" }),
		P("ClubHead", "Box", { 0.9, 1.2, 0.9 }, { 0, -1.88, 0 }, { 0, 45, 0 }, C.WOOD_DARK, SP, { frame = "Club", weld = "RightArm" }),
		P("ClubBand", "Box", { 0.98, 0.18, 0.98 }, { 0, -1.35, 0 }, { 0, 45, 0 }, C.IRON, SP, { frame = "Club", weld = "RightArm" }),
	},
	-- club test points in the club frame: shaft ends, head rim and spike tips (3.5 floor check)
	clubPoints = {
		{ 0, 0.30, 0 }, { 0, -1.70, 0 },
		{ 0.45, -1.28, 0 }, { -0.45, -1.28, 0 }, { 0, -1.28, 0.45 }, { 0, -1.28, -0.45 },
		{ 0.45, -2.48, 0 }, { -0.45, -2.48, 0 }, { 0, -2.48, 0.45 }, { 0, -2.48, -0.45 },
		{ 0.70, -1.88, 0 }, { -0.70, -1.88, 0 }, { 0, -1.88, 0.70 },
	},
}

---------------------------------------------------------------------------- Bandit Archer (3.6)

RigData.Archer = {
	kind = "Archer",
	feet = -3.3,
	hipHeight = 2.3,
	joints = {
		{ name = "RootJoint", part0 = "HumanoidRootPart", part1 = "Torso", c0 = { 0, 0, 0 }, c1 = { 0, 0, 0 } },
		{ name = "Neck", part0 = "Torso", part1 = "Head", c0 = { 0, 1.05, 0 }, c1 = { 0, -0.65, 0 } },
		{ name = "RightShoulder", part0 = "Torso", part1 = "RightUpperArm", c0 = { 1.12, 0.75, 0 }, c1 = { 0, 0.45, 0 } },
		{ name = "RightElbow", part0 = "RightUpperArm", part1 = "RightLowerArm", c0 = { 0, -0.60, 0 }, c1 = { 0, 0.375, 0 } },
		{ name = "LeftShoulder", part0 = "Torso", part1 = "LeftArm", c0 = { -1.12, 0.75, 0 }, c1 = { 0, 0.80, 0 } },
		{ name = "RightHip", part0 = "Torso", part1 = "RightLeg", c0 = { 0.40, -1.05, 0 }, c1 = { 0, 1.10, 0 } },
		{ name = "LeftHip", part0 = "Torso", part1 = "LeftLeg", c0 = { -0.40, -1.05, 0 }, c1 = { 0, 1.10, 0 } },
	},
	bowAngles = { -106.8, 22.7, 6.6 },
	upperBone = 1.05,
	lowerBone = 1.00,
	bowArm = 2.05, -- LeftShoulder pivot to the LeftHand centre
	restNock = 0.457,
	fullNock = 0.95,
	bowTip = { 2.228, 0.457 }, -- tips at bow frame (0, +/-2.228, 0.457)
	ikPole = { 3.0, 0.75, -1.0 }, -- HRP frame
	parts = {
		P("HumanoidRootPart", "Box", { 2, 2, 1 }, { 0, 0, 0 }, nil, C.INK, SP, { transparency = 1 }),
		P("Torso", "Box", { 1.5, 2.1, 1.0 }, { 0, 0, 0 }, nil, C.WOOD, SP),
		P("Cloak", "Box", { 1.9, 2.7, 0.14 }, { 0, -0.3, 0.58 }, nil, C.LEAF_DARK, SP, { weld = "Torso" }),
		P("Mantle", "Box", { 2.1, 0.55, 1.3 }, { 0, 1.0, 0 }, nil, C.LEAF_DARK, SP, { weld = "Torso" }),
		P("Belt", "Box", { 1.58, 0.26, 1.08 }, { 0, -0.85, 0 }, nil, C.WOOD_DARK, SP, { weld = "Torso" }),
		P("Quiver", "Box", { 0.55, 1.7, 0.55 }, { 0.45, 0.55, 0.65 }, { 0, 0, 15 }, C.WOOD_DARK, SP, { weld = "Torso" }),
		P("Head", "Box", { 1.05, 1.1, 1.05 }, { 0, 1.7, 0 }, nil, C.SKIN_LIGHT, SP),
		P("Hood", "Box", { 1.5, 1.45, 1.1 }, { 0, 1.85, 0.2 }, nil, C.LEAF_DARK, SP, { weld = "Head" }),
		P("HoodPeak", "Wedge", { 1.3, 1.1, 1.0 }, { 0, 3.15, 0.45 }, nil, C.LEAF_DARK, SP, { weld = "Head" }),
		P("Scarf", "Box", { 1.12, 0.45, 1.12 }, { 0, 1.4, 0 }, nil, C.LEAF_DARK, SP, { weld = "Head" }),
		P("Eyes", "Box", { 0.70, 0.10, 0.10 }, { 0, 1.8, -0.54 }, nil, C.FIRE, "Neon", { weld = "Head" }),
		P("RightUpperArm", "Box", { 0.72, 1.30, 0.72 }, { 1.12, 0.30, 0 }, nil, C.WOOD, SP),
		P("RightLowerArm", "Box", { 0.68, 0.85, 0.68 }, { 1.12, -0.675, 0 }, nil, C.WOOD, SP),
		P("RightHand", "Box", { 0.55, 0.55, 0.55 }, { 1.12, -1.30, 0 }, nil, C.SKIN_LIGHT, SP, { weld = "RightLowerArm" }),
		P("LeftArm", "Box", { 0.72, 2.0, 0.72 }, { -1.12, -0.05, 0 }, nil, C.WOOD, SP),
		P("LeftHand", "Box", { 0.55, 0.55, 0.55 }, { -1.12, -1.30, 0 }, nil, C.SKIN_LIGHT, SP, { weld = "LeftArm" }),
		P("RightLeg", "Box", { 0.78, 2.15, 0.78 }, { 0.4, -2.15, 0 }, nil, C.INK, SP),
		P("LeftLeg", "Box", { 0.78, 2.15, 0.78 }, { -0.4, -2.15, 0 }, nil, C.INK, SP),
		P("RightBoot", "Box", { 0.88, 0.8, 1.15 }, { 0.4, -2.9, -0.1 }, nil, C.INK, SP, { weld = "RightLeg" }),
		P("LeftBoot", "Box", { 0.88, 0.8, 1.15 }, { -0.4, -2.9, -0.1 }, nil, C.INK, SP, { weld = "LeftLeg" }),
		P("BowGrip", "Box", { 0.20, 0.90, 0.22 }, { 0, 0, 0 }, nil, C.WOOD_DARK, SP, { frame = "Bow", weld = "LeftHand" }),
		P("BowUpper1", "Box", { 0.14, 1.00, 0.20 }, { 0, 0.945, 0.070 }, { 8, 0, 0 }, C.WOOD, SP, { frame = "Bow", weld = "LeftHand" }),
		P("BowUpper2", "Box", { 0.12, 0.85, 0.18 }, { 0, 1.834, 0.298 }, { 22, 0, 0 }, C.WOOD, SP, { frame = "Bow", weld = "LeftHand" }),
		P("BowLower1", "Box", { 0.14, 1.00, 0.20 }, { 0, -0.945, 0.070 }, { -8, 0, 0 }, C.WOOD, SP, { frame = "Bow", weld = "LeftHand" }),
		P("BowLower2", "Box", { 0.12, 0.85, 0.18 }, { 0, -1.834, 0.298 }, { -22, 0, 0 }, C.WOOD, SP, { frame = "Bow", weld = "LeftHand" }),
		-- posed every frame by the client through a Weld's C0 (5.6)
		P("StringU", "Box", { 0.03, 2.228, 0.03 }, { 0, 1.114, 0.457 }, nil, C.CLOTH_CREAM, SP, { frame = "Bow", weld = "LeftHand", posed = true }),
		P("StringL", "Box", { 0.03, 2.228, 0.03 }, { 0, -1.114, 0.457 }, nil, C.CLOTH_CREAM, SP, { frame = "Bow", weld = "LeftHand", posed = true }),
		P("NockShaft", "Cyl", { 2.2, 0.08, 0.08 }, { 0, 0, -0.643 }, Y90, C.WOOD_LIGHT, SP, { frame = "Bow", weld = "LeftHand", posed = true, transparency = 1 }),
		P("NockHead", "Box", { 0.2, 0.06, 0.36 }, { 0, 0, -1.743 }, nil, C.STEEL, SP, { frame = "Bow", weld = "LeftHand", posed = true, transparency = 1 }),
		P("NockFletch", "Box", { 0.28, 0.02, 0.4 }, { 0, 0, 0.257 }, nil, C.CLOTH_RED, SP, { frame = "Bow", weld = "LeftHand", posed = true, transparency = 1 }),
	},
}

---------------------------------------------------------------------------- Arrow (3.7)

RigData.Arrow = {
	{ name = "Shaft", shape = "Cyl", size = { 2.4, 0.10, 0.10 }, offset = { 0, 0, 0 }, rot = Y90, color = C.WOOD_LIGHT, material = SP },
	{ name = "Head", shape = "Box", size = { 0.22, 0.06, 0.40 }, offset = { 0, 0, -1.4 }, rot = NONE, color = C.STEEL, material = SP },
	{ name = "FletchA", shape = "Box", size = { 0.02, 0.28, 0.50 }, offset = { 0, 0, 1.0 }, rot = NONE, color = C.CLOTH_RED, material = SP },
	{ name = "FletchB", shape = "Box", size = { 0.28, 0.02, 0.50 }, offset = { 0, 0, 1.0 }, rot = NONE, color = C.CLOTH_RED, material = SP },
}

---------------------------------------------------------------------------- Player kit (3.1 to 3.4)

RigData.Kit = {
	-- Sword: offsets in the handle frame (the blade along -Z). Grip = CFrame.new(0, 0, 0.15).
	grip = { 0, 0, 0.15 },
	sword = {
		P("Handle", "Cyl", { 0.74, 0.30, 0.30 }, { 0, 0, 0 }, Y90, C.WOOD_DARK, SP),
		P("Pommel", "Box", { 0.42, 0.42, 0.42 }, { 0, 0, 0.55 }, { 45, 45, 0 }, C.GOLD, SP),
		P("Guard", "Box", { 1.1, 0.24, 0.3 }, { 0, 0, -0.46 }, nil, C.GOLD, SP),
		P("Blade", "Box", { 0.44, 0.1, 2.5 }, { 0, 0, -2.1 }, nil, C.STEEL, SP),
		P("Tip", "Box", { 0.31, 0.1, 0.31 }, { 0, 0, -3.35 }, { 0, 45, 0 }, C.STEEL, SP),
	},
	trailBase = { 0, 0, -0.9 },
	trailTip = { 0, 0, -3.5 },
	-- Scabbard and belt (3.2). frame "LowerTorso": on the LowerTorso; frame "Scabbard":
	-- LowerTorso * CFrame.new(-1.05, -0.1, 0.25) * rx(-25) * rz(-8).
	scabbardFrame = { offset = { -1.05, -0.1, 0.25 }, rx = -25, rz = -8 },
	belt = {
		P("Belt", "Box", { 2.10, 0.30, 1.10 }, { 0, 0.12, 0 }, nil, C.WOOD_DARK, SP, { frame = "LowerTorso" }),
		P("Pouch", "Box", { 0.5, 0.55, 0.4 }, { 0.9, -0.1, -0.5 }, nil, C.WOOD, SP, { frame = "LowerTorso" }),
		P("ScabbardBody", "Box", { 0.42, 2.80, 0.18 }, { 0, -1.5, 0 }, nil, C.WOOD, SP, { frame = "Scabbard" }),
	},
	-- Shield on the back (3.3): frame "Shield" = UpperTorso * CFrame.new(0, 0.1, 0.72)
	shieldOffset = { 0, 0.1, 0.72 },
	shield = {
		-- a red hexagon (three blocks turned 0, 60 and 120 in the shield's plane) with a gold boss
		P("ShieldFace", "Box", { 1.2, 2.08, 0.2 }, { 0, 0, 0.08 }, { 0, 0, 0 }, C.CLOTH_RED, SP, { frame = "Shield" }),
		P("ShieldFace", "Box", { 1.2, 2.08, 0.2 }, { 0, 0, 0.08 }, { 0, 0, 60 }, C.CLOTH_RED, SP, { frame = "Shield" }),
		P("ShieldFace", "Box", { 1.2, 2.08, 0.2 }, { 0, 0, 0.08 }, { 0, 0, 120 }, C.CLOTH_RED, SP, { frame = "Shield" }),
		P("ShieldBoss", "Box", { 0.6, 0.6, 0.3 }, { 0, 0, 0.25 }, { 0, 0, 45 }, C.GOLD, SP, { frame = "Shield" }),
		P("Strap", "Box", { 0.22, 2.2, 0.10 }, { 0, 0.1, -0.54 }, { 0, 0, 35 }, C.WOOD_DARK, SP, { frame = "UpperTorso" }),
	},
	-- Leather armour (3.4): frame is the named body part
	armour = {
		P("Chest", "Box", { 2.16, 1.40, 0.16 }, { 0, 0.10, -0.58 }, nil, C.WOOD, SP, { frame = "UpperTorso" }),
		P("Collar", "Box", { 2.10, 0.30, 1.14 }, { 0, 0.74, 0 }, nil, C.WOOD_DARK, SP, { frame = "UpperTorso" }),
		P("PauldronR", "Box", { 1.25, 0.50, 1.25 }, { 0, 0.45, 0 }, nil, C.STEEL, SP, { frame = "RightUpperArm" }),
		P("PauldronL", "Box", { 1.25, 0.50, 1.25 }, { 0, 0.45, 0 }, nil, C.STEEL, SP, { frame = "LeftUpperArm" }),
		P("BracerR", "Box", { 1.12, 0.70, 1.12 }, { 0, -0.15, 0 }, nil, C.WOOD_DARK, SP, { frame = "RightLowerArm" }),
		P("BracerL", "Box", { 1.12, 0.70, 1.12 }, { 0, -0.15, 0 }, nil, C.WOOD_DARK, SP, { frame = "LeftLowerArm" }),
	},
}

---------------------------------------------------------------------------- Thornwood's enemies (world note)
-- Each wears a Grunt's or an Archer's body, scaled and recoloured, with some parts left off and others added.
-- `add` parts are placed in the base rig's own (unscaled) frame, like the base parts. The model keeps the base
-- rig's name, so the animator and the effects treat it as that rig.

local HOOD = { "Hood", "HoodPeak", "Mask" }

RigData.VARIANTS = {
	Bandit = {
		base = "Grunt",
		scale = 1,
		colors = {
			Torso = C.SLATE_BLUE, RightArm = C.SLATE_BLUE, LeftArm = C.SLATE_BLUE,
			Hood = C.INK, HoodPeak = C.INK, Tabard = C.CLOTH_RED, FurCollar = C.STONE,
			RightLeg = C.INK, LeftLeg = C.INK,
		},
		add = {
			P("ShoulderPad", "Box", { 1.2, 0.45, 1.2 }, { -1.65, 0.95, 0 }, { 0, 0, -10 }, C.IRON, SP, { weld = "LeftArm" }),
			P("Sash", "Box", { 2.4, 0.28, 1.4 }, { 0, -0.55, 0 }, { 0, 0, -12 }, C.CLOTH_RED, SP, { weld = "Torso" }),
		},
	},
	Brute = {
		base = "Grunt",
		scale = 1.35,
		hide = HOOD,
		colors = {
			Torso = C.WOOD, RightArm = C.SKIN_DARK, LeftArm = C.SKIN_DARK,
			Tabard = C.WOOD_DARK, FurCollar = C.SAND, RightLeg = C.WOOD_DARK, LeftLeg = C.WOOD_DARK,
			ClubHead = C.IRON, ClubShaft = C.WOOD_DARK,
		},
		add = {
			P("Helm", "Box", { 1.24, 0.75, 1.24 }, { 0, 2.3, 0 }, nil, C.IRON, SP, { weld = "Head" }),
			P("HornL", "Wedge", { 0.25, 0.9, 0.5 }, { -0.75, 2.75, 0 }, { 0, 0, 20 }, C.CLOTH_CREAM, SP, { weld = "Head" }),
			P("HornR", "Wedge", { 0.25, 0.9, 0.5 }, { 0.75, 2.75, 0 }, { 0, 0, -20 }, C.CLOTH_CREAM, SP, { weld = "Head" }),
			P("PlateChest", "Box", { 1.9, 1.3, 0.2 }, { 0, 0.25, -0.72 }, nil, C.IRON, SP, { weld = "Torso" }),
			P("PadR", "Box", { 1.25, 0.5, 1.25 }, { 1.65, 0.95, 0 }, nil, C.IRON, SP, { weld = "RightArm" }),
			P("PadL", "Box", { 1.25, 0.5, 1.25 }, { -1.65, 0.95, 0 }, nil, C.IRON, SP, { weld = "LeftArm" }),
		},
	},
	Hunter = {
		base = "Archer",
		scale = 1,
		colors = {
			Torso = C.WOOD, Cloak = C.WOOD_DARK, Mantle = C.INK, Hood = C.WOOD_DARK, HoodPeak = C.WOOD_DARK,
			Scarf = C.CLOTH_RED, RightUpperArm = C.WOOD, RightLowerArm = C.WOOD, LeftArm = C.WOOD,
			RightLeg = C.INK, LeftLeg = C.INK,
		},
		add = {
			P("Feather", "Box", { 0.1, 0.9, 0.3 }, { 0.5, 2.6, 0.4 }, { 0, 0, -25 }, C.CLOTH_CREAM, SP, { weld = "Head" }),
		},
	},
	Warden = {
		base = "Grunt",
		scale = 1.9,
		hide = HOOD,
		colors = {
			Torso = C.IRON, RightArm = C.IRON, LeftArm = C.IRON,
			Tabard = C.CLOTH_RED, FurCollar = C.INK, Belt = C.INK,
			RightLeg = C.INK, LeftLeg = C.INK, Head = C.STONE,
			Eyes = C.EMBER, ClubHead = C.IRON, ClubBand = C.GOLD, ClubShaft = C.WOOD_DARK,
		},
		add = {
			P("Helm", "Box", { 1.3, 1.1, 1.3 }, { 0, 2.05, 0.02 }, nil, C.IRON, SP, { weld = "Head" }),
			P("Visor", "Box", { 1.0, 0.16, 0.12 }, { 0, 1.98, -0.66 }, nil, C.EMBER, "Neon", { weld = "Head" }),
			P("Crown1", "Wedge", { 0.2, 0.7, 0.4 }, { -0.45, 2.85, 0 }, nil, C.GOLD, SP, { weld = "Head" }),
			P("Crown2", "Wedge", { 0.2, 0.9, 0.4 }, { 0, 2.95, 0 }, nil, C.GOLD, SP, { weld = "Head" }),
			P("Crown3", "Wedge", { 0.2, 0.7, 0.4 }, { 0.45, 2.85, 0 }, nil, C.GOLD, SP, { weld = "Head" }),
			P("Cape", "Box", { 2.2, 3.4, 0.14 }, { 0, -0.6, 0.75 }, { -6, 0, 0 }, C.CLOTH_RED, SP, { weld = "Torso" }),
			P("PadR", "Box", { 1.35, 0.55, 1.35 }, { 1.65, 0.97, 0 }, nil, C.IRON, SP, { weld = "RightArm" }),
			P("PadL", "Box", { 1.35, 0.55, 1.35 }, { -1.65, 0.97, 0 }, nil, C.IRON, SP, { weld = "LeftArm" }),
		},
	},
}

local function scaled(v: { number }, s: number): { number }
	return { v[1] * s, v[2] * s, v[3] * s }
end

-- The rig data for any enemy kind: a base rig as it is, or a variant built from its base.
function RigData.forKind(kind: string): any
	local v = RigData.VARIANTS[kind]
	if not v then
		return (RigData :: any)[kind]
	end
	local base = (RigData :: any)[v.base]
	local s = v.scale or 1
	local out: any = table.clone(base)
	out.variant = kind
	out.feet = base.feet * s
	out.hipHeight = base.hipHeight * s
	out.joints = {}
	for _, j in base.joints do
		table.insert(out.joints, { name = j.name, part0 = j.part0, part1 = j.part1, c0 = scaled(j.c0, s), c1 = scaled(j.c1, s) })
	end
	local hide = {}
	for _, name in v.hide or {} do
		hide[name] = true
	end
	out.parts = {}
	local function copy(p)
		local c = table.clone(p)
		c.size = scaled(p.size, s)
		c.offset = scaled(p.offset, s)
		c.color = v.colors[p.name] or p.color
		table.insert(out.parts, c)
	end
	for _, p in base.parts do
		if not hide[p.name] then
			copy(p)
		end
	end
	for _, p in v.add or {} do
		copy(p)
	end
	if base.clubPoints then
		out.clubPoints = {}
		for _, pt in base.clubPoints do
			table.insert(out.clubPoints, scaled(pt, s))
		end
	end
	return out
end

return RigData
