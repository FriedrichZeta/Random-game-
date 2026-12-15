-- Client-side gun effects, all drawn from pools made once at start-up in workspace.GunFx
-- (and Terrain for beams, attachments and emitters). No shot ever creates an Instance:
-- everything is moved, shown and hidden again. Numbers: notes, section 5 (flash rigs,
-- tracer beams, plasma bolts, impacts, bullet holes, casings, rocket and explosion rigs),
-- budgets: section 5.8 and 7. Remote effects are capped per second and culled by distance.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Guns = require(Shared:WaitForChild("Guns"))
local GunSound = require(script.Parent:WaitForChild("GunSound"))

local GunFx = {}

local player = Players.LocalPlayer
local terrain = workspace:WaitForChild("Terrain")

local folder = workspace:FindFirstChild("GunFx")
if not folder then
	folder = Instance.new("Folder")
	folder.Name = "GunFx"
	folder.Parent = workspace
end

local WARM_CORE = Color3.fromRGB(255, 240, 200)
local WARM_PLATE = Color3.fromRGB(255, 180, 80)
local WARM_LIGHT = Color3.fromRGB(255, 190, 110)
local PLASMA_CORE = Color3.fromRGB(140, 255, 215)
local PLASMA_PLATE = Color3.fromRGB(60, 230, 180)
local PLASMA_LIGHT = Color3.fromRGB(80, 255, 200)
local BLAST_LIGHT = Color3.fromRGB(255, 170, 80)

local function rand(a: number, b: number): number
	return a + (b - a) * math.random()
end

local function camPos(): Vector3
	local cam = workspace.CurrentCamera
	return if cam then cam.CFrame.Position else Vector3.zero
end

-- quality ladder (section 7): 0 full, 1 no remote flash lights, 2 no remote tracers and
-- no dust, 3 no own casings and no bullet holes
GunFx.quality = 0

---------------------------------------------------------------------------- building blocks

local function makePart(name: string, shape: Enum.PartType, size: Vector3, color: Color3, neon: boolean): Part
	local p = Instance.new("Part")
	p.Name = name
	p.Shape = shape
	p.Size = size
	p.Color = color
	p.Material = if neon then Enum.Material.Neon else Enum.Material.SmoothPlastic
	p.Anchored = true
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.CastShadow = false
	p.Transparency = 1
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Parent = folder
	return p
end

local function attachment(parent: Instance, name: string?): Attachment
	local a = Instance.new("Attachment")
	if name then
		a.Name = name
	end
	a.Parent = parent
	return a
end

local function emitter(parent: Instance, name: string, props: { [string]: any }): ParticleEmitter
	local e = Instance.new("ParticleEmitter")
	e.Name = name
	e.Enabled = false
	e.Rate = 0
	e.LockedToPart = false
	for k, v in props do
		(e :: any)[k] = v
	end
	e.Parent = parent
	return e
end

local function ns(a: number, b: number): NumberSequence
	return NumberSequence.new(a, b)
end

local SPARKS_TEX = "rbxasset://textures/particles/sparkles_main.dds"
local SMOKE_TEX = "rbxasset://textures/particles/smoke_main.dds"

-- Guard: each second only so many of a kind (shared limiter in GunSound)
local allow = GunSound.allow

---------------------------------------------------------------------------- light pool (6)

local PRIO = { remoteFlash = 1, rocket = 2, ownFlash = 3, explosion = 4 }
type LightEntry = { light: PointLight, att: Attachment, prio: number, born: number, expires: number, fade: { b0: number, t0: number, dur: number }? }
local lights: { LightEntry } = {}
for i = 1, 6 do
	local att = attachment(terrain, "GunLight" .. i)
	local l = Instance.new("PointLight")
	l.Shadows = false
	l.Enabled = false
	l.Parent = att
	lights[i] = { light = l, att = att, prio = 0, born = 0, expires = 0, fade = nil }
end

-- a free light, else the lowest-priority oldest one if it is not more important than the request
local function takeLight(prio: number, now: number): LightEntry?
	local victim: LightEntry? = nil
	for _, e in lights do
		if e.expires <= now then
			victim = e
			break
		end
	end
	if not victim then
		for _, e in lights do
			if not victim or e.prio < victim.prio or (e.prio == victim.prio and e.born < victim.born) then
				victim = e
			end
		end
		if victim and victim.prio > prio then
			return nil
		end
	end
	if victim then
		victim.prio = prio
		victim.born = now
		victim.fade = nil
	end
	return victim
end

local function lightOn(e: LightEntry, pos: Vector3, color: Color3, range: number, brightness: number, expires: number)
	e.att.WorldPosition = pos
	e.light.Color = color
	e.light.Range = range
	e.light.Brightness = brightness
	e.light.Enabled = true
	e.expires = expires
end

---------------------------------------------------------------------------- muzzle flash rigs (6)

type Rig = { core: Part, a: Part, b: Part, expires: number, born: number }
local rigs: { Rig } = {}
for i = 1, 6 do
	rigs[i] = {
		core = makePart("FlashCore" .. i, Enum.PartType.Ball, Vector3.one * 0.3, WARM_CORE, true),
		a = makePart("FlashPlateA" .. i, Enum.PartType.Block, Vector3.new(0.04, 0.3, 0.5), WARM_PLATE, true),
		b = makePart("FlashPlateB" .. i, Enum.PartType.Block, Vector3.new(0.04, 0.3, 0.5), WARM_PLATE, true),
		expires = 0,
		born = 0,
	}
end

function GunFx.flash(gunId: string, pos: Vector3, endPos: Vector3, own: boolean)
	local gun = Guns[gunId]
	if not gun then
		return
	end
	local f = gun.flash
	local now = os.clock()
	local dist = (pos - camPos()).Magnitude
	if not own then
		if dist > 250 or not allow("fxRemoteFlash", 12) then
			return
		end
	end
	local rig: Rig? = nil
	for _, r in rigs do
		if r.expires <= now then
			rig = r
			break
		end
		if not rig or r.born < rig.born then
			rig = r
		end
	end
	local r = rig :: Rig
	local s = rand(0.8, 1.15)
	local dir = endPos - pos
	if dir.Magnitude < 0.1 then
		dir = Vector3.new(0, 0, -1)
	end
	local base = CFrame.lookAt(pos, pos + dir) * CFrame.Angles(0, 0, rand(0, math.pi / 2))
	local core, plate = if f.plasma then PLASMA_CORE else WARM_CORE, if f.plasma then PLASMA_PLATE else WARM_PLATE
	r.core.Size = Vector3.one * f.core
	r.core.Color = core
	r.core.CFrame = base
	r.core.Transparency = 0
	local size = Vector3.new(0.04, f.h * s, f.len * s)
	r.a.Size = size
	r.a.Color = plate
	r.a.CFrame = base * CFrame.new(0, 0, -f.len * s / 2)
	r.a.Transparency = 0.15
	r.b.Size = size
	r.b.Color = plate
	r.b.CFrame = base * CFrame.Angles(0, 0, math.pi / 2) * CFrame.new(0, 0, -f.len * s / 2)
	r.b.Transparency = 0.15
	r.born = now
	r.expires = now + f.life

	-- one light from the shared pool: remote flashes only within 60 studs and while the ladder allows
	if own or (dist <= 60 and GunFx.quality < 1) then
		local e = takeLight(if own then PRIO.ownFlash else PRIO.remoteFlash, now)
		if e then
			lightOn(e, pos, if f.plasma then PLASMA_LIGHT else WARM_LIGHT, f.lightRange, f.lightBrightness, now + f.life)
		end
	end
end

---------------------------------------------------------------------------- tracers (24 beams)

local TRACE_COLOR = ColorSequence.new(Color3.fromRGB(255, 200, 120), Color3.fromRGB(255, 246, 220))
local TRACE_TRANS = NumberSequence.new({
	NumberSequenceKeypoint.new(0, 1),
	NumberSequenceKeypoint.new(0.35, 0.55),
	NumberSequenceKeypoint.new(1, 0.05),
})

type Tracer = {
	beam: Beam,
	tail: Attachment,
	head: Attachment,
	active: boolean,
	born: number,
	from: Vector3,
	dir: Vector3,
	d: number,
	L: number,
	speed: number,
	t: number,
}
local tracers: { Tracer } = {}
for i = 1, 24 do
	local tail = attachment(terrain, "TracerTail" .. i)
	local head = attachment(terrain, "TracerHead" .. i)
	local beam = Instance.new("Beam")
	beam.Name = "Tracer" .. i
	beam.Attachment0 = tail
	beam.Attachment1 = head
	beam.Color = TRACE_COLOR
	beam.Transparency = TRACE_TRANS
	beam.Width0 = 0.02
	beam.Width1 = 0.08
	beam.FaceCamera = true
	beam.Segments = 4
	beam.LightEmission = 1
	beam.LightInfluence = 0
	beam.CurveSize0 = 0
	beam.CurveSize1 = 0
	beam.Enabled = false
	beam.Parent = terrain
	tracers[i] = {
		beam = beam, tail = tail, head = head, active = false, born = 0,
		from = Vector3.zero, dir = Vector3.zero, d = 0, L = 0, speed = 1, t = 0,
	}
end

function GunFx.tracer(gunId: string, from: Vector3, to: Vector3, own: boolean)
	local gun = Guns[gunId]
	if not gun or not gun.tracer.len or gun.id == "plasma" then
		return
	end
	local vec = to - from
	local d = vec.Magnitude
	if d < 0.5 then
		return
	end
	if not own then
		if GunFx.quality >= 2 then
			return
		end
		local cp = camPos()
		if (from - cp).Magnitude > 400 and (to - cp).Magnitude > 400 then
			return
		end
		if not allow("fxRemoteTracer", 16) then
			return
		end
	end
	local pick: Tracer? = nil
	for _, t in tracers do
		if not t.active then
			pick = t
			break
		end
		if not pick or t.born < pick.born then
			pick = t
		end
	end
	local t = pick :: Tracer
	local L, base = gun.tracer.len, gun.tracer.speed
	local life = math.clamp((d + L) / base, 0.03, 0.11)
	t.from = from
	t.dir = vec / d
	t.d = d
	t.L = L
	t.speed = (d + L) / life
	t.t = 0
	t.born = os.clock()
	t.active = true
	t.beam.Width1 = gun.tracer.width
	t.tail.WorldPosition = from
	t.head.WorldPosition = from
	t.beam.Enabled = true
end

---------------------------------------------------------------------------- impact emitters (one attachment)

local impactAtt = attachment(terrain, "ImpactFx")
local sparks = emitter(impactAtt, "Sparks", {
	Texture = SPARKS_TEX,
	Color = ColorSequence.new(Color3.fromRGB(255, 236, 180), Color3.fromRGB(255, 150, 60)),
	LightEmission = 1, LightInfluence = 0,
	Size = ns(0.14, 0), Transparency = ns(0, 0.3),
	Lifetime = NumberRange.new(0.12, 0.28), Speed = NumberRange.new(14, 28),
	SpreadAngle = Vector2.new(40, 40), Acceleration = Vector3.new(0, -50, 0), Drag = 5,
	Orientation = Enum.ParticleOrientation.VelocityParallel,
})
local dust = emitter(impactAtt, "Dust", {
	Texture = SMOKE_TEX,
	Color = ColorSequence.new(Color3.fromRGB(150, 140, 125)),
	LightEmission = 0, LightInfluence = 1,
	Size = ns(0.3, 1.1), Transparency = ns(0.55, 1),
	Lifetime = NumberRange.new(0.35, 0.6), Speed = NumberRange.new(2, 5),
	SpreadAngle = Vector2.new(25, 25), Acceleration = Vector3.new(0, 1.5, 0), Drag = 3,
	Orientation = Enum.ParticleOrientation.FacingCamera,
})
local puff = emitter(impactAtt, "Puff", {
	Texture = SMOKE_TEX,
	Color = ColorSequence.new(Color3.fromRGB(96, 104, 72)),
	LightEmission = 0, LightInfluence = 1,
	Size = ns(0.25, 0.6), Transparency = ns(0.3, 1),
	Lifetime = NumberRange.new(0.18, 0.3), Speed = NumberRange.new(3, 6),
	SpreadAngle = Vector2.new(30, 30), Acceleration = Vector3.new(0, -4, 0), Drag = 4,
	Orientation = Enum.ParticleOrientation.FacingCamera,
})
local plasmaSparks = emitter(impactAtt, "PlasmaSparks", {
	Texture = SPARKS_TEX,
	Color = ColorSequence.new(Color3.fromRGB(140, 255, 215), Color3.fromRGB(30, 200, 150)),
	LightEmission = 1, LightInfluence = 0,
	Size = ns(0.16, 0), Transparency = ns(0, 0.3),
	Lifetime = NumberRange.new(0.15, 0.35), Speed = NumberRange.new(12, 24),
	SpreadAngle = Vector2.new(50, 50), Acceleration = Vector3.new(0, -30, 0), Drag = 4,
	Orientation = Enum.ParticleOrientation.VelocityParallel,
})

-- {sparks, dust} on hard and other surfaces, dust on soft ones, puff on a body
local EMIT = {
	pistol = { hard = { 12, 0 }, other = { 5, 2 }, soft = 3, body = 3 },
	revolver = { hard = { 16, 0 }, other = { 8, 3 }, soft = 4, body = 4 },
	smg = { hard = { 6, 0 }, other = { 3, 1 }, soft = 2, body = 2 },
	shotgun = { hard = { 5, 0 }, other = { 2, 1 }, soft = 1, body = 2 },
	ar = { hard = { 12, 0 }, other = { 5, 2 }, soft = 3, body = 3 },
	sniper = { hard = { 24, 0 }, other = { 12, 4 }, soft = 6, body = 5 },
}
local HARD = { Metal = true, CorrodedMetal = true, DiamondPlate = true, Foil = true }
local SOFT = { Wood = true, WoodPlanks = true, Fabric = true, Sand = true, Grass = true, LeafyGrass = true, Ground = true, Mud = true, Snow = true }

local function setImpactCFrame(pos: Vector3, normal: Vector3)
	impactAtt.WorldCFrame = CFrame.lookAt(pos, pos + normal) * CFrame.Angles(-math.pi / 2, 0, 0)
end

-- A short emit through the shared attachment, within the per-second caps (12 own, 8 others).
local function emit(e: ParticleEmitter, n: number, own: boolean): boolean
	if n <= 0 then
		return false
	end
	if not allow(if own then "fxEmitOwn" else "fxEmitOther", if own then 12 else 8) then
		return false
	end
	e:Emit(n)
	return true
end

local noHoleRay = RaycastParams.new()
noHoleRay.FilterType = Enum.RaycastFilterType.Exclude

---------------------------------------------------------------------------- bullet holes (30)

type Hole = { part: Part, born: number, life: number, fade: number, kind: string }
local holes: { Hole } = {}
for i = 1, 30 do
	local p = makePart("Hole" .. i, Enum.PartType.Cylinder, Vector3.new(0.02, 0.15, 0.15), Color3.fromRGB(22, 20, 18), false)
	holes[i] = { part = p, born = -1000, life = 0, fade = 0, kind = "hole" }
end
local nextHole = 1

-- kind: "hole" | "plasma" | "rocket"
local function placeHole(pos: Vector3, normal: Vector3, diameter: number, kind: string)
	if GunFx.quality >= 3 or not allow("fxHole", 10) then
		return
	end
	local h = holes[nextHole]
	nextHole = nextHole % #holes + 1
	local p = h.part
	p.Size = Vector3.new(0.02, diameter, diameter)
	p.CFrame = CFrame.lookAt(pos + normal * 0.012, pos + normal * 2) * CFrame.Angles(0, math.rad(90), 0)
	if kind == "plasma" then
		p.Material = Enum.Material.Neon
		p.Color = Color3.fromRGB(60, 255, 190)
		h.life, h.fade = 6, 1.5
	elseif kind == "rocket" then
		p.Material = Enum.Material.SmoothPlastic
		p.Color = Color3.fromRGB(18, 16, 15)
		h.life, h.fade = 12, 2
	else
		p.Material = Enum.Material.SmoothPlastic
		p.Color = Color3.fromRGB(22, 20, 18)
		h.life, h.fade = 8, 1.5
	end
	p.Transparency = 0
	h.born = os.clock()
	h.kind = kind
end

-- only static world geometry takes a hole: anchored, not part of a Humanoid, or Terrain
local function holeAllowed(inst: Instance?): boolean
	if not inst then
		return false
	end
	if inst:IsA("Terrain") then
		return true
	end
	if not inst:IsA("BasePart") or not inst.Anchored then
		return false
	end
	local m = inst:FindFirstAncestorWhichIsA("Model")
	while m do
		if m:FindFirstChildOfClass("Humanoid") then
			return false
		end
		m = m:FindFirstAncestorWhichIsA("Model")
	end
	return true
end

---------------------------------------------------------------------------- plasma bolts (10) and bursts (8)

type Bolt = { core: Part, glow: Part, tail: Attachment, beam: Beam, active: boolean, born: number, from: Vector3, dir: Vector3, d: number, speed: number, t: number, normal: Vector3, hit: boolean }
local bolts: { Bolt } = {}
for i = 1, 10 do
	local core = makePart("BoltCore" .. i, Enum.PartType.Ball, Vector3.one * 0.3, Color3.fromRGB(170, 255, 225), true)
	local glow = makePart("BoltGlow" .. i, Enum.PartType.Ball, Vector3.one * 0.7, Color3.fromRGB(60, 255, 190), true)
	local a0 = attachment(core, "TrailHead")
	local a1 = attachment(core, "TrailTail")
	a1.Position = Vector3.new(0, 0, 3)
	local beam = Instance.new("Beam")
	beam.Name = "BoltTrail"
	beam.Attachment0 = a0
	beam.Attachment1 = a1
	beam.Width0 = 0.28
	beam.Width1 = 0
	beam.Color = ColorSequence.new(Color3.fromRGB(80, 255, 190), Color3.fromRGB(20, 150, 130))
	beam.Transparency = NumberSequence.new(0.1, 1)
	beam.LightEmission = 1
	beam.FaceCamera = true
	beam.Enabled = false
	beam.Parent = core
	bolts[i] = {
		core = core, glow = glow, tail = a1, beam = beam, active = false, born = 0,
		from = Vector3.zero, dir = Vector3.zero, d = 0, speed = 1, t = 0, normal = Vector3.yAxis, hit = false,
	}
end

type Burst = { part: Part, active: boolean, t: number }
local bursts: { Burst } = {}
for i = 1, 8 do
	bursts[i] = { part = makePart("PlasmaBurst" .. i, Enum.PartType.Ball, Vector3.one * 0.9, Color3.fromRGB(60, 255, 190), true), active = false, t = 0 }
end
local nextBurst = 1

local function startBurst(pos: Vector3)
	local b = bursts[nextBurst]
	nextBurst = nextBurst % #bursts + 1
	b.part.CFrame = CFrame.new(pos)
	b.part.Size = Vector3.one * 0.9
	b.part.Transparency = 0.3
	b.t = 0
	b.active = true
end

function GunFx.bolt(from: Vector3, to: Vector3, normal: Vector3, own: boolean, hit: boolean)
	local vec = to - from
	local d = vec.Magnitude
	if d < 0.5 then
		return
	end
	if not own then
		if GunFx.quality >= 2 or (from - camPos()).Magnitude > 400 or not allow("fxRemoteTracer", 16) then
			return
		end
	end
	local pick: Bolt? = nil
	for _, b in bolts do
		if not b.active then
			pick = b
			break
		end
		if not pick or b.born < pick.born then
			pick = b
		end
	end
	local b = pick :: Bolt
	local life = math.clamp((d + 3) / 260, 0.05, 0.11)
	b.from = from
	b.dir = vec / d
	b.d = d
	b.speed = (d + 3) / life
	b.t = 0
	b.born = os.clock()
	b.normal = normal
	b.hit = hit
	b.active = true
	b.core.Transparency = 0
	b.glow.Transparency = 0.65
	b.beam.Enabled = true
end

---------------------------------------------------------------------------- shell casings (8, the only unanchored part)

type Casing = { part: Part, expires: number }
local casings: { Casing } = {}
local PARK = CFrame.new(0, -500, 0)
for i = 1, 8 do
	local p = makePart("Casing" .. i, Enum.PartType.Block, Vector3.new(0.05, 0.05, 0.12), Color3.fromRGB(208, 160, 64), false)
	p.Material = Enum.Material.Metal
	p.Transparency = 1
	p.CFrame = PARK
	pcall(function()
		p.CollisionGroup = "Casings"
	end)
	casings[i] = { part = p, expires = 0 }
end
local nextCasing = 1
local BRASS = Color3.fromRGB(208, 160, 64)
local SHELL_RED = Color3.fromRGB(190, 50, 40)
local CASING_SIZE = {
	pistol = Vector3.new(0.05, 0.05, 0.12),
	smg = Vector3.new(0.05, 0.05, 0.12),
	ar = Vector3.new(0.05, 0.05, 0.18),
	shotgun = Vector3.new(0.09, 0.09, 0.30),
	sniper = Vector3.new(0.06, 0.06, 0.28),
	revolver = Vector3.new(0.05, 0.05, 0.14),
}

-- Eject one casing from `ejectCF` (the Eject attachment's WorldCFrame). upOnly: the
-- revolver's casings fall straight out on reload.
function GunFx.casing(gunId: string, ejectCF: CFrame, rootVelocity: Vector3, upOnly: boolean?)
	local size = CASING_SIZE[gunId]
	if not size or GunFx.quality >= 3 then
		return
	end
	local c = casings[nextCasing]
	nextCasing = nextCasing % #casings + 1
	local p = c.part
	p.Anchored = true
	p.Size = size
	p.Color = if gunId == "shotgun" then SHELL_RED else BRASS
	p.CFrame = ejectCF
	p.Transparency = 0
	p.CanCollide = true
	p.Anchored = false
	local right, up, back = ejectCF.RightVector, ejectCF.UpVector, -ejectCF.LookVector
	if upOnly then
		p.AssemblyLinearVelocity = up * rand(1, 3)
	else
		p.AssemblyLinearVelocity = right * rand(6, 9) + up * rand(6, 9) + back * rand(0, 2) + rootVelocity
	end
	p.AssemblyAngularVelocity = Vector3.new(rand(-25, 25), rand(-25, 25), rand(-25, 25))
	c.expires = os.clock() + 1.2
end

---------------------------------------------------------------------------- rocket visuals (8) and explosions (3)

type RocketRig = {
	root: Part, parts: { { part: Part, offset: CFrame } }, smoke: ParticleEmitter, flame: ParticleEmitter,
	active: boolean, id: number, born: number, from: Vector3, dir: Vector3, light: LightEntry?, sound: Sound?,
}
local rocketRigs: { RocketRig } = {}
local OLIVE = Color3.fromRGB(74, 82, 58)
local WARHEAD = Color3.fromRGB(170, 52, 38)
local WARN = Color3.fromRGB(230, 170, 30)
local GRAPHITE = Color3.fromRGB(52, 56, 64)
local Y90 = CFrame.Angles(0, math.rad(90), 0)

for i = 1, 8 do
	local root = makePart("RocketRoot" .. i, Enum.PartType.Block, Vector3.new(0.2, 0.2, 0.2), OLIVE, false)
	local list = {}
	local function add(name: string, shape: Enum.PartType, size: Vector3, color: Color3, offset: CFrame, metal: boolean?)
		local p = makePart(name .. i, shape, size, color, false)
		if metal then
			p.Material = Enum.Material.Metal
		end
		table.insert(list, { part = p, offset = offset })
	end
	add("RocketBody", Enum.PartType.Cylinder, Vector3.new(1.30, 0.34, 0.34), OLIVE, Y90, true)
	add("RocketNose", Enum.PartType.Cylinder, Vector3.new(0.30, 0.30, 0.30), WARHEAD, CFrame.new(0, 0, -0.8) * Y90)
	add("RocketBand", Enum.PartType.Cylinder, Vector3.new(0.10, 0.36, 0.36), WARN, CFrame.new(0, 0, -0.2) * Y90)
	for k = 0, 2 do
		local p = Instance.new("WedgePart")
		p.Name = "RocketFin" .. k .. "_" .. i
		p.Size = Vector3.new(0.04, 0.40, 0.45)
		p.Color = GRAPHITE
		p.Material = Enum.Material.SmoothPlastic
		p.Anchored = true
		p.CanCollide = false
		p.CanTouch = false
		p.CanQuery = false
		p.CastShadow = false
		p.Transparency = 1
		p.Parent = folder
		table.insert(list, { part = p, offset = CFrame.Angles(0, 0, math.rad(120 * k)) * CFrame.new(0, 0.36, 0.52) })
	end
	local trail = attachment(root, "Trail")
	trail.Position = Vector3.new(0, 0, 0.7)
	local smoke = emitter(trail, "Smoke", {
		Texture = SMOKE_TEX, Color = ColorSequence.new(Color3.fromRGB(190, 184, 176), Color3.fromRGB(90, 88, 90)),
		LightEmission = 0, LightInfluence = 1, Size = ns(0.9, 3.2), Transparency = ns(0.35, 1),
		Lifetime = NumberRange.new(0.8, 1.2), Speed = NumberRange.new(0, 1), Drag = 2,
		RotSpeed = NumberRange.new(-40, 40), EmissionDirection = Enum.NormalId.Back,
	})
	local flame = emitter(trail, "Flame", {
		Texture = SPARKS_TEX, Color = ColorSequence.new(Color3.fromRGB(255, 220, 140), Color3.fromRGB(255, 100, 30)),
		LightEmission = 1, LightInfluence = 0, Size = ns(1.0, 0), Transparency = ns(0, 1),
		Lifetime = NumberRange.new(0.12, 0.20), Speed = NumberRange.new(8, 12), EmissionDirection = Enum.NormalId.Back,
	})
	smoke.LockedToPart = false
	rocketRigs[i] = {
		root = root, parts = list, smoke = smoke, flame = flame,
		active = false, id = 0, born = 0, from = Vector3.zero, dir = Vector3.zero, light = nil, sound = nil,
	}
end

local ROCKET_SPEED = Guns.rocket.rocket.speed
local backblast = attachment(terrain, "Backblast")
local backSmoke = emitter(backblast, "Smoke", {
	Texture = SMOKE_TEX, Color = ColorSequence.new(Color3.fromRGB(200, 190, 180), Color3.fromRGB(120, 116, 112)),
	LightEmission = 0, LightInfluence = 1, Size = ns(0.8, 3), Transparency = ns(0.4, 1),
	Lifetime = NumberRange.new(0.5, 0.9), Speed = NumberRange.new(8, 16), SpreadAngle = Vector2.new(35, 35),
})
local backSparks = emitter(backblast, "Sparks", {
	Texture = SPARKS_TEX, Color = ColorSequence.new(Color3.fromRGB(255, 236, 180), Color3.fromRGB(255, 150, 60)),
	LightEmission = 1, LightInfluence = 0, Size = ns(0.14, 0), Transparency = ns(0, 0.3),
	Lifetime = NumberRange.new(0.12, 0.28), Speed = NumberRange.new(14, 28), SpreadAngle = Vector2.new(40, 40),
	Acceleration = Vector3.new(0, -50, 0),
})

-- puff out of the launcher's rear: `backCF` is the Backblast attachment's WorldCFrame
function GunFx.backblast(backCF: CFrame)
	backblast.WorldCFrame = backCF * CFrame.Angles(0, 0, math.pi / 2) -- its +Y points out of the back
	backSmoke:Emit(10)
	backSparks:Emit(6)
end

local function hideRocket(r: RocketRig)
	r.active = false
	r.smoke.Enabled = false
	r.flame.Enabled = false
	r.smoke.Rate = 0
	r.flame.Rate = 0
	for _, e in r.parts do
		e.part.Transparency = 1
	end
	if r.sound then
		r.sound:Stop()
		r.sound:Destroy()
		r.sound = nil
	end
	if r.light then
		r.light.expires = 0
		r.light.light.Enabled = false
		r.light = nil
	end
end

-- Start the visual of rocket `id`: it flies on a straight line at the server's speed
-- until the Explode event ends it (or a safety timeout).
function GunFx.rocketFly(id: number, from: Vector3, dir: Vector3)
	local pick: RocketRig? = nil
	for _, r in rocketRigs do
		if not r.active then
			pick = r
			break
		end
		if not pick or r.born < pick.born then
			pick = r
		end
	end
	local r = pick :: RocketRig
	if r.active then
		hideRocket(r)
	end
	r.active = true
	r.id = id
	r.born = os.clock()
	r.from = from
	r.dir = dir
	for _, e in r.parts do
		e.part.Transparency = 0
	end
	r.smoke.Rate = 36
	r.flame.Rate = 60
	r.smoke.Enabled = true
	r.flame.Enabled = true
	if (from - camPos()).Magnitude < 80 then
		r.sound = GunSound.loop("rocket_loop", r.root, 0.6, 6, 120)
	end
end

type Explosion = { fireball: Part, ring: Part, smoke: ParticleEmitter, sparks: ParticleEmitter, att: Attachment, active: boolean, t: number, pos: Vector3, light: LightEntry? }
local explosions: { Explosion } = {}
for i = 1, 3 do
	local att = attachment(terrain, "ExplosionFx" .. i)
	explosions[i] = {
		fireball = makePart("Fireball" .. i, Enum.PartType.Ball, Vector3.one * 3, Color3.fromRGB(255, 200, 100), true),
		ring = makePart("Ring" .. i, Enum.PartType.Cylinder, Vector3.new(0.2, 4, 4), Color3.fromRGB(255, 230, 190), false),
		smoke = emitter(att, "Smoke", {
			Texture = SMOKE_TEX, Color = ColorSequence.new(Color3.fromRGB(190, 176, 160), Color3.fromRGB(70, 66, 64)),
			LightEmission = 0, LightInfluence = 1, Size = ns(6, 16), Transparency = ns(0.3, 1),
			Lifetime = NumberRange.new(1.4, 2.2), Speed = NumberRange.new(4, 10), SpreadAngle = Vector2.new(60, 60),
		}),
		sparks = emitter(att, "Sparks", {
			Texture = SPARKS_TEX, Color = ColorSequence.new(Color3.fromRGB(255, 236, 180), Color3.fromRGB(255, 150, 60)),
			LightEmission = 1, LightInfluence = 0, Size = ns(0.3, 0), Transparency = ns(0, 0.3),
			Lifetime = NumberRange.new(0.3, 0.7), Speed = NumberRange.new(30, 60), SpreadAngle = Vector2.new(70, 70),
			Acceleration = Vector3.new(0, -80, 0), Orientation = Enum.ParticleOrientation.VelocityParallel,
		}),
		att = att, active = false, t = 0, pos = Vector3.zero, light = nil,
	}
end
local nextExplosion = 1

-- Rocket `id` blew up at pos: end its visual, play the blast. Returns the blast position.
function GunFx.explode(id: number, pos: Vector3, normal: Vector3)
	for _, r in rocketRigs do
		if r.active and r.id == id then
			hideRocket(r)
		end
	end
	local x = explosions[nextExplosion]
	nextExplosion = nextExplosion % #explosions + 1
	x.active = true
	x.t = 0
	x.pos = pos
	x.fireball.CFrame = CFrame.new(pos)
	x.fireball.Size = Vector3.one * 3
	x.fireball.Transparency = 0.1
	x.ring.CFrame = CFrame.lookAt(pos, pos + normal) * Y90
	x.ring.Transparency = 0.4
	x.att.WorldCFrame = CFrame.lookAt(pos, pos + normal) * CFrame.Angles(-math.pi / 2, 0, 0)
	x.smoke:Emit(14)
	x.sparks:Emit(30)
	if GunFx.quality < 2 then
		setImpactCFrame(pos, normal)
		dust:Emit(10)
	end
	local now = os.clock()
	local e = takeLight(PRIO.explosion, now)
	if e then
		lightOn(e, pos + normal * 2, BLAST_LIGHT, 40, 6, now + 0.35)
		e.fade = { b0 = 6, t0 = now, dur = 0.35 }
		x.light = e
	end
	-- scorch on a static surface
	noHoleRay.FilterDescendantsInstances = { folder, player.Character :: Instance? }
	local hit = workspace:Raycast(pos + normal * 0.5, -normal * 1.6, noHoleRay)
	if hit and holeAllowed(hit.Instance) then
		placeHole(hit.Position, hit.Normal, 7, "rocket")
	end
end

---------------------------------------------------------------------------- the shot entry points

local function materialClass(inst: Instance?): string
	if inst and inst:IsA("BasePart") then
		local name = inst.Material.Name
		if HARD[name] then
			return "hard"
		elseif SOFT[name] then
			return "soft"
		end
	end
	return "other"
end

-- What a ray end looks like: dust, sparks, a puff on a body, a bullet hole, plasma sparks.
-- kind: 0 sky (nothing), 1 world, 2 body. inst is known only for the local player's own shots.
local function impact(gunId: string, pos: Vector3, normal: Vector3, kind: number, inst: Instance?, own: boolean)
	if kind == 0 then
		return
	end
	setImpactCFrame(pos, normal)
	if gunId == "plasma" then
		emit(plasmaSparks, if kind == 2 then 3 else 8, own)
		if kind == 1 and holeAllowed(inst or terrain) then
			placeHole(pos, normal, 0.5, "plasma")
		end
		return
	end
	local counts = EMIT[gunId]
	if not counts then
		return
	end
	if kind == 2 then
		emit(puff, counts.body, own)
		return
	end
	local class = materialClass(inst)
	if class == "hard" then
		emit(sparks, counts.hard[1], own)
	elseif class == "soft" then
		if GunFx.quality < 2 then
			emit(dust, counts.soft, own)
		end
	else
		emit(sparks, counts.other[1], own)
		if GunFx.quality < 2 then
			if inst and inst:IsA("BasePart") then
				dust.Color = ColorSequence.new(inst.Color:Lerp(Color3.fromRGB(150, 140, 125), 0.6))
			end
			emit(dust, counts.other[2], own)
		end
	end
	if inst == nil or holeAllowed(inst) then
		local size = 0.15
		if gunId == "sniper" then
			size = 0.22
		elseif gunId == "revolver" then
			size = 0.18
		elseif gunId == "shotgun" then
			size = 0.12
		end
		placeHole(pos, normal, size, "hole")
	end
end

-- The local player's own shot (the client already traced it): flash, tracers, impacts.
-- hits = { {pos, normal, kind, inst}, ... } (shotgun: up to 4 drawn)
function GunFx.shotOwn(gunId: string, muzzle: Vector3, hits: { { any } })
	local first = hits[1]
	if not first then
		return
	end
	GunFx.flash(gunId, muzzle, first[1], true)
	for _, h in hits do
		if gunId == "plasma" then
			GunFx.bolt(muzzle, h[1], h[2], true, h[3] ~= 0)
		else
			GunFx.tracer(gunId, muzzle, h[1], true)
		end
		impact(gunId, h[1], h[2], h[3], h[4], true)
	end
end

-- Another player's shot, from the Shot remote: hits = { {pos, normal, kind}, ... }
function GunFx.shotRemote(gunId: string, origin: Vector3, hits: { { any } })
	local first = hits[1]
	if not first then
		return
	end
	GunFx.flash(gunId, origin, first[1], false)
	for _, h in hits do
		if gunId == "plasma" then
			GunFx.bolt(origin, h[1], h[2], false, h[3] ~= 0)
		else
			GunFx.tracer(gunId, origin, h[1], false)
		end
		local near = (h[1] - camPos()).Magnitude <= 150
		if near then
			impact(gunId, h[1], h[2], h[3], nil, false)
		end
	end
end

-- cosmetic vent puff (plasma reload start / last cell)
function GunFx.plasmaVent(ejectCF: CFrame)
	setImpactCFrame(ejectCF.Position, ejectCF.UpVector)
	emit(plasmaSparks, 3, true)
end

---------------------------------------------------------------------------- per-frame update and quality ladder

local frameSum, frameCount, fastFor = 0, 0, 0
local ladderClock = 0

RunService.RenderStepped:Connect(function(dt)
	local now = os.clock()

	-- flash rigs and lights
	for _, r in rigs do
		if r.core.Transparency < 1 and r.expires <= now then
			r.core.Transparency = 1
			r.a.Transparency = 1
			r.b.Transparency = 1
		end
	end
	for _, e in lights do
		if e.light.Enabled then
			if e.expires <= now then
				e.light.Enabled = false
			elseif e.fade then
				local u = math.clamp((now - e.fade.t0) / e.fade.dur, 0, 1)
				e.light.Brightness = e.fade.b0 * (1 - u)
			end
		end
	end

	-- tracers
	for _, t in tracers do
		if t.active then
			t.t += dt
			local front = t.t * t.speed
			local headDist = math.min(t.d, front)
			local tailDist = math.min(t.d, math.max(0, front - t.L))
			t.head.WorldPosition = t.from + t.dir * headDist
			t.tail.WorldPosition = t.from + t.dir * tailDist
			if tailDist >= t.d then
				t.active = false
				t.beam.Enabled = false
			end
		end
	end

	-- plasma bolts and bursts
	for _, b in bolts do
		if b.active then
			b.t += dt
			local dist = math.min(b.d, b.t * b.speed)
			local pos = b.from + b.dir * dist
			local cf = CFrame.lookAt(pos, pos + b.dir)
			b.core.CFrame = cf
			b.glow.CFrame = cf
			if dist >= b.d then
				b.active = false
				b.core.Transparency = 1
				b.glow.Transparency = 1
				b.beam.Enabled = false
				if b.hit then
					startBurst(pos)
				end
			end
		end
	end
	for _, bu in bursts do
		if bu.active then
			bu.t += dt
			local u = math.min(1, bu.t / 0.15)
			bu.part.Size = Vector3.one * (0.9 + 0.9 * u)
			bu.part.Transparency = 0.3 + 0.7 * u
			if u >= 1 then
				bu.active = false
				bu.part.Transparency = 1
			end
		end
	end

	-- holes: fade out in the last seconds
	for _, h in holes do
		if h.part.Transparency < 1 then
			local age = now - h.born
			if age >= h.life then
				h.part.Transparency = 1
			elseif age > h.life - h.fade then
				h.part.Transparency = (age - (h.life - h.fade)) / h.fade
			end
			if h.kind == "plasma" and age < 1.2 then
				h.part.Color = Color3.fromRGB(60, 255, 190):Lerp(Color3.fromRGB(20, 36, 32), age / 1.2)
			end
		end
	end

	-- casings go back to the pool
	for _, c in casings do
		if c.part.Transparency < 1 and c.expires <= now then
			c.part.Anchored = true
			c.part.Transparency = 1
			c.part.CFrame = PARK
		end
	end

	-- rockets in flight
	local cp = camPos()
	local lit = 0
	for _, r in rocketRigs do
		if r.active then
			local age = now - r.born
			if age > 3.5 then
				hideRocket(r)
			else
				local pos = r.from + r.dir * (ROCKET_SPEED * age)
				local cf = CFrame.lookAt(pos, pos + r.dir)
				r.root.CFrame = cf
				for _, e in r.parts do
					e.part.CFrame = cf * e.offset
				end
				if (pos - cp).Magnitude < 80 and lit < 2 then
					lit += 1
					if not r.light or r.light.expires <= now then
						r.light = takeLight(PRIO.rocket, now)
					end
					if r.light then
						lightOn(r.light, pos, BLAST_LIGHT, 14, 3, now + 0.2)
					end
				end
			end
		end
	end

	-- explosions
	for _, x in explosions do
		if x.active then
			x.t += dt
			local u = math.min(1, x.t / 0.20)
			x.fireball.Size = Vector3.one * (3 + 15 * (1 - (1 - u) ^ 2))
			x.fireball.Transparency = 0.1 + 0.9 * u
			local u2 = math.min(1, x.t / 0.30)
			local diameter = 4 + 26 * u2
			x.ring.Size = Vector3.new(0.2, diameter, diameter)
			x.ring.Transparency = 0.4 + 0.6 * u2
			if x.t >= 0.35 then
				x.active = false
				x.fireball.Transparency = 1
				x.ring.Transparency = 1
			end
		end
	end

	-- quality ladder: every 2 s on the average frame time
	frameSum += dt
	frameCount += 1
	ladderClock += dt
	if ladderClock >= 2 then
		local avg = frameSum / frameCount
		frameSum, frameCount, ladderClock = 0, 0, 0
		if avg > 0.028 then
			fastFor = 0
			if GunFx.quality < 3 then
				GunFx.quality += 1
			end
		elseif avg < 0.020 then
			fastFor += 2
			if fastFor >= 6 and GunFx.quality > 0 then
				GunFx.quality -= 1
				fastFor = 0
			end
		else
			fastFor = 0
		end
	end
end)

return GunFx
