--!strict
-- Builds NPC characters (look notes 5.1 townsfolk, 5.2 cop on foot).
--
--   NpcRig.townsfolk(rng: Random) -> Model
--   NpcRig.cop(rng: Random) -> Model      (Task 7 uses it; sets the Cop attribute)
--
-- Each is an R15 rig from Players:CreateHumanoidModelFromDescription with a
-- HumanoidDescription whose asset IDs are all 0 (default body), coloured per the look
-- notes. If that call fails, a simple block rig (Head, Torso, 4 limbs, Humanoid,
-- joints) in the same colours is built instead, so a broken API never leaves an
-- empty street. The model is returned unparented, at the origin, with its Humanoid's
-- name and health bar hidden. The caller sets health, places and parents it.

local Players = game:GetService("Players")

local NpcRig = {}

local function rgb(r: number, g: number, b: number): Color3
	return Color3.fromRGB(r, g, b)
end

-- web NPC_SKIN, NPC_SHIRT, NPC_PANTS, NPC_SUIT, NPC_HAIR
local SKIN = { rgb(241, 200, 160), rgb(224, 172, 128), rgb(198, 139, 94), rgb(154, 106, 68), rgb(107, 68, 41), rgb(250, 220, 188) }
local SHIRT = {
	rgb(200, 74, 74),
	rgb(59, 111, 181),
	rgb(63, 154, 90),
	rgb(224, 176, 48),
	rgb(138, 90, 168),
	rgb(232, 232, 232),
	rgb(42, 42, 48),
	rgb(216, 120, 42),
	rgb(47, 163, 163),
	rgb(204, 106, 154),
	rgb(90, 122, 58),
}
local PANTS = { rgb(42, 53, 80), rgb(58, 58, 62), rgb(90, 74, 58), rgb(30, 42, 68), rgb(106, 106, 112), rgb(122, 106, 80) }
local SUIT = { rgb(35, 38, 46), rgb(44, 52, 70), rgb(58, 51, 48) }
local HAIR = { rgb(32, 24, 16), rgb(74, 48, 32), rgb(138, 106, 58), rgb(200, 160, 80), rgb(102, 102, 102), rgb(176, 74, 42), rgb(17, 17, 17) }

local COP_SHIRT = rgb(29, 52, 102)
local COP_PANTS = rgb(11, 16, 32)
local COP_CAP = rgb(10, 15, 30)
local BADGE = rgb(242, 201, 76)

type Outfit = {
	head: Color3,
	torso: Color3,
	arms: Color3,
	legs: Color3,
	height: number,
	width: number,
}

local function pick<T>(rng: Random, list: { T }): T
	return list[rng:NextInteger(1, #list)]
end

-- A decoration part (look notes section 0 flags), not yet placed.
local function deco(name: string, size: Vector3, color: Color3, material: Enum.Material): Part
	local p = Instance.new("Part")
	p.Name = name
	p.Size = size
	p.Color = color
	p.Material = material
	p.Anchored = false
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.CastShadow = false
	p.Massless = true
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	return p
end

-- Places `part` at `cf` and welds it to `to`.
local function weldOn(model: Model, to: BasePart, part: BasePart, cf: CFrame)
	part.CFrame = cf
	local w = Instance.new("WeldConstraint")
	w.Part0 = to
	w.Part1 = part
	w.Parent = part
	part.Parent = model
end

---------------------------------------------------------------------------
-- R15 from a HumanoidDescription

local function fromDescription(o: Outfit): Model
	local desc = Instance.new("HumanoidDescription")
	desc.HeadColor = o.head
	desc.TorsoColor = o.torso
	desc.LeftArmColor = o.arms
	desc.RightArmColor = o.arms
	desc.LeftLegColor = o.legs
	desc.RightLegColor = o.legs
	desc.HeightScale = o.height
	desc.WidthScale = o.width
	local model = Players:CreateHumanoidModelFromDescription(desc, Enum.HumanoidRigType.R15)
	-- an Animate script, if the rig came with one, does nothing on a server NPC
	local animate = model:FindFirstChild("Animate")
	if animate then
		animate:Destroy()
	end
	return model
end

---------------------------------------------------------------------------
-- Fallback block rig (R6 layout)

local function block(model: Model, name: string, size: Vector3, color: Color3): Part
	local p = Instance.new("Part")
	p.Name = name
	p.Size = size
	p.Color = color
	p.Material = Enum.Material.SmoothPlastic
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Parent = model
	return p
end

local function motor(name: string, p0: BasePart, p1: BasePart, c0: CFrame, c1: CFrame)
	local m = Instance.new("Motor6D")
	m.Name = name
	m.Part0 = p0
	m.Part1 = p1
	m.C0 = c0
	m.C1 = c1
	m.Parent = p0
end

local function blockRig(o: Outfit): Model
	local s = o.height
	local w = o.width
	local model = Instance.new("Model")
	local root = block(model, "HumanoidRootPart", Vector3.new(2 * w, 2 * s, 1), o.torso)
	root.Transparency = 1
	root.CanCollide = false
	local torso = block(model, "Torso", Vector3.new(2 * w, 2 * s, 1), o.torso)
	local head = block(model, "Head", Vector3.new(1.2, 1.2, 1.2), o.head)
	local la = block(model, "Left Arm", Vector3.new(1, 2 * s, 1), o.arms)
	local ra = block(model, "Right Arm", Vector3.new(1, 2 * s, 1), o.arms)
	local ll = block(model, "Left Leg", Vector3.new(1, 2 * s, 1), o.legs)
	local rl = block(model, "Right Leg", Vector3.new(1, 2 * s, 1), o.legs)
	local ty = s -- half torso height
	motor("RootJoint", root, torso, CFrame.new(), CFrame.new())
	motor("Neck", torso, head, CFrame.new(0, ty, 0), CFrame.new(0, -0.6, 0))
	motor("Left Shoulder", torso, la, CFrame.new(-w - 0.5, ty, 0), CFrame.new(0, s, 0))
	motor("Right Shoulder", torso, ra, CFrame.new(w + 0.5, ty, 0), CFrame.new(0, s, 0))
	motor("Left Hip", torso, ll, CFrame.new(-0.5, -ty, 0), CFrame.new(0, s, 0))
	motor("Right Hip", torso, rl, CFrame.new(0.5, -ty, 0), CFrame.new(0, s, 0))
	local hum = Instance.new("Humanoid")
	hum.RigType = Enum.HumanoidRigType.R6
	hum.Parent = model
	model.PrimaryPart = root
	-- place the rig standing on y = 0
	model:PivotTo(CFrame.new(0, 3 * s, 0))
	return model
end

---------------------------------------------------------------------------

local function build(o: Outfit): Model
	local ok, result = pcall(fromDescription, o)
	if not ok and (o.height > 1 or o.width > 1) then
		-- in case the engine refuses scales above 1: same outfit, scales capped at 1
		local capped = table.clone(o)
		capped.height = math.min(1, o.height)
		capped.width = math.min(1, o.width)
		ok, result = pcall(fromDescription, capped)
	end
	local model: Model
	if ok and result and result:FindFirstChildOfClass("Humanoid") and result:FindFirstChild("Head") then
		model = result
	else
		if not ok then
			warn("[NpcRig] R15 rig failed, using a block rig: " .. tostring(result))
		end
		model = blockRig(o)
	end
	local hum = model:FindFirstChildOfClass("Humanoid") :: Humanoid
	hum.DisplayDistanceType = Enum.HumanoidDisplayDistanceType.None
	hum.HealthDisplayType = Enum.HumanoidHealthDisplayType.AlwaysOff
	hum.BreakJointsOnDeath = true
	-- no auto jumping or seats: walkers only walk
	hum.UseJumpPower = true
	hum.JumpPower = 0
	pcall(function()
		hum:SetStateEnabled(Enum.HumanoidStateType.Seated, false)
		hum:SetStateEnabled(Enum.HumanoidStateType.Climbing, false)
	end)
	if not model.PrimaryPart then
		model.PrimaryPart = model:FindFirstChild("HumanoidRootPart") :: BasePart?
	end
	return model
end

-- 5.1 townsfolk
function NpcRig.townsfolk(rng: Random): Model
	local skin = pick(rng, SKIN)
	local o: Outfit
	if rng:NextNumber() < 1 / 8 then
		local suit = pick(rng, SUIT)
		o = { head = skin, torso = suit, arms = suit, legs = suit, height = 1, width = 1 }
	else
		local shirt = pick(rng, SHIRT)
		o = {
			head = skin,
			torso = shirt,
			arms = if rng:NextNumber() < 0.55 then shirt else skin,
			legs = pick(rng, PANTS),
			height = 1,
			width = 1,
		}
	end
	o.height = rng:NextNumber(0.94, 1.06)
	o.width = rng:NextNumber(0.92, 1.08)
	local model = build(o)
	model.Name = "Townsperson"

	if rng:NextNumber() < 0.8 then
		local head = model:FindFirstChild("Head") :: BasePart
		local hs = head.Size
		local color = pick(rng, HAIR)
		local hair = deco("Hair", Vector3.new(hs.X * 1.06, 0.4, hs.Z * 1.06), color, Enum.Material.SmoothPlastic)
		weldOn(model, head, hair, head.CFrame * CFrame.new(0, hs.Y * 0.5 - 0.1, 0.04))
		if rng:NextNumber() < 0.25 then
			local back = deco("LongHair", Vector3.new(hs.X * 1.0, hs.Y * 0.8, 0.3), color, Enum.Material.SmoothPlastic)
			-- the back of the head is +Z (the face looks along -Z)
			weldOn(model, head, back, head.CFrame * CFrame.new(0, hs.Y * 0.05, hs.Z * 0.5 + 0.12))
		end
	end
	return model
end

-- 5.2 cop on foot
function NpcRig.cop(rng: Random): Model
	local o: Outfit = {
		head = pick(rng, SKIN),
		torso = COP_SHIRT,
		arms = COP_SHIRT,
		legs = COP_PANTS,
		height = rng:NextNumber(1.0, 1.06),
		width = 1.06,
	}
	local model = build(o)
	model.Name = "Cop"
	model:SetAttribute("Cop", true)

	local head = model:FindFirstChild("Head") :: BasePart
	local hs = head.Size
	local crown = deco("Cap", Vector3.new(hs.X * 1.1, 0.45, hs.Z * 1.1), COP_CAP, Enum.Material.SmoothPlastic)
	weldOn(model, head, crown, head.CFrame * CFrame.new(0, hs.Y * 0.5, 0))
	local brim = deco("Brim", Vector3.new(hs.X * 1.0, 0.1, 0.5), COP_CAP, Enum.Material.SmoothPlastic)
	weldOn(model, head, brim, head.CFrame * CFrame.new(0, hs.Y * 0.5 - 0.15, -hs.Z * 0.6))

	local chest = (model:FindFirstChild("UpperTorso") or model:FindFirstChild("Torso")) :: BasePart?
	if chest then
		local badge = deco("Badge", Vector3.new(0.3, 0.35, 0.06), BADGE, Enum.Material.Metal)
		weldOn(model, chest, badge, chest.CFrame * CFrame.new(-0.35, 0.3, -chest.Size.Z * 0.5 - 0.03))
	end
	return model
end

return NpcRig
