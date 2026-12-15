--!strict
-- Primitive-part tables for the enemy rigs, the arrow and the player kit (look notes
-- section 3). Plain data: positions are studs, rotations are degrees for
-- CFrame.Angles(rx, ry, rz). Read by the server (building), the client (posing) and the
-- Lune specs (RigMath.spec checks the axis signs, the club floor clearance and the
-- Archer's IK against these numbers).

local GOLD = { 196, 156, 60 }
local IRON = { 46, 46, 50 }
local BANNER_RED = { 140, 34, 38 }
local SKIN = { 176, 134, 104 }

local V = { 0, 0, 90 } -- a Cylinder's length along Y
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
		P("HumanoidRootPart", "Box", { 2, 2, 1 }, { 0, 0, 0 }, nil, { 163, 162, 165 }, "SmoothPlastic", { transparency = 1 }),
		P("Torso", "Box", { 2.3, 2.2, 1.3 }, { 0, 0, 0 }, nil, { 138, 58, 42 }, "Fabric"),
		P("Belt", "Box", { 2.42, 0.32, 1.42 }, { 0, -0.95, 0 }, nil, { 50, 36, 26 }, "Fabric", { weld = "Torso" }),
		P("Buckle", "Box", { 0.40, 0.30, 0.10 }, { 0, -0.95, -0.73 }, nil, GOLD, "Metal", { weld = "Torso" }),
		P("Bandolier", "Box", { 0.34, 2.5, 1.38 }, { 0.2, 0.05, 0 }, { 0, 0, 32 }, { 60, 42, 30 }, "Fabric", { weld = "Torso" }),
		P("FurCollar", "Box", { 2.7, 0.4, 1.6 }, { 0, 1.2, 0 }, nil, { 96, 82, 64 }, "Fabric", { weld = "Torso" }),
		P("Tabard", "Box", { 1.3, 1.2, 0.12 }, { 0, -1.7, -0.62 }, nil, { 70, 52, 38 }, "Fabric", { weld = "Torso" }),
		P("Head", "Box", { 1.1, 1.1, 1.1 }, { 0, 1.85, 0 }, nil, SKIN, "SmoothPlastic"),
		P("HoodL", "Box", { 0.22, 1.35, 1.45 }, { -0.72, 2.0, 0.05 }, nil, { 64, 50, 38 }, "Fabric", { weld = "Head" }),
		P("HoodR", "Box", { 0.22, 1.35, 1.45 }, { 0.72, 2.0, 0.05 }, nil, { 64, 50, 38 }, "Fabric", { weld = "Head" }),
		P("HoodBack", "Box", { 1.66, 1.35, 0.26 }, { 0, 2.0, 0.70 }, nil, { 64, 50, 38 }, "Fabric", { weld = "Head" }),
		P("HoodTop", "Box", { 1.66, 0.26, 1.5 }, { 0, 2.7, 0.05 }, nil, { 64, 50, 38 }, "Fabric", { weld = "Head" }),
		P("HoodPeak", "Wedge", { 1.4, 0.8, 1.0 }, { 0, 3.2, 0.45 }, nil, { 64, 50, 38 }, "Fabric", { weld = "Head" }),
		P("Mask", "Box", { 1.14, 0.56, 0.12 }, { 0, 1.6, -0.60 }, nil, { 36, 30, 28 }, "Fabric", { weld = "Head" }),
		P("Eyes", "Box", { 0.80, 0.12, 0.10 }, { 0, 1.98, -0.58 }, nil, { 255, 214, 150 }, "Neon", { weld = "Head" }),
		P("RightArm", "Box", { 0.95, 2.0, 0.95 }, { 1.65, -0.05, 0 }, nil, { 138, 58, 42 }, "Fabric"),
		P("RightBracer", "Box", { 1.02, 0.70, 1.02 }, { 1.65, -0.65, 0 }, nil, { 50, 36, 26 }, "Fabric", { weld = "RightArm" }),
		P("RightHand", "Box", { 0.70, 0.70, 0.70 }, { 1.65, -1.40, 0 }, nil, SKIN, "SmoothPlastic", { weld = "RightArm" }),
		P("LeftArm", "Box", { 0.95, 2.0, 0.95 }, { -1.65, -0.05, 0 }, nil, { 138, 58, 42 }, "Fabric"),
		P("LeftBracer", "Box", { 1.02, 0.70, 1.02 }, { -1.65, -0.65, 0 }, nil, { 50, 36, 26 }, "Fabric", { weld = "LeftArm" }),
		P("LeftHand", "Box", { 0.70, 0.70, 0.70 }, { -1.65, -1.40, 0 }, nil, SKIN, "SmoothPlastic", { weld = "LeftArm" }),
		P("RightLeg", "Box", { 1.05, 2.2, 1.05 }, { 0.55, -2.2, 0 }, nil, { 84, 70, 56 }, "Fabric"),
		P("LeftLeg", "Box", { 1.05, 2.2, 1.05 }, { -0.55, -2.2, 0 }, nil, { 84, 70, 56 }, "Fabric"),
		P("RightBoot", "Box", { 1.15, 0.8, 1.35 }, { 0.55, -2.95, -0.1 }, nil, { 46, 36, 30 }, "Fabric", { weld = "RightLeg" }),
		P("LeftBoot", "Box", { 1.15, 0.8, 1.35 }, { -0.55, -2.95, -0.1 }, nil, { 46, 36, 30 }, "Fabric", { weld = "LeftLeg" }),
		P("ClubShaft", "Cyl", { 2.0, 0.34, 0.34 }, { 0, -0.70, 0 }, V, { 98, 66, 40 }, "WoodPlanks", { frame = "Club", weld = "RightArm" }),
		P("ClubHead", "Cyl", { 1.2, 0.9, 0.9 }, { 0, -1.88, 0 }, V, { 84, 56, 34 }, "WoodPlanks", { frame = "Club", weld = "RightArm" }),
		P("ClubBand", "Cyl", { 0.18, 0.98, 0.98 }, { 0, -1.35, 0 }, V, IRON, "Metal", { frame = "Club", weld = "RightArm" }),
		P("Spike1", "Box", { 0.40, 0.16, 0.16 }, { 0.50, -1.88, 0 }, nil, IRON, "Metal", { frame = "Club", weld = "RightArm" }),
		P("Spike2", "Box", { 0.40, 0.16, 0.16 }, { -0.50, -1.88, 0 }, nil, IRON, "Metal", { frame = "Club", weld = "RightArm" }),
		P("Spike3", "Box", { 0.16, 0.16, 0.40 }, { 0, -1.88, 0.50 }, nil, IRON, "Metal", { frame = "Club", weld = "RightArm" }),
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

local ARCHER_GREEN = { 58, 82, 52 }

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
		P("HumanoidRootPart", "Box", { 2, 2, 1 }, { 0, 0, 0 }, nil, { 163, 162, 165 }, "SmoothPlastic", { transparency = 1 }),
		P("Torso", "Box", { 1.5, 2.1, 1.0 }, { 0, 0, 0 }, nil, { 96, 98, 70 }, "Fabric"),
		P("Cloak", "Box", { 1.9, 2.7, 0.14 }, { 0, -0.3, 0.58 }, nil, ARCHER_GREEN, "Fabric", { weld = "Torso" }),
		P("Mantle", "Box", { 2.1, 0.55, 1.3 }, { 0, 1.0, 0 }, nil, { 50, 72, 46 }, "Fabric", { weld = "Torso" }),
		P("Belt", "Box", { 1.58, 0.26, 1.08 }, { 0, -0.85, 0 }, nil, { 70, 50, 34 }, "Fabric", { weld = "Torso" }),
		P("Quiver", "Cyl", { 1.7, 0.55, 0.55 }, { 0.45, 0.55, 0.65 }, { 0, 0, 105 }, { 110, 76, 46 }, "WoodPlanks", { weld = "Torso" }),
		P("QuiverStrap", "Box", { 0.18, 2.5, 1.04 }, { 0, 0.05, 0 }, { 0, 0, 30 }, { 70, 50, 34 }, "Fabric", { weld = "Torso" }),
		P("Fletch1", "Box", { 0.10, 0.55, 0.10 }, { 0.25, 1.55, 0.65 }, nil, { 178, 52, 40 }, "Fabric", { weld = "Torso" }),
		P("Fletch2", "Box", { 0.10, 0.55, 0.10 }, { 0.45, 1.6, 0.65 }, nil, { 226, 214, 184 }, "Fabric", { weld = "Torso" }),
		P("Fletch3", "Box", { 0.10, 0.55, 0.10 }, { 0.65, 1.55, 0.65 }, nil, { 178, 52, 40 }, "Fabric", { weld = "Torso" }),
		P("Head", "Box", { 1.05, 1.1, 1.05 }, { 0, 1.7, 0 }, nil, SKIN, "SmoothPlastic"),
		P("HoodL", "Box", { 0.20, 1.30, 1.35 }, { -0.65, 1.85, 0.05 }, nil, ARCHER_GREEN, "Fabric", { weld = "Head" }),
		P("HoodR", "Box", { 0.20, 1.30, 1.35 }, { 0.65, 1.85, 0.05 }, nil, ARCHER_GREEN, "Fabric", { weld = "Head" }),
		P("HoodBack", "Box", { 1.5, 1.3, 0.22 }, { 0, 1.85, 0.62 }, nil, ARCHER_GREEN, "Fabric", { weld = "Head" }),
		P("HoodTop", "Box", { 1.5, 0.22, 1.35 }, { 0, 2.5, 0.05 }, nil, ARCHER_GREEN, "Fabric", { weld = "Head" }),
		P("HoodPeak", "Wedge", { 1.3, 1.1, 1.0 }, { 0, 3.15, 0.45 }, nil, ARCHER_GREEN, "Fabric", { weld = "Head" }),
		P("Scarf", "Box", { 1.12, 0.45, 1.12 }, { 0, 1.4, 0 }, nil, ARCHER_GREEN, "Fabric", { weld = "Head" }),
		P("Eyes", "Box", { 0.70, 0.10, 0.10 }, { 0, 1.8, -0.54 }, nil, { 255, 214, 150 }, "Neon", { weld = "Head" }),
		P("RightUpperArm", "Box", { 0.72, 1.30, 0.72 }, { 1.12, 0.30, 0 }, nil, { 96, 98, 70 }, "Fabric"),
		P("RightLowerArm", "Box", { 0.68, 0.85, 0.68 }, { 1.12, -0.675, 0 }, nil, { 96, 98, 70 }, "Fabric"),
		P("RightBracer", "Box", { 0.78, 0.70, 0.78 }, { 1.12, -0.65, 0 }, nil, { 70, 50, 34 }, "Fabric", { weld = "RightLowerArm" }),
		P("RightHand", "Box", { 0.55, 0.55, 0.55 }, { 1.12, -1.30, 0 }, nil, SKIN, "SmoothPlastic", { weld = "RightLowerArm" }),
		P("LeftArm", "Box", { 0.72, 2.0, 0.72 }, { -1.12, -0.05, 0 }, nil, { 96, 98, 70 }, "Fabric"),
		P("LeftBracer", "Box", { 0.78, 0.70, 0.78 }, { -1.12, -0.65, 0 }, nil, { 70, 50, 34 }, "Fabric", { weld = "LeftArm" }),
		P("LeftHand", "Box", { 0.55, 0.55, 0.55 }, { -1.12, -1.30, 0 }, nil, SKIN, "SmoothPlastic", { weld = "LeftArm" }),
		P("RightLeg", "Box", { 0.78, 2.15, 0.78 }, { 0.4, -2.15, 0 }, nil, { 58, 56, 48 }, "Fabric"),
		P("LeftLeg", "Box", { 0.78, 2.15, 0.78 }, { -0.4, -2.15, 0 }, nil, { 58, 56, 48 }, "Fabric"),
		P("RightBoot", "Box", { 0.88, 0.8, 1.15 }, { 0.4, -2.9, -0.1 }, nil, { 50, 38, 30 }, "Fabric", { weld = "RightLeg" }),
		P("LeftBoot", "Box", { 0.88, 0.8, 1.15 }, { -0.4, -2.9, -0.1 }, nil, { 50, 38, 30 }, "Fabric", { weld = "LeftLeg" }),
		P("BowGrip", "Box", { 0.20, 0.90, 0.22 }, { 0, 0, 0 }, nil, { 70, 48, 30 }, "Fabric", { frame = "Bow", weld = "LeftHand" }),
		P("BowUpper1", "Box", { 0.14, 1.00, 0.20 }, { 0, 0.945, 0.070 }, { 8, 0, 0 }, { 120, 84, 50 }, "WoodPlanks", { frame = "Bow", weld = "LeftHand" }),
		P("BowUpper2", "Box", { 0.12, 0.85, 0.18 }, { 0, 1.834, 0.298 }, { 22, 0, 0 }, { 120, 84, 50 }, "WoodPlanks", { frame = "Bow", weld = "LeftHand" }),
		P("BowLower1", "Box", { 0.14, 1.00, 0.20 }, { 0, -0.945, 0.070 }, { -8, 0, 0 }, { 120, 84, 50 }, "WoodPlanks", { frame = "Bow", weld = "LeftHand" }),
		P("BowLower2", "Box", { 0.12, 0.85, 0.18 }, { 0, -1.834, 0.298 }, { -22, 0, 0 }, { 120, 84, 50 }, "WoodPlanks", { frame = "Bow", weld = "LeftHand" }),
		-- posed every frame by the client through a Weld's C0 (5.6)
		P("StringU", "Box", { 0.03, 2.228, 0.03 }, { 0, 1.114, 0.457 }, nil, { 230, 224, 206 }, "Fabric", { frame = "Bow", weld = "LeftHand", posed = true }),
		P("StringL", "Box", { 0.03, 2.228, 0.03 }, { 0, -1.114, 0.457 }, nil, { 230, 224, 206 }, "Fabric", { frame = "Bow", weld = "LeftHand", posed = true }),
		P("NockShaft", "Cyl", { 2.2, 0.08, 0.08 }, { 0, 0, -0.643 }, Y90, { 176, 140, 92 }, "Wood", { frame = "Bow", weld = "LeftHand", posed = true, transparency = 1 }),
		P("NockHead", "Box", { 0.2, 0.06, 0.36 }, { 0, 0, -1.743 }, nil, { 190, 194, 200 }, "Metal", { frame = "Bow", weld = "LeftHand", posed = true, transparency = 1 }),
		P("NockFletch", "Box", { 0.28, 0.02, 0.4 }, { 0, 0, 0.257 }, nil, { 178, 52, 40 }, "Fabric", { frame = "Bow", weld = "LeftHand", posed = true, transparency = 1 }),
	},
}

---------------------------------------------------------------------------- Arrow (3.7)

RigData.Arrow = {
	{ name = "Shaft", shape = "Cyl", size = { 2.4, 0.10, 0.10 }, offset = { 0, 0, 0 }, rot = Y90, color = { 176, 140, 92 }, material = "Wood" },
	{ name = "Head", shape = "Box", size = { 0.22, 0.06, 0.40 }, offset = { 0, 0, -1.4 }, rot = NONE, color = { 190, 194, 200 }, material = "Metal" },
	{ name = "FletchA", shape = "Box", size = { 0.02, 0.28, 0.50 }, offset = { 0, 0, 1.0 }, rot = NONE, color = { 178, 52, 40 }, material = "Fabric" },
	{ name = "FletchB", shape = "Box", size = { 0.28, 0.02, 0.50 }, offset = { 0, 0, 1.0 }, rot = NONE, color = { 178, 52, 40 }, material = "Fabric" },
}

---------------------------------------------------------------------------- Player kit (3.1 to 3.4)

RigData.Kit = {
	-- Sword: offsets in the handle frame (the blade along -Z). Grip = CFrame.new(0, 0, 0.15).
	grip = { 0, 0, 0.15 },
	sword = {
		P("Handle", "Cyl", { 0.74, 0.30, 0.30 }, { 0, 0, 0 }, Y90, { 58, 38, 26 }, "Fabric"),
		P("GripWrapA", "Cyl", { 0.12, 0.34, 0.34 }, { 0, 0, -0.2 }, Y90, { 30, 22, 16 }, "Fabric"),
		P("GripWrapB", "Cyl", { 0.12, 0.34, 0.34 }, { 0, 0, 0 }, Y90, { 30, 22, 16 }, "Fabric"),
		P("GripWrapC", "Cyl", { 0.12, 0.34, 0.34 }, { 0, 0, 0.2 }, Y90, { 30, 22, 16 }, "Fabric"),
		P("Pommel", "Ball", { 0.5, 0.5, 0.5 }, { 0, 0, 0.55 }, nil, { 172, 174, 178 }, "Metal"),
		P("Guard", "Box", { 1.0, 0.18, 0.2 }, { 0, 0, -0.46 }, nil, GOLD, "Metal"),
		P("GuardCapL", "Ball", { 0.24, 0.24, 0.24 }, { -0.52, 0, -0.46 }, nil, GOLD, "Metal"),
		P("GuardCapR", "Ball", { 0.24, 0.24, 0.24 }, { 0.52, 0, -0.46 }, nil, GOLD, "Metal"),
		P("Ricasso", "Box", { 0.32, 0.10, 0.30 }, { 0, 0, -0.70 }, nil, { 190, 194, 200 }, "Metal"),
		P("Blade", "Box", { 0.42, 0.08, 2.50 }, { 0, 0, -2.10 }, nil, { 196, 200, 206 }, "Metal"),
		P("Fuller", "Box", { 0.08, 0.09, 2.00 }, { 0, 0, -1.95 }, nil, { 150, 154, 160 }, "Metal"),
		P("Tip", "Box", { 0.30, 0.08, 0.30 }, { 0, 0, -3.35 }, { 0, 45, 0 }, { 196, 200, 206 }, "Metal"),
	},
	trailBase = { 0, 0, -0.9 },
	trailTip = { 0, 0, -3.5 },
	-- Scabbard and belt (3.2). frame "LowerTorso": on the LowerTorso; frame "Scabbard":
	-- LowerTorso * CFrame.new(-1.05, -0.1, 0.25) * rx(-25) * rz(-8).
	scabbardFrame = { offset = { -1.05, -0.1, 0.25 }, rx = -25, rz = -8 },
	belt = {
		P("Belt", "Box", { 2.10, 0.30, 1.10 }, { 0, 0.12, 0 }, nil, { 44, 32, 24 }, "Fabric", { frame = "LowerTorso" }),
		P("Buckle", "Box", { 0.36, 0.34, 0.08 }, { 0, 0.12, -0.58 }, nil, GOLD, "Metal", { frame = "LowerTorso" }),
		P("Pouch", "Box", { 0.5, 0.55, 0.4 }, { 0.9, -0.1, -0.5 }, nil, { 80, 56, 36 }, "Fabric", { frame = "LowerTorso" }),
		P("ScabbardBody", "Box", { 0.42, 2.80, 0.18 }, { 0, -1.5, 0 }, nil, { 66, 42, 28 }, "Fabric", { frame = "Scabbard" }),
		P("Locket", "Box", { 0.50, 0.30, 0.24 }, { 0, -0.15, 0 }, nil, GOLD, "Metal", { frame = "Scabbard" }),
		P("StudBand", "Box", { 0.48, 0.14, 0.22 }, { 0, -1.2, 0 }, nil, { 44, 32, 24 }, "Fabric", { frame = "Scabbard" }),
		P("Chape", "Box", { 0.40, 0.28, 0.22 }, { 0, -2.8, 0 }, nil, GOLD, "Metal", { frame = "Scabbard" }),
	},
	-- Shield on the back (3.3): frame "Shield" = UpperTorso * CFrame.new(0, 0.1, 0.72)
	shieldOffset = { 0, 0.1, 0.72 },
	shield = {
		P("ShieldRim", "Cyl", { 0.16, 2.4, 2.4 }, { 0, 0, 0 }, Y90, { 116, 118, 124 }, "Metal", { frame = "Shield" }),
		P("ShieldFace", "Cyl", { 0.20, 2.1, 2.1 }, { 0, 0, 0.08 }, Y90, BANNER_RED, "WoodPlanks", { frame = "Shield" }),
		P("ShieldBoss", "Ball", { 0.7, 0.7, 0.7 }, { 0, 0, 0.26 }, nil, { 150, 152, 158 }, "Metal", { frame = "Shield" }),
		P("StripeH", "Box", { 2.0, 0.34, 0.06 }, { 0, 0, 0.19 }, nil, { 226, 214, 184 }, "SmoothPlastic", { frame = "Shield" }),
		P("StripeV", "Box", { 0.34, 2.0, 0.06 }, { 0, 0, 0.20 }, nil, { 226, 214, 184 }, "SmoothPlastic", { frame = "Shield" }),
		P("Strap", "Box", { 0.22, 2.2, 0.10 }, { 0, 0.1, -0.54 }, { 0, 0, 35 }, { 60, 40, 28 }, "Fabric", { frame = "UpperTorso" }),
	},
	-- Leather armour (3.4): frame is the named body part
	armour = {
		P("Chest", "Box", { 2.16, 1.40, 0.16 }, { 0, 0.10, -0.58 }, nil, { 92, 62, 40 }, "Fabric", { frame = "UpperTorso" }),
		P("Laces", "Box", { 0.06, 1.40, 0.18 }, { 0, 0.10, -0.60 }, nil, { 60, 40, 28 }, "Fabric", { frame = "UpperTorso" }),
		P("Collar", "Box", { 2.10, 0.30, 1.14 }, { 0, 0.74, 0 }, nil, { 60, 40, 28 }, "Fabric", { frame = "UpperTorso" }),
		P("RibA", "Box", { 2.20, 0.12, 0.20 }, { 0, 0.50, -0.58 }, nil, { 70, 48, 32 }, "Fabric", { frame = "UpperTorso" }),
		P("RibB", "Box", { 2.20, 0.12, 0.20 }, { 0, -0.20, -0.58 }, nil, { 70, 48, 32 }, "Fabric", { frame = "UpperTorso" }),
		P("PauldronR", "Box", { 1.25, 0.50, 1.25 }, { 0, 0.45, 0 }, nil, { 82, 56, 38 }, "Fabric", { frame = "RightUpperArm" }),
		P("PauldronL", "Box", { 1.25, 0.50, 1.25 }, { 0, 0.45, 0 }, nil, { 82, 56, 38 }, "Fabric", { frame = "LeftUpperArm" }),
		P("RimR", "Box", { 1.30, 0.10, 1.30 }, { 0, 0.22, 0 }, nil, GOLD, "Metal", { frame = "RightUpperArm" }),
		P("RimL", "Box", { 1.30, 0.10, 1.30 }, { 0, 0.22, 0 }, nil, GOLD, "Metal", { frame = "LeftUpperArm" }),
		P("BracerR", "Box", { 1.12, 0.70, 1.12 }, { 0, -0.15, 0 }, nil, { 70, 48, 32 }, "Fabric", { frame = "RightLowerArm" }),
		P("BracerL", "Box", { 1.12, 0.70, 1.12 }, { 0, -0.15, 0 }, nil, { 70, 48, 32 }, "Fabric", { frame = "LeftLowerArm" }),
		P("BracerStrapR", "Box", { 1.16, 0.12, 1.16 }, { 0, 0.1, 0 }, nil, { 150, 152, 158 }, "Metal", { frame = "RightLowerArm" }),
		P("BracerStrapL", "Box", { 1.16, 0.12, 1.16 }, { 0, 0.1, 0 }, nil, { 150, 152, 158 }, "Metal", { frame = "LeftLowerArm" }),
	},
}

return RigData
