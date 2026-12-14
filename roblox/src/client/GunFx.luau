--!strict
-- Gun shot effects and sounds on the client (gun polish notes 2, 3.6 and 4).
--
--   GunFx.ownShot(tool, gunId, muzzlePos, endPos, result?)  our shot: flash, streak,
--       impact, 2D sound, camera kick, hand kick, casing.
--   GunFx.otherShot(gunId, from, to, normal?, hit?)  someone else's shot (or a
--       cop's): flash, streak, impact and 3D sound, each under its cap per second.
--   GunFx.emptyClick()  GunFx.hitTick(isHead)
--
-- Everything is pooled in the local folder workspace.GunFx and workspace.Terrain,
-- except bullet holes (max 30) and casings (max 8). Reload sounds follow each held
-- tool's "Reloading" attribute (ours 2D, others' 3D at their Handle).

local Debris = game:GetService("Debris")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local SoundService = game:GetService("SoundService")
local TweenService = game:GetService("TweenService")
local ContentProvider = game:GetService("ContentProvider")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Guns = require(Shared:WaitForChild("Guns"))
local SoundIds = require(Shared:WaitForChild("SoundIds")) :: { [string]: string }
local FxMath = require(Shared:WaitForChild("Logic"):WaitForChild("FxMath"))

local player = Players.LocalPlayer
local rad = math.rad
local terrain = workspace.Terrain

local GunFx = {}

local function U(a: number, b: number): number
	return a + math.random() * (b - a)
end

local function camPos(): Vector3
	local cam = workspace.CurrentCamera
	return if cam then cam.CFrame.Position else Vector3.zero
end

local function gunOf(gunId: string)
	return Guns[gunId] or Guns.pistol
end

local fxFolder = workspace:FindFirstChild("GunFx") or Instance.new("Folder")
fxFolder.Name = "GunFx"
fxFolder.Parent = workspace

local function decoPart(name: string, color: Color3, material: Enum.Material): Part
	local p = Instance.new("Part")
	p.Name = name
	p.Anchored = true
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.CastShadow = false
	p.Color = color
	p.Material = material
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	return p
end

---------------------------------------------------------------------------
-- Caps (notes 4)

local caps = {
	otherFlash = FxMath.newCap(12),
	emits = FxMath.newCap(20),
	impactSound = FxMath.newCap(6),
	otherSound = FxMath.newCap(10),
	holes = FxMath.newCap(10),
}

---------------------------------------------------------------------------
-- 2.1 Muzzle flash rigs: 1 for us, 4 for everyone else, used in turn

type Rig = { core: Part, a: Part, b: Part, light: PointLight, token: number, lit: boolean }

local othersLit = 0

local function makeRig(): Rig
	local core = decoPart("FlashCore", Color3.fromRGB(255, 240, 200), Enum.Material.Neon)
	core.Shape = Enum.PartType.Ball
	core.Transparency = 1
	local a = decoPart("FlashA", Color3.fromRGB(255, 180, 80), Enum.Material.Neon)
	a.Transparency = 1
	local b = a:Clone()
	b.Name = "FlashB"
	local light = Instance.new("PointLight")
	light.Color = Color3.fromRGB(255, 190, 110)
	light.Shadows = false
	light.Enabled = false
	light.Parent = core
	core.Parent = fxFolder
	a.Parent = fxFolder
	b.Parent = fxFolder
	return { core = core, a = a, b = b, light = light, token = 0, lit = false }
end

local ownRig = makeRig()
local otherRigs = { makeRig(), makeRig(), makeRig(), makeRig() }
local nextOtherRig = 1

local function hideRig(rig: Rig, isOther: boolean)
	rig.core.Transparency = 1
	rig.a.Transparency = 1
	rig.b.Transparency = 1
	rig.light.Enabled = false
	if rig.lit and isOther then
		othersLit -= 1
	end
	rig.lit = false
end

local function showFlash(rig: Rig, gunId: string, muzzlePos: Vector3, endPos: Vector3, withLight: boolean, isOther: boolean)
	if (endPos - muzzlePos).Magnitude < 0.01 then
		return
	end
	local fx = gunOf(gunId).fx
	if rig.lit then
		hideRig(rig, isOther) -- reused while still showing: give its light slot back
	end
	local s = 0.8 + math.random() * 0.35
	local roll = math.random() * math.pi / 2
	local base = CFrame.lookAt(muzzlePos, endPos) * CFrame.Angles(0, 0, roll)
	local len = fx.flashLen * s
	rig.core.Size = Vector3.one * fx.flashCore
	rig.core.CFrame = base
	rig.a.Size = Vector3.new(0.04, fx.flashH * s, len)
	rig.a.CFrame = base * CFrame.new(0, 0, -len / 2)
	rig.b.Size = rig.a.Size
	rig.b.CFrame = base * CFrame.Angles(0, 0, math.pi / 2) * CFrame.new(0, 0, -len / 2)
	rig.core.Transparency = 0
	rig.a.Transparency = 0.15
	rig.b.Transparency = 0.15
	if withLight then
		rig.light.Range = fx.lightRange
		rig.light.Brightness = fx.lightBrightness
		rig.light.Enabled = true
		rig.lit = true
		if isOther then
			othersLit += 1
		end
	end
	rig.token += 1
	local mine = rig.token
	task.delay(fx.flashLife, function()
		if rig.token == mine then
			hideRig(rig, isOther)
		end
	end)
end

---------------------------------------------------------------------------
-- 2.2 Tracer streaks: a pool of 24 Beams between Attachments in Terrain

type Tracer = {
	beam: Beam,
	tail: Attachment,
	head: Attachment,
	active: boolean,
	from: Vector3,
	dir: Vector3,
	d: number,
	L: number,
	speed: number,
	t0: number,
}

local TRACER_COLOR = ColorSequence.new(Color3.fromRGB(255, 200, 120), Color3.fromRGB(255, 246, 220))
local TRACER_ALPHA = NumberSequence.new({
	NumberSequenceKeypoint.new(0, 1),
	NumberSequenceKeypoint.new(0.35, 0.55),
	NumberSequenceKeypoint.new(1, 0.05),
})

local tracers: { Tracer } = {}
for _ = 1, 24 do
	local tail = Instance.new("Attachment")
	tail.Name = "TracerTail"
	tail.Parent = terrain
	local head = Instance.new("Attachment")
	head.Name = "TracerHead"
	head.Parent = terrain
	local beam = Instance.new("Beam")
	beam.Attachment0 = tail
	beam.Attachment1 = head
	beam.Texture = ""
	beam.Color = TRACER_COLOR
	beam.Transparency = TRACER_ALPHA
	beam.Width0 = 0.02
	beam.Width1 = 0.08
	beam.FaceCamera = true
	beam.LightEmission = 1
	beam.LightInfluence = 0
	beam.Segments = 4 -- enough samples for the 0.35 transparency keypoint to show
	beam.CurveSize0 = 0
	beam.CurveSize1 = 0
	beam.Enabled = false
	beam.Parent = terrain
	table.insert(tracers, {
		beam = beam,
		tail = tail,
		head = head,
		active = false,
		from = Vector3.zero,
		dir = Vector3.zero,
		d = 0,
		L = 0,
		speed = 0,
		t0 = 0,
	})
end

local function updateTracer(tr: Tracer, now: number)
	local headDist, tailDist, done = FxMath.streak(tr.d, tr.L, now - tr.t0, tr.speed)
	if done then
		tr.active = false
		tr.beam.Enabled = false
		return
	end
	tr.head.WorldPosition = tr.from + tr.dir * headDist
	tr.tail.WorldPosition = tr.from + tr.dir * tailDist
end

local function fireTracer(gunId: string, from: Vector3, to: Vector3)
	local d = (to - from).Magnitude
	if d < 0.5 then
		return
	end
	local pick: Tracer? = nil
	for _, tr in tracers do
		if not tr.active then
			pick = tr
			break
		end
		if pick == nil or tr.t0 < pick.t0 then
			pick = tr
		end
	end
	local tr = pick :: Tracer
	local fx = gunOf(gunId).fx
	tr.from = from
	tr.dir = (to - from).Unit
	tr.d = d
	tr.L = fx.streakLen
	tr.speed = fx.streakSpeed
	tr.t0 = os.clock()
	tr.beam.Width1 = fx.tracerWidth1
	tr.active = true
	updateTracer(tr, tr.t0) -- a full streak on the first frame
	tr.beam.Enabled = true
end

RunService.RenderStepped:Connect(function()
	local now = os.clock()
	for _, tr in tracers do
		if tr.active then
			updateTracer(tr, now)
		end
	end
end)

---------------------------------------------------------------------------
-- 3.6 Sounds

local group = SoundService:FindFirstChild("Guns") :: SoundGroup?
if not group then
	local g = Instance.new("SoundGroup")
	g.Name = "Guns"
	g.Volume = 1
	g.Parent = SoundService
	group = g
end
local gunsGroup = group :: SoundGroup

local preload: { Instance } = {}

-- nil when the id is empty (not uploaded yet): callers skip the sound
local function makeSound(key: string, volume: number, parent: Instance, noPreload: boolean?): Sound?
	local id = SoundIds[key]
	if not id or id == "" then
		return nil
	end
	local s = Instance.new("Sound")
	s.Name = key
	s.SoundId = id
	s.Volume = volume
	s.SoundGroup = gunsGroup
	s.Parent = parent
	if not noPreload then
		table.insert(preload, s) -- startup sounds only; per-reload ones are short-lived
	end
	return s
end

local function make3D(key: string, volume: number, minD: number, maxD: number): (Sound?, Attachment)
	local at = Instance.new("Attachment")
	at.Name = "GunSound"
	at.Parent = terrain
	local s = makeSound(key, volume, at)
	if s then
		s.RollOffMode = Enum.RollOffMode.InverseTapered
		s.RollOffMinDistance = minD
		s.RollOffMaxDistance = maxD
	end
	return s, at
end

-- our own shots: 2 pistol voices and 4 rifle voices, used in turn
local ownVoices: { [string]: { Sound } } = {}
local ownNext: { [string]: number } = {}
for id, gun in Guns do
	local list = {}
	for _ = 1, gun.fx.shotVoices do
		local s = makeSound(gun.fx.shotSound, gun.fx.shotVolume, SoundService)
		if s then
			table.insert(list, s)
		end
	end
	ownVoices[id] = list
	ownNext[id] = 1
end

-- other players' shots: a shared pool of 8 3D voices
type Voice = { sound: Sound, at: Attachment }
local function pool3D(key: string, n: number, volume: number, minD: number, maxD: number): { Voice }
	local list: { Voice } = {}
	for _ = 1, n do
		local s, at = make3D(key, volume, minD, maxD)
		if s then
			table.insert(list, { sound = s, at = at })
		else
			at:Destroy()
		end
	end
	return list
end
local otherShots = pool3D("pistolShot", 8, 1.0, 8, 300)
local otherShotNext = 1
local impactVoices = pool3D("impactConcrete", 4, 0.6, 4, 70)
local impactNext = 1

local emptySound = makeSound("emptyClick", 0.6, SoundService)
local hitVoices = { makeSound("hitTick", 0.5, SoundService), makeSound("hitTick", 0.5, SoundService) }
local headVoices = { makeSound("hitHead", 0.5, SoundService), makeSound("hitHead", 0.5, SoundService) }
local hitNext = 1
local ownReload: { [string]: Sound? } = {
	pistol = makeSound("reloadPistol", 0.55, SoundService),
	rifle = makeSound("reloadRifle", 0.55, SoundService),
}

task.spawn(function()
	pcall(function()
		ContentProvider:PreloadAsync(preload)
	end)
end)

local function playOwnShot(gunId: string)
	local list = ownVoices[gunId]
	if not list or #list == 0 then
		return
	end
	local fx = gunOf(gunId).fx
	local i = ownNext[gunId]
	ownNext[gunId] = i % #list + 1
	local s = list[i]
	s.PlaybackSpeed = U(fx.speedLo, fx.speedHi)
	s.TimePosition = 0
	s:Play()
end

local function playOtherShot(gunId: string, from: Vector3)
	if #otherShots == 0 or not FxMath.take(caps.otherSound, os.clock()) then
		return
	end
	local fx = gunOf(gunId).fx
	local v = otherShots[otherShotNext]
	otherShotNext = otherShotNext % #otherShots + 1
	local id = SoundIds[fx.shotSound]
	if not id or id == "" then
		return
	end
	v.sound:Stop()
	v.sound.SoundId = id
	v.sound.RollOffMaxDistance = fx.maxDistance
	local speed = U(fx.speedLo, fx.speedHi)
	if (from - camPos()).Magnitude > 150 then
		speed *= 0.9 -- distant shots sound duller
	end
	v.sound.PlaybackSpeed = speed
	v.at.WorldPosition = from
	v.sound:Play()
end

local function playImpactSound(pos: Vector3)
	if #impactVoices == 0 or (pos - camPos()).Magnitude > 80 then
		return
	end
	if not FxMath.take(caps.impactSound, os.clock()) then
		return
	end
	local v = impactVoices[impactNext]
	impactNext = impactNext % #impactVoices + 1
	v.sound:Stop()
	v.sound.PlaybackSpeed = U(0.88, 1.12)
	v.at.WorldPosition = pos
	v.sound:Play()
end

function GunFx.emptyClick()
	if emptySound then
		emptySound.PlaybackSpeed = U(0.95, 1.05)
		emptySound:Play()
	end
end

function GunFx.hitTick(isHead: boolean)
	local list = if isHead then headVoices else hitVoices
	local s = list[hitNext]
	hitNext = hitNext % 2 + 1
	if s then
		s.PlaybackSpeed = U(0.97, 1.03)
		s.TimePosition = 0
		s:Play()
	end
end

---------------------------------------------------------------------------
-- 2.3 Impacts: one Attachment with three emitters, moved and :Emit()ted

local impactFx = Instance.new("Attachment")
impactFx.Name = "ImpactFx"
impactFx.Parent = terrain

local function range(a: number, b: number): NumberRange
	return NumberRange.new(a, b)
end

local function emitter(name: string, texture: string): ParticleEmitter
	local e = Instance.new("ParticleEmitter")
	e.Name = name
	e.Texture = texture
	e.Enabled = false
	e.Rate = 0
	e.LockedToPart = false
	e.EmissionDirection = Enum.NormalId.Top
	e.Parent = impactFx
	return e
end

local SPARKS_TEX = "rbxasset://textures/particles/sparkles_main.dds"
local SMOKE_TEX = "rbxasset://textures/particles/smoke_main.dds"

local sparks = emitter("Sparks", SPARKS_TEX)
sparks.Color = ColorSequence.new(Color3.fromRGB(255, 236, 180), Color3.fromRGB(255, 150, 60))
sparks.LightEmission = 1
sparks.LightInfluence = 0
sparks.Size = NumberSequence.new(0.14, 0)
sparks.Transparency = NumberSequence.new(0, 0.3)
sparks.Lifetime = range(0.12, 0.28)
sparks.Speed = range(14, 28)
sparks.SpreadAngle = Vector2.new(40, 40)
sparks.Acceleration = Vector3.new(0, -50, 0)
sparks.Drag = 5
sparks.Orientation = Enum.ParticleOrientation.VelocityParallel
sparks.Rotation = range(0, 0)
sparks.RotSpeed = range(0, 0)

-- Dust takes the hit surface's colour. Colour is an emitter property, so changing it
-- recolours particles already in the air: 4 dust emitters, reusing one that already
-- has the colour, otherwise the one used longest ago.
local function makeDust(i: number): ParticleEmitter
	local dust = emitter("Dust" .. i, SMOKE_TEX)
	dust.LightEmission = 0
	dust.LightInfluence = 1
	dust.Size = NumberSequence.new(0.3, 1.1)
	dust.Transparency = NumberSequence.new(0.55, 1)
	dust.Lifetime = range(0.35, 0.6)
	dust.Speed = range(2, 5)
	dust.SpreadAngle = Vector2.new(25, 25)
	dust.Acceleration = Vector3.new(0, 1.5, 0)
	dust.Drag = 3
	dust.Orientation = Enum.ParticleOrientation.FacingCamera
	dust.Rotation = range(0, 360)
	dust.RotSpeed = range(-60, 60)
	return dust
end
type DustSlot = { e: ParticleEmitter, key: string, used: number }
local dustSlots: { DustSlot } = {}
for i = 1, 4 do
	table.insert(dustSlots, { e = makeDust(i), key = "", used = 0 })
end

local function dustFor(c: Color3): ParticleEmitter
	local key = string.format("%d,%d,%d", math.floor(c.R * 32), math.floor(c.G * 32), math.floor(c.B * 32)) -- close is close enough
	local oldest = dustSlots[1]
	for _, slot in dustSlots do
		if slot.key == key then
			slot.used = os.clock()
			return slot.e
		end
		if slot.used < oldest.used then
			oldest = slot
		end
	end
	oldest.key = key
	oldest.used = os.clock()
	oldest.e.Color = ColorSequence.new(c)
	return oldest.e
end

local puff = emitter("Puff", SMOKE_TEX)
puff.Color = ColorSequence.new(Color3.fromRGB(110, 18, 18))
puff.LightEmission = 0
puff.LightInfluence = 1
puff.Size = NumberSequence.new(0.25, 0.6)
puff.Transparency = NumberSequence.new(0.3, 1)
puff.Lifetime = range(0.18, 0.3)
puff.Speed = range(3, 6)
puff.SpreadAngle = Vector2.new(30, 30)
puff.Acceleration = Vector3.new(0, -4, 0)
puff.Drag = 4
puff.Orientation = Enum.ParticleOrientation.FacingCamera
puff.Rotation = range(0, 360)
puff.RotSpeed = range(0, 0)

local EMITTERS: { [string]: ParticleEmitter } = { Sparks = sparks, Dust = dustSlots[1].e, Puff = puff }
local DUST_GREY = Color3.fromRGB(150, 140, 125)

-- The Model with a Humanoid that `inst` is part of, if any.
local function inHumanoid(inst: Instance): boolean
	local node: Instance? = inst.Parent
	while node and node ~= workspace do
		if node:IsA("Model") and node:FindFirstChildOfClass("Humanoid") then
			return true
		end
		node = node.Parent
	end
	return false
end

-- 2.4 Bullet holes: at most 30 alive (oldest first out), 10 new a second, 8 s each
local holes: { Part } = {}

local function removeHole(p: Part)
	local i = table.find(holes, p)
	if i then
		table.remove(holes, i)
	end
	p:Destroy()
end

local function bulletHole(pos: Vector3, normal: Vector3)
	if not FxMath.take(caps.holes, os.clock()) then
		return
	end
	if #holes >= 30 then
		removeHole(holes[1])
	end
	local s = U(0.13, 0.17)
	local p = decoPart("BulletHole", Color3.fromRGB(22, 20, 18), Enum.Material.SmoothPlastic)
	p.Shape = Enum.PartType.Cylinder
	p.Size = Vector3.new(0.02, s, s)
	p.CFrame = CFrame.lookAt(pos + normal * 0.012, pos + normal * 2) * CFrame.Angles(0, rad(90), 0)
	p.Parent = fxFolder
	table.insert(holes, p)
	task.delay(6.5, function()
		if p.Parent then
			TweenService:Create(p, TweenInfo.new(1.5), { Transparency = 1 }):Play()
		end
	end)
	task.delay(8, function()
		if p.Parent then
			removeHole(p)
		end
	end)
end

-- `material` comes from our own RaycastResult (Terrain needs it); for other
-- players' shots it is read from the hit part.
local function impact(pos: Vector3, normal: Vector3, hit: Instance?, material: Enum.Material?)
	local isTerrain = hit ~= nil and hit:IsA("Terrain")
	local part = if hit and hit:IsA("BasePart") and not isTerrain then hit else nil
	local isBody = part ~= nil and inHumanoid(part)
	local mat = material or (if part then part.Material else nil)
	local kind = FxMath.impactKind(isBody, if mat then mat.Name else nil)

	local now = os.clock()
	impactFx.WorldCFrame = CFrame.lookAt(pos, pos + normal) * CFrame.Angles(-math.pi / 2, 0, 0)
	local dust = EMITTERS.Dust
	if kind == "soft" or kind == "hard" then
		dust = dustFor((if part then part.Color else DUST_GREY):Lerp(DUST_GREY, 0.6))
	end
	for _, e in FxMath.IMPACT_EMITS[kind] do
		if FxMath.take(caps.emits, now) then
			local em = if e[1] == "Dust" then dust else EMITTERS[e[1]]
			em:Emit(e[2])
		end
	end

	if kind ~= "puff" then
		if isTerrain or (part and part.Anchored) then
			bulletHole(pos, normal)
		end
		playImpactSound(pos)
	end
end

---------------------------------------------------------------------------
-- 2.5 Shell casings (ours only, max 8)

local casings: { BasePart } = {}

local function casing(tool: Tool, gunId: string)
	local port = tool:FindFirstChild("EjectionPort")
	local eject = port and port:FindFirstChild("Eject") :: Attachment?
	local char = player.Character
	local root = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not eject or not root then
		return
	end
	for i = #casings, 1, -1 do
		if not casings[i].Parent then
			table.remove(casings, i)
		end
	end
	if #casings >= 8 then
		casings[1]:Destroy()
		table.remove(casings, 1)
	end
	local cf = eject.WorldCFrame
	local p = Instance.new("Part")
	p.Name = "Casing"
	p.Size = Vector3.new(0.05, 0.05, gunOf(gunId).fx.casingLen)
	p.Color = Color3.fromRGB(208, 160, 64)
	p.Material = Enum.Material.Metal
	p.CanCollide = true
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
	p.CFrame = cf
	p.Parent = fxFolder
	-- the gun's right, up and back (the Handle frame; the turned barrel is not used)
	local hcf = (tool:FindFirstChild("Handle") :: BasePart).CFrame
	p.AssemblyLinearVelocity = hcf.RightVector * U(6, 9)
		+ hcf.UpVector * U(6, 9)
		- hcf.LookVector * U(0, 2)
		+ root.AssemblyLinearVelocity
	p.AssemblyAngularVelocity = Vector3.new(U(-25, 25), U(-25, 25), U(-25, 25))
	table.insert(casings, p)
	Debris:AddItem(p, 1.5)
end

---------------------------------------------------------------------------
-- 2.6 Camera recoil and 2.7 hand kick (ours only)

local recoil = FxMath.newRecoil()
local recoilGun = Guns.pistol.fx

RunService:BindToRenderStep("GunRecoil", Enum.RenderPriority.Camera.Value + 1, function(dt: number)
	FxMath.stepRecoil(recoil, dt, recoilGun.rise, recoilGun.tau)
	-- The default camera reads its own CFrame back each frame, so add only the change
	-- since the last frame: the view returns to where the player aimed as it decays.
	local dp, dy = FxMath.takeRecoilDelta(recoil)
	if math.abs(dp) + math.abs(dy) < 1e-6 then
		return
	end
	local cam = workspace.CurrentCamera
	if cam then
		cam.CFrame = cam.CFrame * CFrame.Angles(rad(dp), rad(dy), 0)
	end
end)

local handK = 0
local handGun = Guns.pistol.fx
local gripWeld: Weld? = nil
local baseC0 = CFrame.new()

local function findGrip(): Weld?
	local char = player.Character
	local arm = char and (char:FindFirstChild("RightHand") or char:FindFirstChild("Right Arm"))
	local w = arm and arm:FindFirstChild("RightGrip")
	return if w and w:IsA("Weld") then w else nil
end

local function restoreGrip()
	if gripWeld and gripWeld.Parent then
		gripWeld.C0 = baseC0
	end
	handK = 0
end

RunService.RenderStepped:Connect(function(dt: number)
	if handK <= 0 then
		return
	end
	local w = gripWeld
	if not w or not w.Parent then
		handK = 0
		return
	end
	local e
	handK, e = FxMath.stepHand(handK, dt, handGun.handT)
	if handK <= 0 then
		w.C0 = baseC0
	else
		w.C0 = baseC0 * CFrame.new(0, 0, handGun.handBack * e) * CFrame.Angles(rad(handGun.handUp * e), 0, 0)
	end
end)

local function handKick(gunId: string)
	local w = findGrip()
	if not w then
		return
	end
	if w ~= gripWeld then
		if gripWeld and gripWeld.Parent and handK > 0 then
			gripWeld.C0 = baseC0
		end
		gripWeld = w
		baseC0 = w.C0
		handK = 0
	end
	handGun = gunOf(gunId).fx
	handK = 1
end

---------------------------------------------------------------------------
-- Reload sounds

local reloadPlaying: Sound? = nil

local function stopOwnReload()
	if reloadPlaying then
		reloadPlaying:Stop()
		reloadPlaying = nil
	end
end

-- our held tool: start on Reloading = true, stop on unequip or death
local function watchOwnTool(tool: Tool)
	local gunId = tool:GetAttribute("Gun")
	if type(gunId) ~= "string" then
		return
	end
	local conn = tool:GetAttributeChangedSignal("Reloading"):Connect(function()
		if tool:GetAttribute("Reloading") == true then
			stopOwnReload()
			local s = ownReload[gunId]
			if s then
				s.TimePosition = 0
				s.PlaybackSpeed = 1
				s:Play()
				reloadPlaying = s
			end
		end
	end)
	local unequip
	unequip = tool.AncestryChanged:Connect(function()
		if tool.Parent ~= player.Character then
			conn:Disconnect()
			unequip:Disconnect()
			stopOwnReload()
			restoreGrip()
		end
	end)
end

-- others: one reload Sound per player, at their tool's Handle
local otherReload: { [Player]: Sound } = {}

local function watchOtherTool(other: Player, tool: Tool)
	local gunId = tool:GetAttribute("Gun")
	if type(gunId) ~= "string" then
		return
	end
	local conn = tool:GetAttributeChangedSignal("Reloading"):Connect(function()
		local old = otherReload[other]
		if old then
			old:Destroy()
			otherReload[other] = nil
		end
		local handle = tool:FindFirstChild("Handle")
		if tool:GetAttribute("Reloading") ~= true or not handle then
			return
		end
		local s = makeSound(gunOf(gunId).fx.reloadSound, 0.6, handle, true)
		if s then
			s.RollOffMode = Enum.RollOffMode.InverseTapered
			s.RollOffMinDistance = 4
			s.RollOffMaxDistance = 50
			s:Play()
			otherReload[other] = s
			Debris:AddItem(s, 3)
		end
	end)
	local gone
	gone = tool.AncestryChanged:Connect(function()
		if tool.Parent ~= other.Character then
			conn:Disconnect()
			gone:Disconnect()
			local s = otherReload[other]
			if s then
				s:Destroy()
				otherReload[other] = nil
			end
		end
	end)
end

local function watchCharacter(p: Player, char: Model)
	local function onChild(child: Instance)
		if child:IsA("Tool") then
			if p == player then
				watchOwnTool(child)
			else
				watchOtherTool(p, child)
			end
		end
	end
	char.ChildAdded:Connect(onChild)
	for _, c in char:GetChildren() do
		onChild(c)
	end
	if p == player then
		local hum = char:WaitForChild("Humanoid", 10) :: Humanoid?
		if hum then
			hum.Died:Connect(function()
				stopOwnReload()
			end)
		end
	end
end

local function watchPlayer(p: Player)
	p.CharacterAdded:Connect(function(c)
		watchCharacter(p, c)
	end)
	if p.Character then
		task.spawn(watchCharacter, p, p.Character)
	end
end
Players.PlayerAdded:Connect(watchPlayer)
for _, p in Players:GetPlayers() do
	watchPlayer(p)
end
Players.PlayerRemoving:Connect(function(p)
	otherReload[p] = nil
end)

---------------------------------------------------------------------------
-- Entry points

function GunFx.ownShot(tool: Tool, gunId: string, muzzlePos: Vector3, endPos: Vector3, result: RaycastResult?)
	local fx = gunOf(gunId).fx
	showFlash(ownRig, gunId, muzzlePos, endPos, true, false)
	fireTracer(gunId, muzzlePos, endPos)
	if result then
		impact(result.Position, result.Normal, result.Instance, result.Material)
	end
	playOwnShot(gunId)
	recoilGun = fx
	FxMath.kickRecoil(recoil, fx.kick, fx.cap, U(-fx.yawJ, fx.yawJ))
	handKick(gunId)
	casing(tool, gunId)
end

function GunFx.otherShot(gunId: string, from: Vector3, to: Vector3, normal: Vector3?, hit: Instance?)
	local cam = camPos()
	local dFrom = (from - cam).Magnitude
	if dFrom <= 250 and FxMath.take(caps.otherFlash, os.clock()) then
		local rig = otherRigs[nextOtherRig]
		nextOtherRig = nextOtherRig % #otherRigs + 1
		local light = dFrom <= 60 and (othersLit < 2 or rig.lit)
		showFlash(rig, gunId, from, to, light, true)
	end
	if dFrom <= 400 or (to - cam).Magnitude <= 400 then
		fireTracer(gunId, from, to)
	end
	if normal and (to - cam).Magnitude <= 250 then
		impact(to, normal, hit, nil)
	end
	playOtherShot(gunId, from)
end

return GunFx
