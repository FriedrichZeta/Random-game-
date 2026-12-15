--!strict
-- R15 rigs for the townsfolk (and any other friendly character), as plain data (world note, "People").
-- build(look) returns every part of one character in local studs: the feet are at y 0 and it faces -Z.
-- Body parts carry R15 names and a `joint` (the Motor6D that holds them, with its pivot); clothing, hair,
-- faces, hats and held props carry `on`, the body part they are welded to. RigBuilder.npc turns this into a
-- Model with a Humanoid (RigType R15) whose joints the clients pose (Town.client: idles and looking at you).
--
-- look = {
--   skin, shirt, pants, shoes = {r, g, b},
--   hair = { style = "short" | "long" | "bun" | "bald" | "spiky", color },
--   build = scale (1 = player sized),
--   extras = { "apron", "beard", ... } (see EXTRAS below),
--   accent = {r, g, b} (trim, sashes, the cape), metal = {r, g, b},
-- }
local NpcRig = {}

export type Part = {
	name: string,
	shape: string,
	size: { number },
	offset: { number },
	rot: { number },
	color: { number },
	material: string,
	joint: { name: string, parent: string, pivot: { number } }?,
	on: string?,
	transparency: number?,
}

NpcRig.MAX_PARTS = 28
NpcRig.HIP_HEIGHT = 2 -- the HRP's bottom above the feet, at build 1

-- Palette colours, all SmoothPlastic, no round parts (docs/superpowers/specs/2026-12-15-rpg-lowpoly-style.md, 2.14).
local Palette = if script then require(script.Parent.Palette) else (require :: any)("./Palette")
local C = Palette.C
local WOOD = C.WOOD
local IRON = C.IRON
local LEATHER = C.WOOD_DARK
local DARK = C.INK
local WHITE = C.CLOTH_CREAM
local SP = "SmoothPlastic"
local GEM = { 54.74, 45, 0 } -- a cube on its corner (Shapes.GEM)

-- The body, at build 1: { name, size, centre, joint name, parent, pivot }. Arms hang straight; the hands sit
-- a little forward.
local BODY = {
	{ "LowerTorso", { 2.0, 0.55, 1.0 }, { 0, 3.0, 0 }, "Root", "HumanoidRootPart", { 0, 3.0, 0 } },
	{ "UpperTorso", { 2.0, 1.6, 1.0 }, { 0, 4.05, 0 }, "Waist", "LowerTorso", { 0, 3.25, 0 } },
	{ "Head", { 1.2, 1.2, 1.15 }, { 0, 5.5, 0 }, "Neck", "UpperTorso", { 0, 4.85, 0 } },
	{ "LeftUpperArm", { 0.9, 1.15, 0.9 }, { -1.45, 4.27, 0 }, "LeftShoulder", "UpperTorso", { -1.45, 4.6, 0 } },
	{ "LeftLowerArm", { 0.85, 1.0, 0.85 }, { -1.45, 3.2, 0 }, "LeftElbow", "LeftUpperArm", { -1.45, 3.7, 0 } },
	{ "LeftHand", { 0.75, 0.45, 0.8 }, { -1.45, 2.47, -0.05 }, "LeftWrist", "LeftLowerArm", { -1.45, 2.7, 0 } },
	{ "RightUpperArm", { 0.9, 1.15, 0.9 }, { 1.45, 4.27, 0 }, "RightShoulder", "UpperTorso", { 1.45, 4.6, 0 } },
	{ "RightLowerArm", { 0.85, 1.0, 0.85 }, { 1.45, 3.2, 0 }, "RightElbow", "RightUpperArm", { 1.45, 3.7, 0 } },
	{ "RightHand", { 0.75, 0.45, 0.8 }, { 1.45, 2.47, -0.05 }, "RightWrist", "RightLowerArm", { 1.45, 2.7, 0 } },
	{ "LeftUpperLeg", { 0.95, 1.2, 0.95 }, { -0.5, 2.13, 0 }, "LeftHip", "LowerTorso", { -0.5, 2.72, 0 } },
	{ "LeftLowerLeg", { 0.9, 1.15, 0.9 }, { -0.5, 0.95, 0 }, "LeftKnee", "LeftUpperLeg", { -0.5, 1.52, 0 } },
	{ "LeftFoot", { 0.95, 0.35, 1.2 }, { -0.5, 0.18, -0.1 }, "LeftAnkle", "LeftLowerLeg", { -0.5, 0.36, 0 } },
	{ "RightUpperLeg", { 0.95, 1.2, 0.95 }, { 0.5, 2.13, 0 }, "RightHip", "LowerTorso", { 0.5, 2.72, 0 } },
	{ "RightLowerLeg", { 0.9, 1.15, 0.9 }, { 0.5, 0.95, 0 }, "RightKnee", "RightUpperLeg", { 0.5, 1.52, 0 } },
	{ "RightFoot", { 0.95, 0.35, 1.2 }, { 0.5, 0.18, -0.1 }, "RightAnkle", "RightLowerLeg", { 0.5, 0.36, 0 } },
}
NpcRig.HRP = { size = { 2, 2, 1 }, centre = { 0, 3.0, 0 } }

-- which colour each body part wears (every one SmoothPlastic)
local function bodyColor(name: string, look: any): ({ number }, string)
	if name == "Head" or string.find(name, "Hand") then
		return look.skin, SP
	elseif string.find(name, "Foot") then
		return look.shoes or LEATHER, SP
	elseif name == "UpperTorso" or string.find(name, "Arm") then
		return look.shirt, SP
	end
	return look.pants, SP
end

-- The joint names in posing order (a client may look these up once).
NpcRig.JOINTS = {}
for _, b in BODY do
	table.insert(NpcRig.JOINTS, b[4])
end

function NpcRig.build(look: any): { Part }
	local s = look.build or 1
	local out: { Part } = {}
	local function S(v: { number }): { number }
		return { v[1] * s, v[2] * s, v[3] * s }
	end
	for _, b in BODY do
		local color, material = bodyColor(b[1], look)
		table.insert(out, {
			name = b[1],
			shape = "Box",
			size = S(b[2]),
			offset = S(b[3]),
			rot = { 0, 0, 0 },
			color = color,
			material = material,
			joint = { name = b[4], parent = b[5], pivot = S(b[6]) },
		})
	end
	-- an extra part on a body part: position in build-1 studs
	local function add(name: string, shape: string, size: { number }, at: { number }, on: string, color: { number }, material: string, rot: { number }?)
		table.insert(out, {
			name = name,
			shape = shape,
			size = S(size),
			offset = S(at),
			rot = rot or { 0, 0, 0 },
			color = color,
			material = material,
			on = on,
		})
	end

	-- face: two dark eyes
	local hairColor = (look.hair and look.hair.color) or DARK
	add("LeftEye", "Box", { 0.2, 0.24, 0.06 }, { -0.27, 5.58, -0.58 }, "Head", DARK, SP)
	add("RightEye", "Box", { 0.2, 0.24, 0.06 }, { 0.27, 5.58, -0.58 }, "Head", DARK, SP)

	-- hair
	local hair = look.hair or { style = "short" }
	if hair.style == "short" then
		add("Hair", "Box", { 1.3, 0.35, 1.25 }, { 0, 6.17, 0.02 }, "Head", hairColor, SP)
		add("HairBack", "Box", { 1.3, 0.75, 0.25 }, { 0, 5.85, 0.55 }, "Head", hairColor, SP)
	elseif hair.style == "long" then
		add("Hair", "Box", { 1.3, 0.35, 1.25 }, { 0, 6.17, 0.02 }, "Head", hairColor, SP)
		add("HairBack", "Box", { 1.32, 1.6, 0.3 }, { 0, 5.4, 0.6 }, "Head", hairColor, SP)
	elseif hair.style == "bun" then
		add("Hair", "Box", { 1.3, 0.35, 1.25 }, { 0, 6.17, 0.02 }, "Head", hairColor, SP)
		add("HairBack", "Box", { 1.3, 0.9, 0.25 }, { 0, 5.8, 0.55 }, "Head", hairColor, SP)
		add("Bun", "Box", { 0.6, 0.6, 0.6 }, { 0, 6.2, 0.7 }, "Head", hairColor, SP, GEM)
	elseif hair.style == "spiky" then
		add("Hair", "Box", { 1.3, 0.3, 1.25 }, { 0, 6.15, 0.02 }, "Head", hairColor, SP)
		add("Spike1", "Wedge", { 0.4, 0.4, 0.6 }, { -0.35, 6.45, 0 }, "Head", hairColor, SP)
		add("Spike2", "Wedge", { 0.4, 0.5, 0.6 }, { 0.05, 6.5, 0.1 }, "Head", hairColor, SP)
		add("Spike3", "Wedge", { 0.4, 0.4, 0.6 }, { 0.4, 6.45, 0 }, "Head", hairColor, SP)
	end

	local accent = look.accent or C.CLOTH_RED
	local metal = look.metal or IRON
	for _, e in look.extras or {} do
		if e == "apron" then
			add("Apron", "Box", { 1.7, 2.1, 0.1 }, { 0, 3.35, -0.56 }, "UpperTorso", look.apron or C.CLOTH_CREAM, SP)
			add("ApronTie", "Box", { 2.05, 0.18, 1.05 }, { 0, 3.3, 0 }, "LowerTorso", look.apron or C.CLOTH_CREAM, SP)
		elseif e == "belt" then
			add("Belt", "Box", { 2.08, 0.28, 1.08 }, { 0, 3.15, 0 }, "LowerTorso", LEATHER, SP)
		elseif e == "beard" then
			add("Beard", "Box", { 1.0, 0.8, 0.3 }, { 0, 5.05, -0.55 }, "Head", hairColor, SP)
		elseif e == "longbeard" then
			add("Beard", "Wedge", { 1.0, 1.4, 0.35 }, { 0, 4.75, -0.6 }, "Head", hairColor, SP, { 180, 0, 0 })
		elseif e == "moustache" then
			add("Moustache", "Box", { 0.85, 0.16, 0.1 }, { 0, 5.32, -0.63 }, "Head", hairColor, SP)
		elseif e == "scarf" then
			add("Headscarf", "Box", { 1.32, 0.42, 1.3 }, { 0, 6.2, 0.02 }, "Head", accent, SP)
		elseif e == "bandana" then
			add("Bandana", "Box", { 1.3, 0.3, 1.28 }, { 0, 6.05, 0.02 }, "Head", accent, SP)
		elseif e == "helmet" then
			add("Helmet", "Box", { 1.38, 0.6, 1.33 }, { 0, 6.2, 0 }, "Head", metal, SP)
		elseif e == "strawhat" then
			add("HatBrim", "Box", { 2.2, 0.1, 2.2 }, { 0, 6.15, 0 }, "Head", C.SAND, SP, { 0, 45, 0 })
			add("HatTop", "Box", { 1.2, 0.5, 1.2 }, { 0, 6.42, 0 }, "Head", C.SAND, SP)
		elseif e == "hood" then
			add("Hood", "Box", { 1.42, 1.0, 1.4 }, { 0, 5.95, 0.08 }, "Head", accent, SP)
			add("HoodBack", "Box", { 1.42, 0.9, 0.3 }, { 0, 5.2, 0.68 }, "Head", accent, SP)
		elseif e == "cape" then
			add("Cape", "Box", { 1.9, 2.8, 0.1 }, { 0, 3.4, 0.6 }, "UpperTorso", accent, SP, { -6, 0, 0 })
		elseif e == "pauldrons" then
			add("LeftPauldron", "Box", { 1.05, 0.38, 1.1 }, { -1.5, 4.88, 0 }, "LeftUpperArm", metal, SP)
			add("RightPauldron", "Box", { 1.05, 0.38, 1.1 }, { 1.5, 4.88, 0 }, "RightUpperArm", metal, SP)
		elseif e == "tabard" then
			add("Tabard", "Box", { 1.3, 2.3, 0.08 }, { 0, 3.5, -0.55 }, "UpperTorso", accent, SP)
		elseif e == "robe" then
			add("Robe", "Box", { 2.15, 2.4, 1.2 }, { 0, 1.45, 0 }, "LowerTorso", look.pants, SP)
			add("Sash", "Box", { 2.1, 0.3, 1.1 }, { 0, 3.15, 0 }, "LowerTorso", accent, SP)
		elseif e == "glove" then
			add("Glove", "Box", { 0.9, 0.55, 0.9 }, { -1.45, 2.85, 0 }, "LeftLowerArm", LEATHER, SP)
		elseif e == "quiver" then
			add("Quiver", "Box", { 0.55, 2.0, 0.55 }, { 0.5, 4.3, 0.62 }, "UpperTorso", LEATHER, SP, { 0, 0, -20 })
		-- held props, in the right hand unless named
		elseif e == "staff" then
			add("Staff", "Box", { 0.25, 6.2, 0.25 }, { 1.45, 3.1, -0.45 }, "RightHand", WOOD, SP)
			add("StaffTop", "Box", { 0.55, 0.55, 0.55 }, { 1.45, 6.3, -0.45 }, "RightHand", C.FIRE, "Neon", GEM)
		elseif e == "hammer" then
			add("Hammer", "Box", { 0.2, 1.7, 0.2 }, { 1.45, 2.0, -0.35 }, "RightHand", WOOD, SP)
			add("HammerHead", "Box", { 0.5, 0.45, 0.85 }, { 1.45, 1.2, -0.35 }, "RightHand", IRON, SP)
		elseif e == "mug" then
			add("Mug", "Box", { 0.5, 0.6, 0.5 }, { 1.45, 2.35, -0.55 }, "RightHand", WOOD, SP)
		elseif e == "spear" then
			add("SpearShaft", "Box", { 0.22, 7.5, 0.22 }, { -1.45, 3.8, -0.35 }, "LeftHand", WOOD, SP)
			add("SpearHead", "Wedge", { 0.12, 0.9, 0.35 }, { -1.45, 7.95, -0.35 }, "LeftHand", C.STEEL, SP)
		elseif e == "bow" then
			add("Bow", "Box", { 0.14, 3.4, 0.14 }, { -1.45, 2.9, -0.4 }, "LeftHand", WOOD, SP)
		elseif e == "scroll" then
			add("Scroll", "Box", { 0.3, 0.3, 0.8 }, { -1.45, 2.4, -0.45 }, "LeftHand", WHITE, SP)
		elseif e == "basket" then
			add("Basket", "Box", { 0.9, 0.6, 0.7 }, { -1.45, 2.0, -0.3 }, "LeftHand", C.WOOD_LIGHT, SP)
			add("Apples", "Box", { 0.6, 0.35, 0.5 }, { -1.45, 2.35, -0.3 }, "LeftHand", C.CLOTH_RED, SP)
		end
	end
	return out
end

-- Every look the extras understand (the spec checks each one builds).
NpcRig.EXTRAS = {
	"apron", "belt", "beard", "longbeard", "moustache", "scarf", "bandana", "helmet", "strawhat", "hood", "cape",
	"pauldrons", "tabard", "robe", "glove", "quiver", "staff", "hammer", "mug", "spear", "bow", "scroll", "basket",
}

-- The idle a character plays (Town.client): what its arms do while it stands.
NpcRig.IDLES = { "stand", "wipe", "hammer", "polish", "lean", "guard", "read", "fidget" }

-- Joint angles (degrees, as CFrame.Angles x, y, z on the Motor6D) for idle `style` at time t (seconds). Pure,
-- so the spec can check the poses stay small and smooth. `phase` offsets each character.
function NpcRig.idlePose(style: string, t: number, phase: number): { [string]: { number } }
	local breathe = math.sin(t * 1.7 + phase)
	local slow = math.sin(t * 0.6 + phase)
	local pose: { [string]: { number } } = {
		Waist = { 1.5 * breathe, 2 * slow, 0 },
		LeftShoulder = { 2 * breathe, 0, -3 },
		RightShoulder = { 2 * breathe, 0, 3 },
		LeftElbow = { 4, 0, 0 },
		RightElbow = { 4, 0, 0 },
		Root = { 0, 0, 1.2 * slow },
	}
	if style == "wipe" then
		local w = math.sin(t * 3 + phase)
		pose.RightShoulder = { 55 + 8 * w, 10 * w, 0 }
		pose.RightElbow = { 30, 0, 0 }
	elseif style == "hammer" then
		-- lift, then a quick strike: a sharp curve once every 1.6 s
		local c = ((t + phase) % 1.6) / 1.6
		local lift = if c < 0.75 then c / 0.75 else 1 - (c - 0.75) / 0.25
		pose.RightShoulder = { 30 + 70 * lift, 0, 6 }
		pose.RightElbow = { 40 + 30 * lift, 0, 0 }
	elseif style == "polish" then
		local w = math.sin(t * 2.4 + phase)
		pose.RightShoulder = { 50, 0, 0 }
		pose.RightElbow = { 60, 0, 0 }
		pose.LeftShoulder = { 45 + 6 * w, -12 + 8 * w, 0 }
		pose.LeftElbow = { 55, 0, 0 }
	elseif style == "lean" then
		pose.Waist = { 3 + breathe, 0, -3 }
		pose.RightShoulder = { 18 + breathe, 0, 6 }
		pose.RightElbow = { 22, 0, 0 }
	elseif style == "guard" then
		pose.LeftShoulder = { 12, 0, -4 }
		pose.LeftElbow = { 75, 0, 0 }
		pose.Root = { 0, 0, 0.6 * slow }
	elseif style == "read" then
		local w = math.sin(t * 0.9 + phase)
		pose.LeftShoulder = { 45, 15, 0 }
		pose.LeftElbow = { 65, 0, 0 }
		pose.Neck = { -14 + 3 * w, 5 * w, 0 }
	elseif style == "fidget" then
		local w = math.sin(t * 1.1 + phase)
		pose.RightShoulder = { 6 + 8 * math.max(0, w), 0, 6 }
		pose.Waist = { 1.5 * breathe, 6 * w, 0 }
	end
	return pose
end

return NpcRig
