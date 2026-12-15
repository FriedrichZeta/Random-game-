--!strict
-- Builds the primitive-part rigs from Logic/RigData (look notes section 3).
-- Used by the server (enemies, the player kit) and the client (the FX arrow pool).

local RigData = require(script.Parent.Logic.RigData)
local Weapons = require(script.Parent.Logic.Weapons)
local Palette = require(script.Parent.Logic.Palette)

local RigBuilder = {}

local function rgb(c: { number }): Color3
	return Color3.fromRGB(c[1], c[2], c[3])
end

local function v3(t: { number }): Vector3
	return Vector3.new(t[1], t[2], t[3])
end

local function angles(r: { number }): CFrame
	return CFrame.Angles(math.rad(r[1]), math.rad(r[2]), math.rad(r[3]))
end

-- A part's CFrame in its frame: offset, then rotation.
local function local_(p: any): CFrame
	return CFrame.new(v3(p.offset)) * angles(p.rot)
end

function RigBuilder.makePart(p: any): BasePart
	local part: BasePart
	if p.shape == "Wedge" then
		part = Instance.new("WedgePart")
	else
		local pp = Instance.new("Part")
		if p.shape == "Cyl" then
			pp.Shape = Enum.PartType.Cylinder
		elseif p.shape == "Ball" then
			pp.Shape = Enum.PartType.Ball
		end
		part = pp
	end
	part.Name = p.name
	part.Size = v3(p.size)
	part.Color = rgb(p.color)
	part.Material = (Enum.Material :: any)[p.material]
	part.Transparency = p.transparency or 0
	part.CanCollide = false
	part.CanQuery = false
	part.CanTouch = false
	part.CastShadow = false
	part.Massless = true
	part.Anchored = false
	part.TopSurface = Enum.SurfaceType.Smooth
	part.BottomSurface = Enum.SurfaceType.Smooth
	return part
end

-- A rigid Weld holding b where it is now relative to a. A Weld with an explicit C0 keeps that offset however
-- and whenever the parts reach the workspace (a WeldConstraint records it when it first becomes active).
local function weld(a: BasePart, b: BasePart)
	local w = Instance.new("Weld")
	w.Part0 = a
	w.Part1 = b
	w.C0 = a.CFrame:Inverse() * b.CFrame
	w.Parent = b
end

-- Enemy rig: a Model with a Humanoid, an unanchored HRP and Motor6Ds; every part is placed at its rest
-- pose relative to `at` (the HRP CFrame) before the welds are made.
-- `kind` is an enemy kind: a base rig (Grunt, Archer) or a variant of one (RigData.VARIANTS). The model is
-- named after the base rig, which is what the animator and the effects go by; Kind says which enemy it is.
function RigBuilder.enemy(kind: string, at: CFrame): Model
	local data = RigData.forKind(kind)
	local model = Instance.new("Model")
	model.Name = data.kind
	model:SetAttribute("Kind", kind)
	kind = data.kind
	model.ModelStreamingMode = Enum.ModelStreamingMode.Atomic
	local parts: { [string]: BasePart } = {}
	local rest: { [string]: CFrame } = {}

	local frameAngles = if kind == "Grunt" then angles(data.clubAngles) else angles(data.bowAngles)
	local frameHand = if kind == "Grunt" then "RightHand" else "LeftHand"

	-- body parts first (no frame), then the framed ones (club, bow) off their hand
	for _, p in data.parts do
		if p.frame == nil then
			local part = RigBuilder.makePart(p)
			rest[p.name] = CFrame.new(v3(p.offset)) * angles(p.rot)
			part.CFrame = at * rest[p.name]
			parts[p.name] = part
		end
	end
	for _, p in data.parts do
		if p.frame then
			local part = RigBuilder.makePart(p)
			rest[p.name] = rest[frameHand] * frameAngles * local_(p)
			part.CFrame = at * rest[p.name]
			parts[p.name] = part
		end
	end

	-- the low-poly shadow rule (4.2): the torso and the legs cast shadows, every other part stays off
	for _, name in { "Torso", "RightLeg", "LeftLeg" } do
		local p = parts[name]
		if p then
			p.CastShadow = true
		end
	end

	local hrp = parts.HumanoidRootPart
	hrp.Massless = false
	hrp.CanCollide = true
	hrp.CanQuery = true
	hrp.Transparency = 1
	model.PrimaryPart = hrp

	for _, part in parts do
		part.Parent = model
	end

	for _, j in data.joints do
		local m = Instance.new("Motor6D")
		m.Name = j.name
		m.Part0 = parts[j.part0]
		m.Part1 = parts[j.part1]
		m.C0 = CFrame.new(v3(j.c0))
		m.C1 = CFrame.new(v3(j.c1))
		m.Parent = parts[j.part0]
	end

	for _, p in data.parts do
		if p.weld then
			local part = parts[p.name]
			local to = parts[p.weld]
			if p.posed then
				-- a Weld whose C0 the client changes every frame (string and nocked arrow)
				local w = Instance.new("Weld")
				w.Name = p.name .. "Weld"
				w.Part0 = parts[frameHand]
				w.Part1 = part
				w.C0 = rest[frameHand]:Inverse() * rest[p.name]
				w.Parent = part
			else
				weld(to, part)
			end
		end
	end
	local hum = Instance.new("Humanoid")
	hum.RigType = Enum.HumanoidRigType.R15
	hum.HipHeight = data.hipHeight
	hum.DisplayDistanceType = Enum.HumanoidDisplayDistanceType.None
	hum.HealthDisplayType = Enum.HumanoidHealthDisplayType.AlwaysOff
	hum.RequiresNeck = false
	hum.BreakJointsOnDeath = false
	hum.MaxHealth = math.huge
	hum.Health = math.huge
	hum.Parent = model

	local animator = Instance.new("Animator")
	animator.Parent = hum
	return model
end

-- The FX arrow (3.7): an anchored Model whose PrimaryPart is the shaft; the arrow flies along its -Z.
function RigBuilder.arrow(): Model
	local model = Instance.new("Model")
	model.Name = "Arrow"
	local shaft
	for _, p in RigData.Arrow do
		local part = RigBuilder.makePart(p)
		part.Anchored = true
		part.CFrame = local_(p)
		part.Parent = model
		if p.name == "Shaft" then
			shaft = part
		end
	end
	model.PrimaryPart = shaft
	-- the shaft is a Cylinder turned 90 degrees about Y; the model's pivot faces -Z
	model.WorldPivot = CFrame.new()
	return model
end

-- The player's kit (3.1 to 3.4), welded to an R15 character, replacing any Kit already there. Missing body
-- parts are skipped (an R6 avatar gets the weapon in its right arm and no belt, shield or armour).
function RigBuilder.kit(character: Model, weaponId: string?)
	local kit = RigData.Kit
	local old = character:FindFirstChild("Kit")
	if old then
		old:Destroy()
	end
	local folder = Instance.new("Folder")
	folder.Name = "Kit"

	local function part(name: string): BasePart?
		local p = character:FindFirstChild(name)
		return if p and p:IsA("BasePart") then p else nil
	end

	local function add(p: any, frameCF: CFrame, anchor: BasePart)
		local made = RigBuilder.makePart(p)
		made.CFrame = frameCF * local_(p)
		weld(anchor, made)
		made.Parent = folder
	end

	RigBuilder.weapon(character, weaponId or Weapons.DEFAULT, folder)

	local lower = part("LowerTorso")
	if lower then
		local sf = kit.scabbardFrame
		local scab = lower.CFrame * CFrame.new(v3(sf.offset)) * CFrame.Angles(math.rad(sf.rx), 0, math.rad(sf.rz))
		for _, p in kit.belt do
			add(p, if p.frame == "Scabbard" then scab else lower.CFrame, lower)
		end
	end

	local upper = part("UpperTorso")
	if upper then
		local shield = upper.CFrame * CFrame.new(v3(kit.shieldOffset))
		for _, p in kit.shield do
			add(p, if p.frame == "Shield" then shield else upper.CFrame, upper)
		end
	end

	for _, p in kit.armour do
		local anchor = part(p.frame)
		if anchor then
			add(p, anchor.CFrame, anchor)
		end
	end

	folder.Parent = character
	return folder
end

-- Where a held weapon sits: the R15 RightHand, or the bottom of an R6 "Right Arm" (the arm is 2 studs long,
-- the hand is its lower end). Returns the part to weld to and the hand's frame.
function RigBuilder.handFrame(character: Model): (BasePart?, CFrame?)
	local hand = character:FindFirstChild("RightHand")
	if hand and hand:IsA("BasePart") then
		return hand, hand.CFrame
	end
	local arm = character:FindFirstChild("Right Arm")
	if arm and arm:IsA("BasePart") then
		return arm, arm.CFrame * CFrame.new(0, -0.85, 0)
	end
	return nil, nil
end

-- The held weapon (weapons note), in a Folder "Weapon" inside the Kit, replacing the one there. The blade
-- (handle -Z) follows the hand's -Y, the way a held Tool points. The held part is named SwordHandle and
-- carries the TrailBase and TrailTip attachments for every weapon.
function RigBuilder.weapon(character: Model, id: string, kitFolder: Instance?): Folder?
	local kit = kitFolder or character:FindFirstChild("Kit")
	local hand, handCF = RigBuilder.handFrame(character)
	if not kit or not hand or not handCF then
		return nil
	end
	local old = kit:FindFirstChild("Weapon")
	if old then
		old:Destroy()
	end
	local w = Weapons.get(id) or Weapons.LIST[Weapons.DEFAULT]
	local parts = w.parts or RigData.Kit.sword
	local grip = w.grip or RigData.Kit.grip
	local folder = Instance.new("Folder")
	folder.Name = "Weapon"
	folder:SetAttribute("WeaponId", w.id)
	local handle = handCF * CFrame.Angles(math.rad(-90), 0, 0) * CFrame.new(v3(grip)):Inverse()
	local handlePart
	for _, p in parts do
		local made = RigBuilder.makePart(p)
		made.CFrame = handle * local_(p)
		made.Parent = folder
		if p.name == "Handle" then
			handlePart = made
			weld(hand, made)
		end
	end
	for _, made in folder:GetChildren() do
		if made ~= handlePart and made:IsA("BasePart") then
			weld(handlePart, made)
		end
	end
	-- trail attachments in the handle's frame; Handle is a Cylinder turned 90 about Y, so undo that
	local undo = angles({ 0, 90, 0 }):Inverse()
	local base = Instance.new("Attachment")
	base.Name = "TrailBase"
	base.CFrame = undo * CFrame.new(v3(w.trailBase or RigData.Kit.trailBase))
	base.Parent = handlePart
	local tip = Instance.new("Attachment")
	tip.Name = "TrailTip"
	tip.CFrame = undo * CFrame.new(v3(w.trailTip or RigData.Kit.trailTip))
	tip.Parent = handlePart
	handlePart.Name = "SwordHandle"
	folder.Parent = kit
	return folder
end

-- A townsperson (world note, "People"): an R15 rig from NpcRig.build with a Humanoid, its HumanoidRootPart
-- anchored (it blocks players), every body part on its R15 Motor6D (clients pose them: idles, looking at you),
-- clothing, hair and props welded on, and a name tag. `at` is the feet, facing -Z.
function RigBuilder.npc(id: string, name: string, title: string, parts: { any }, at: CFrame, build: number?): Model
	local s = build or 1
	local model = Instance.new("Model")
	model.Name = id
	model.ModelStreamingMode = Enum.ModelStreamingMode.Atomic
	local hrp = Instance.new("Part")
	hrp.Name = "HumanoidRootPart"
	hrp.Size = Vector3.new(2, 2, 1) * s
	hrp.Transparency = 1
	hrp.Anchored = true
	hrp.CanCollide = true
	hrp.CanQuery = true
	hrp.CanTouch = false
	hrp.CastShadow = false
	hrp.CFrame = at * CFrame.new(0, 3 * s, 0)
	hrp.Parent = model
	model.PrimaryPart = hrp
	local byName: { [string]: BasePart } = { HumanoidRootPart = hrp }
	for _, p in parts do
		local part = RigBuilder.makePart(p)
		part.CFrame = at * local_(p)
		part.CastShadow = p.joint ~= nil -- the body casts shadows, the small bits don't
		part.Parent = model
		byName[p.name] = part
	end
	for _, p in parts do
		local part = byName[p.name]
		if p.joint then
			local p0 = byName[p.joint.parent]
			local pivot = at * CFrame.new(v3(p.joint.pivot))
			local m = Instance.new("Motor6D")
			m.Name = p.joint.name
			m.Part0 = p0
			m.Part1 = part
			m.C0 = p0.CFrame:Inverse() * pivot
			m.C1 = part.CFrame:Inverse() * pivot
			m.Parent = part
		elseif p.on then
			weld(byName[p.on], part)
		end
	end
	local hum = Instance.new("Humanoid")
	hum.RigType = Enum.HumanoidRigType.R15
	hum.HipHeight = 2 * s
	hum.DisplayName = name
	hum.DisplayDistanceType = Enum.HumanoidDisplayDistanceType.None
	hum.HealthDisplayType = Enum.HumanoidHealthDisplayType.AlwaysOff
	hum.BreakJointsOnDeath = false
	hum.RequiresNeck = false
	hum.Parent = model

	-- the name tag
	local tag = Instance.new("BillboardGui")
	tag.Name = "NameTag"
	tag.Size = UDim2.fromOffset(220, 52)
	tag.StudsOffsetWorldSpace = Vector3.new(0, 1.9 * s, 0)
	tag.MaxDistance = 70
	tag.LightInfluence = 0
	local nameLabel = Instance.new("TextLabel")
	nameLabel.Name = "Name"
	nameLabel.BackgroundTransparency = 1
	nameLabel.Size = UDim2.new(1, 0, 0, 28)
	nameLabel.Font = Enum.Font.FredokaOne
	nameLabel.TextSize = 22
	nameLabel.TextColor3 = rgb(Palette.C.GOLD)
	nameLabel.TextStrokeTransparency = 0.35
	nameLabel.Text = name
	nameLabel.Parent = tag
	local titleLabel = Instance.new("TextLabel")
	titleLabel.Name = "Title"
	titleLabel.BackgroundTransparency = 1
	titleLabel.Position = UDim2.fromOffset(0, 27)
	titleLabel.Size = UDim2.new(1, 0, 0, 20)
	titleLabel.Font = Enum.Font.GothamMedium
	titleLabel.TextSize = 16
	titleLabel.TextColor3 = rgb(Palette.C.CLOTH_CREAM)
	titleLabel.TextStrokeTransparency = 0.5
	titleLabel.Text = title
	titleLabel.Parent = tag
	tag.Adornee = byName.Head
	tag.Parent = byName.Head
	return model
end

return RigBuilder
