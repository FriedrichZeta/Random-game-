--!strict
-- Pooled FX (look notes 4.4, 6.3, 7). Everything is made once at start; nothing is created in play.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local FxBudget = require(Shared.Logic.FxBudget)
local ArrowMath = require(Shared.Logic.ArrowMath)
local Skills = require(Shared.Logic.Skills)
local EnemyAi = require(Shared.Logic.EnemyAi)
local Weapons = require(Shared.Logic.Weapons)
local SoundConfig = require(Shared.Logic.SoundConfig)
local RigBuilder = require(Shared.RigBuilder)
local Palette = require(Shared.Logic.Palette)
local GOLD = Palette.C.GOLD
local Audio = require(script.Parent:WaitForChild("Audio"))
local Remotes = ReplicatedStorage:WaitForChild("Remotes")

local player = Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")
local terrain = workspace:WaitForChild("Terrain")
local budget = FxBudget.new()

local function rgb(r: number, g: number, b: number): Color3
	return Color3.fromRGB(r, g, b)
end
local function now(): number
	return workspace:GetServerTimeNow()
end

local fxFolder = Instance.new("Folder")
fxFolder.Name = "ClientFx"
fxFolder.Parent = workspace

local function emitterAt(name: string, props: { [string]: any }): (Attachment, ParticleEmitter)
	local att = Instance.new("Attachment")
	att.Name = name
	local e = Instance.new("ParticleEmitter")
	e.Enabled = false
	for k, v in props do
		(e :: any)[k] = v
	end
	e.Parent = att
	att.Parent = terrain
	return att, e
end

local function ring<T>(list: { T }): () -> T
	local i = 0
	return function()
		i = i % #list + 1
		return list[i]
	end
end

---------------------------------------------------------------------------- sparks and dust

local sparks = {}
for i = 1, 16 do
	local att, e = emitterAt("Spark" .. i, {
		Lifetime = NumberRange.new(0.18, 0.30),
		Speed = NumberRange.new(18, 30),
		Size = NumberSequence.new(0.25, 0),
		Color = ColorSequence.new(rgb(255, 214, 120), rgb(255, 120, 40)),
		LightEmission = 1,
		SpreadAngle = Vector2.new(70, 70),
		Acceleration = Vector3.new(0, -30, 0),
		Rate = 0,
	})
	sparks[i] = { att = att, e = e }
end
local nextSpark = ring(sparks)

local dusts = {}
for i = 1, 8 do
	local att, e = emitterAt("Dust" .. i, {
		Lifetime = NumberRange.new(0.5, 0.5),
		Speed = NumberRange.new(4, 8),
		Size = NumberSequence.new(0.8, 2.2),
		Color = ColorSequence.new(rgb(178, 164, 140)),
		Transparency = NumberSequence.new(0.55, 1),
		SpreadAngle = Vector2.new(80, 80),
		EmissionDirection = Enum.NormalId.Top,
		Rate = 0,
	})
	dusts[i] = { att = att, e = e }
end
local nextDust = ring(dusts)

local function emit(slot: any, pos: Vector3, n: number, life: number)
	local allowed = FxBudget.request(budget, os.clock(), n, life)
	if allowed > 0 then
		slot.att.WorldPosition = pos
		slot.e:Emit(allowed)
	end
end

---------------------------------------------------------------------------- damage numbers (28)

local numbers = {}
for i = 1, 28 do
	local att = Instance.new("Attachment")
	att.Name = "DamageNumber" .. i
	att.Parent = terrain
	local bb = Instance.new("BillboardGui")
	bb.Name = "DamageNumber"
	bb.Adornee = att
	bb.Size = UDim2.fromOffset(120, 50)
	bb.AlwaysOnTop = true
	bb.Enabled = false
	bb.LightInfluence = 0
	local l = Instance.new("TextLabel")
	l.BackgroundTransparency = 1
	l.Size = UDim2.fromScale(1, 1)
	l.Font = Enum.Font.GothamBlack
	l.TextStrokeTransparency = 0.4
	l.Parent = bb
	bb.Parent = playerGui
	numbers[i] = { att = att, bb = bb, label = l, start = -math.huge, from = Vector3.zero }
end
local nextNumber = ring(numbers)

local function showNumber(pos: Vector3, amount: number, finisher: boolean, taken: boolean)
	local n = nextNumber()
	n.from = pos + Vector3.new((math.random() * 2 - 1) * 0.8, 0.5, 0)
	n.start = os.clock()
	n.label.Text = tostring(amount)
	n.label.TextSize = if finisher then 36 else 28
	n.label.TextColor3 = if taken then rgb(255, 98, 70) else rgb(255, 246, 220)
	n.att.WorldPosition = n.from
	n.bb.Enabled = true
end

---------------------------------------------------------------------------- enemy health bars (24)

local bars = {}
for i = 1, 24 do
	local bb = Instance.new("BillboardGui")
	bb.Name = "EnemyBar" .. i
	bb.Size = UDim2.new(3.2, 0, 0.36, 0)
	bb.StudsOffset = Vector3.new(0, 4.2, 0)
	bb.AlwaysOnTop = false
	bb.Enabled = false
	bb.LightInfluence = 0
	local back = Instance.new("Frame")
	back.Size = UDim2.fromScale(1, 1)
	back.BackgroundColor3 = rgb(30, 24, 22)
	back.BorderSizePixel = 0
	local s = Instance.new("UIStroke")
	s.Thickness = 2
	s.Color = rgb(30, 24, 22)
	s.Parent = back
	local fill = Instance.new("Frame")
	fill.Size = UDim2.fromScale(1, 1)
	fill.BackgroundColor3 = rgb(196, 60, 44)
	fill.BorderSizePixel = 0
	fill.Parent = back
	back.Parent = bb
	bb.Parent = playerGui
	bars[i] = { bb = bb, fill = fill }
end
local lastDamaged: { [Model]: number } = {}

local function updateBars()
	local cam = workspace.CurrentCamera
	local enemies = workspace:FindFirstChild("Enemies")
	if not cam or not enemies then
		return
	end
	local t = os.clock()
	local list = {}
	for _, m in enemies:GetChildren() do
		if m:IsA("Model") and m.PrimaryPart and m:GetAttribute("Action") ~= "Dead" then
			local d = ((m.PrimaryPart :: BasePart).Position - cam.CFrame.Position).Magnitude
			local hp, max = m:GetAttribute("Health") :: number?, m:GetAttribute("MaxHealth") :: number?
			if hp and max and (d <= 40 or t - (lastDamaged[m] or -math.huge) < 4) then
				table.insert(list, { m = m, d = d, f = hp / max })
			end
		end
	end
	table.sort(list, function(a, b)
		return a.d < b.d
	end)
	for i, b in bars do
		local e = list[i]
		if e then
			b.bb.Adornee = e.m.PrimaryPart
			b.fill.Size = UDim2.fromScale(math.clamp(e.f, 0, 1), 1)
			b.bb.Enabled = true
		else
			b.bb.Enabled = false
			b.bb.Adornee = nil
		end
	end
end

---------------------------------------------------------------------------- hit flash (Highlight pool)

local flashes = {}
for i = 1, 4 do
	local h = Instance.new("Highlight")
	h.Name = "HitFlash" .. i
	h.FillColor = rgb(255, 240, 220)
	h.FillTransparency = 0.35
	h.OutlineTransparency = 1
	h.DepthMode = Enum.HighlightDepthMode.Occluded
	h.Enabled = false
	h.Parent = fxFolder
	flashes[i] = h
end
local nextFlash = ring(flashes)

local function enemyNear(pos: Vector3): Model?
	local enemies = workspace:FindFirstChild("Enemies")
	if not enemies then
		return nil
	end
	local best, bestD = nil, 2.5
	for _, m in enemies:GetChildren() do
		if m:IsA("Model") and m.PrimaryPart then
			local d = ((m.PrimaryPart :: BasePart).Position - (pos - Vector3.new(0, 1, 0))).Magnitude
			if d < bestD then
				best, bestD = m, d
			end
		end
	end
	return best
end

local function flash(model: Model)
	local h = nextFlash()
	h.Adornee = model
	h.Enabled = true
	task.delay(0.08, function()
		if h.Adornee == model then
			h.Enabled = false
		end
	end)
end

---------------------------------------------------------------------------- camera shake (4.4)

local shake = { amp = 0, len = 0, start = -math.huge }
local function addShake(amp: number, len: number)
	local t = os.clock()
	local left = shake.amp * (1 - math.clamp((t - shake.start) / math.max(shake.len, 1e-3), 0, 1)) ^ 2
	if amp >= left then
		shake.amp, shake.len, shake.start = amp, len, t
	end
end
RunService:BindToRenderStep("CombatShake", Enum.RenderPriority.Camera.Value + 1, function()
	local cam = workspace.CurrentCamera
	local e = os.clock() - shake.start
	if not cam or e > shake.len then
		return
	end
	local a = shake.amp * (1 - e / shake.len) ^ 2
	local nx = math.noise(e * 24, 0.5) * 2
	local ny = math.noise(0.5, e * 24) * 2
	local roll = math.rad(0.6 * a / 0.1) * math.noise(e * 24, 7.3)
	cam.CFrame = cam.CFrame * CFrame.new(nx * a, ny * a, 0) * CFrame.Angles(0, 0, roll)
end)

---------------------------------------------------------------------------- hits

-- where and when the last arrow landed: an arrow that hits a player already made its sound
local lastArrowAt, lastArrowPos = -math.huge, Vector3.zero

Remotes.HitFx.OnClientEvent:Connect(function(pos: Vector3, amount: number, hit: number, attacker: number, victim: number, isEnemy: boolean)
	local onPlayer = victim ~= 0
	emit(nextSpark(), pos, if onPlayer then 4 elseif hit == 3 then 10 else 6, 0.30)
	if onPlayer then
		if os.clock() - lastArrowAt > 0.25 or (lastArrowPos - pos).Magnitude > 6 then
			Audio.play("sword_hit", pos) -- a Grunt's blade
		end
		if victim == player.UserId then
			showNumber(pos, amount, false, true)
			local char = player.Character
			local hum = char and char:FindFirstChildOfClass("Humanoid")
			if hum and hum.Health <= 0 then
				addShake(0.50, 0.40)
			else
				addShake(0.35, 0.25)
			end
		end
		return
	end
	showNumber(pos, amount, hit == 3, false)
	-- the attacker's weapon decides the clang (the axe has its own)
	local who = Players:GetPlayerByUserId(attacker)
	local char = who and who.Character
	Audio.play(SoundConfig.hit(char and char:GetAttribute("WeaponId")), pos)
	if attacker == player.UserId then
		if hit == 3 then
			addShake(0.30, 0.20)
		else
			addShake(0.10, 0.12)
		end
	end
	if isEnemy then
		local m = enemyNear(pos)
		if m then
			lastDamaged[m] = os.clock()
			flash(m)
			if ((m:GetAttribute("Health") :: number?) or 0) > 0 then
				Audio.play("enemy_hurt", pos) -- the killing blow gets the death cry instead
			end
		end
	end
end)

---------------------------------------------------------------------------- arrows (16)

local arrows = {}
for i = 1, 16 do
	local m = RigBuilder.arrow()
	m.Name = "Arrow" .. i
	local shaft = m.PrimaryPart :: BasePart
	local a0 = Instance.new("Attachment")
	a0.Position = Vector3.new(0, 0.06, 0)
	a0.Parent = shaft
	local a1 = Instance.new("Attachment")
	a1.Position = Vector3.new(0, -0.06, 0)
	a1.Parent = shaft
	local trail = Instance.new("Trail")
	trail.Attachment0 = a0
	trail.Attachment1 = a1
	trail.Lifetime = 0.22
	trail.Color = ColorSequence.new(rgb(240, 232, 210))
	trail.Transparency = NumberSequence.new(0.5, 1)
	trail.LightEmission = 0.2
	trail.Enabled = false
	trail.Parent = shaft
	m:PivotTo(CFrame.new(0, -500, 0))
	m.Parent = fxFolder
	arrows[i] = { model = m, trail = trail, id = 0, live = false, origin = Vector3.zero, dir = Vector3.zero, t0 = 0, maxDist = 0, endAt = -1 }
end
local byId: { [number]: any } = {}

Remotes.ArrowFired.OnClientEvent:Connect(function(id: number, origin: Vector3, dir: Vector3, t0: number, maxDist: number)
	local slot
	for _, a in arrows do
		if not a.live then
			slot = a
			break
		end
	end
	if not slot then
		return
	end
	slot.id, slot.live, slot.origin, slot.dir, slot.t0, slot.maxDist, slot.endAt = id, true, origin, dir, t0, maxDist, -1
	byId[id] = slot
	slot.model:PivotTo(CFrame.lookAt(origin, origin + dir))
	slot.trail.Enabled = true
	Audio.play("arrow_shoot", origin)
end)

local function stopArrow(slot: any, point: Vector3)
	slot.model:PivotTo(CFrame.lookAt(point - slot.dir * 1.2, point - slot.dir * 1.2 + slot.dir))
	slot.trail.Enabled = false
	slot.endAt = os.clock() + 0.15
end

Remotes.ArrowEnded.OnClientEvent:Connect(function(id: number, point: Vector3)
	local slot = byId[id]
	if slot and slot.live and slot.endAt < 0 then
		stopArrow(slot, point)
		Audio.play("arrow_hit", point)
		lastArrowAt, lastArrowPos = os.clock(), point
	end
end)

local function stepArrows()
	local t = now()
	for _, a in arrows do
		if a.live then
			if a.endAt >= 0 then
				if os.clock() >= a.endAt then
					a.live = false
					byId[a.id] = nil
					a.model:PivotTo(CFrame.new(0, -500, 0))
				end
			else
				local d = math.min(ArrowMath.flown(t - a.t0), a.maxDist)
				local p = a.origin + a.dir * d
				a.model:PivotTo(CFrame.lookAt(p, p + a.dir))
				if d >= a.maxDist then
					stopArrow(a, p)
				end
			end
		end
	end
end

---------------------------------------------------------------------------- telegraphs (8)

local tele = {}
for i = 1, 8 do
	local p = Instance.new("Part")
	p.Name = "Telegraph" .. i
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
	p.Material = Enum.Material.Neon
	p.Color = rgb(255, 64, 40)
	p.Transparency = 1
	p.Parent = fxFolder
	tele[i] = p
end
local teleRay = RaycastParams.new()
teleRay.FilterType = Enum.RaycastFilterType.Exclude

local function stepTelegraphs()
	local cam = workspace.CurrentCamera
	local enemies = workspace:FindFirstChild("Enemies")
	local list = {}
	if cam and enemies then
		local t = now()
		for _, m in enemies:GetChildren() do
			local action = m:GetAttribute("Action")
			local tick = m:GetAttribute("ActionTick") :: number?
			local slam = m:GetAttribute("SlamTick") :: number?
			local kind = EnemyAi.KINDS[(m:GetAttribute("Kind") :: string?) or ""] or EnemyAi.KINDS.Grunt
			if m:IsA("Model") and m.PrimaryPart and slam and kind.slamResolve and t - slam < kind.slamResolve then
				-- the boss's slam: a ring the size of the blast, for the whole wind-up
				table.insert(list, { m = m, e = t - slam, action = "Slam", k = kind, d = 0 })
			elseif m:IsA("Model") and m.PrimaryPart and tick and (action == "Windup" or action == "Draw") then
				local e = t - tick
				if (action == "Windup" and e < 0.6) or (action == "Draw" and e >= 0.5 and e < 1.0) then
					table.insert(list, { m = m, e = e, action = action, k = kind, d = ((m.PrimaryPart :: BasePart).Position - cam.CFrame.Position).Magnitude })
				end
			end
		end
	end
	table.sort(list, function(a, b)
		return a.d < b.d
	end)
	teleRay.FilterDescendantsInstances = { fxFolder, workspace:FindFirstChild("Enemies") :: Instance }
	for i, p in tele do
		local e = list[i]
		if e then
			local root = e.m.PrimaryPart :: BasePart
			if e.action == "Windup" or e.action == "Slam" then
				local k = e.k
				local slam = e.action == "Slam"
				local d = if slam then 2 * k.slamRadius else 2 * k.reach
				local span = if slam then k.slamResolve else 0.6
				local u = math.clamp(e.e / span, 0, 1)
				p.Shape = Enum.PartType.Cylinder
				p.Size = Vector3.new(0.06, d * (if slam then 0.4 + 0.6 * u else 1), d * (if slam then 0.4 + 0.6 * u else 1))
				local floor = root.Position - Vector3.new(0, k.hipHeight + 0.95, 0)
				p.CFrame = CFrame.new(floor) * CFrame.Angles(0, 0, math.rad(90))
				p.Transparency = (if slam then 0.75 else 0.9) - 0.35 * u
			else
				p.Shape = Enum.PartType.Block
				local origin = (root.CFrame * CFrame.new(-0.3, 1.25, -1.81)).Position
				local dir = root.CFrame.LookVector
				local hitRes = workspace:Raycast(origin, dir * 40, teleRay)
				local len = if hitRes then (hitRes.Position - origin).Magnitude else 40
				p.Size = Vector3.new(0.12, 0.06, len)
				p.CFrame = CFrame.lookAt(origin, origin + dir) * CFrame.new(0, 0, -len / 2)
				p.Transparency = 0.8 - 0.4 * math.clamp((e.e - 0.5) / 0.5, 0, 1)
			end
		else
			p.Transparency = 1
		end
	end
end

---------------------------------------------------------------------------- skills (skills note): 6 rings, 3 streaks

local function skillPart(name: string, shape: Enum.PartType): BasePart
	local p = Instance.new("Part")
	p.Name = name
	p.Shape = shape
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
	p.Material = Enum.Material.Neon
	p.Transparency = 1
	p.Parent = fxFolder
	return p
end

type SkillSlot = {
	part: BasePart,
	start: number?, -- os.clock() when the effect begins (may be in the future)
	len: number,
	radius: number,
	pos: Vector3,
	dir: Vector3,
	mine: boolean,
	heavy: boolean,
	burst: boolean,
	dash: any,
}
local function skillSlots(n: number, shape: Enum.PartType, name: string): { SkillSlot }
	local list = {}
	for i = 1, n do
		list[i] = {
			part = skillPart(name .. i, shape),
			start = nil,
			len = 0,
			radius = 0,
			pos = Vector3.zero,
			dir = Vector3.zero,
			mine = false,
			heavy = false,
			burst = false,
			dash = nil,
		}
	end
	return list
end
local ringSlots = skillSlots(6, Enum.PartType.Cylinder, "SkillRing")
local streakSlots = skillSlots(3, Enum.PartType.Block, "SkillStreak")
local nextRing, nextStreak = ring(ringSlots), ring(streakSlots)

-- The Warden's slam landing (world note): a wide orange shock ring at its feet, a thud and a shake nearby.
local function bossSlam(pos: Vector3)
	local slot = nextRing()
	slot.start = os.clock()
	slot.len = 0.5
	slot.radius = EnemyAi.KINDS.Warden.slamRadius
	slot.pos = pos + Vector3.new(0, 0.2, 0)
	slot.dir = Vector3.new(0, 0, -1)
	slot.mine = false
	slot.heavy = true
	slot.burst = false
	slot.dash = nil
	slot.part.Color = rgb(255, 120, 40)
	Audio.play("skill_ground_slam", pos)
	local char = player.Character
	local root = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
	if root and (root.Position - pos).Magnitude < 40 then
		addShake(0.45, 0.35)
	end
end

Remotes.SkillFx.OnClientEvent:Connect(function(userId: number, id: string, t0: number, pos: Vector3, lx: number, lz: number)
	if id == "BossSlam" then
		bossSlam(pos)
		return
	end
	local s = Skills.get(id)
	if not s then
		return
	end
	local look = Vector3.new(lx, 0, lz)
	look = if look.Magnitude > 1e-3 then look.Unit else Vector3.new(0, 0, -1)
	local slot = if s.fx.kind == "streak" then nextStreak() else nextRing()
	slot.start = os.clock() + math.max(0, s.fx.at - (now() - t0))
	slot.len = if s.fx.kind == "streak" then 0.5 else 0.35
	slot.radius = s.fx.radius
	slot.pos = if s.fx.kind == "ring" then pos + look * s.ahead - Vector3.new(0, 2.9, 0) else pos - Vector3.new(0, 1.2, 0)
	slot.dir = look
	slot.mine = userId == player.UserId
	slot.heavy = s.heavy
	slot.burst = false
	slot.dash = s
	slot.part.Color = rgb(s.fx.color[1], s.fx.color[2], s.fx.color[3])
	local sound = SoundConfig.skill(id)
	if sound then
		Audio.playIn(slot.start - os.clock(), sound, pos)
	end
end)

local function stepSkillFx()
	local c = os.clock()
	for _, slot in ringSlots do
		local start = slot.start
		if start then
			local e = c - start
			if e >= 0 then
				if not slot.burst then
					slot.burst = true
					emit(nextSpark(), slot.pos + Vector3.new(0, 1, 0), if slot.heavy then 12 else 8, 0.30)
					emit(nextDust(), slot.pos + Vector3.new(0, 0.3, 0), if slot.heavy then 10 else 5, 0.5)
					if slot.mine then
						addShake(if slot.heavy then 0.35 else 0.15, if slot.heavy then 0.25 else 0.15)
					end
				end
				local u = e / slot.len
				if u >= 1 then
					slot.part.Transparency = 1
					slot.start = nil
				else
					local d = 2 * slot.radius * (0.3 + 0.7 * (1 - (1 - u) ^ 2))
					slot.part.Size = Vector3.new(0.08, d, d)
					slot.part.CFrame = CFrame.new(slot.pos) * CFrame.Angles(0, 0, math.rad(90))
					slot.part.Transparency = 0.35 + 0.65 * u
				end
			end
		end
	end
	for _, slot in streakSlots do
		local start = slot.start
		if start then
			local e = c - start
			if e >= 0 then
				local u = e / slot.len
				if u >= 1 then
					slot.part.Transparency = 1
					slot.start = nil
				else
					local len = math.max(0.5, Skills.dashDistance(slot.dash, e))
					slot.part.Size = Vector3.new(0.3, 0.1, len)
					slot.part.CFrame = CFrame.lookAt(slot.pos, slot.pos + slot.dir) * CFrame.new(0, 0, -len / 2)
					slot.part.Transparency = 0.3 + 0.7 * u
				end
			end
		end
	end
end

---------------------------------------------------------------------------- level-up and coins

local levelFx = {}
for i = 1, 2 do
	local att, e = emitterAt("LevelUp" .. i, {
		Lifetime = NumberRange.new(0.9, 0.9),
		Speed = NumberRange.new(10, 16),
		Size = NumberSequence.new(0.35, 0),
		Color = ColorSequence.new(rgb(252, 214, 100)),
		LightEmission = 1,
		EmissionDirection = Enum.NormalId.Top,
		SpreadAngle = Vector2.new(25, 25),
		Rate = 0,
	})
	local function neon(name: string): Part
		local p = Instance.new("Part")
		p.Name = name
		p.Shape = Enum.PartType.Cylinder
		p.Anchored = true
		p.CanCollide = false
		p.CanQuery = false
		p.CanTouch = false
		p.CastShadow = false
		p.Material = Enum.Material.Neon
		p.Color = rgb(252, 214, 100)
		p.Transparency = 1
		p.Parent = fxFolder
		return p
	end
	levelFx[i] = { att = att, e = e, ring = neon("LevelRing"), pillar = neon("LevelPillar") }
end
local nextLevel = ring(levelFx)

Remotes.LevelUp.OnClientEvent:Connect(function(_userId: number, _level: number, pos: Vector3)
	local fx = nextLevel()
	Audio.play("level_up", pos)
	local floor = pos - Vector3.new(0, 3, 0)
	emit(fx, floor, 24, 0.9)
	fx.ring.Size = Vector3.new(0.2, 3, 3)
	fx.ring.CFrame = CFrame.new(floor + Vector3.new(0, 0.1, 0)) * CFrame.Angles(0, 0, math.rad(90))
	fx.ring.Transparency = 0.3
	TweenService:Create(fx.ring, TweenInfo.new(0.6), { Size = Vector3.new(0.2, 10, 10), Transparency = 1 }):Play()
	fx.pillar.Size = Vector3.new(14, 1.5, 1.5)
	fx.pillar.CFrame = CFrame.new(floor + Vector3.new(0, 7, 0)) * CFrame.Angles(0, 0, math.rad(90))
	fx.pillar.Transparency = 0.7
	TweenService:Create(fx.pillar, TweenInfo.new(0.8), { Transparency = 1 }):Play()
end)

local coins = {}
for i = 1, 12 do
	local c = Instance.new("Part")
	c.Name = "Coin" .. i
	-- a low-poly coin (style guide 2.15): a flat gold block turned 45 degrees (the spin below adds to it)
	c.Size = Vector3.new(0.6, 0.12, 0.6)
	c.Material = Enum.Material.SmoothPlastic
	c.Color = rgb(GOLD[1], GOLD[2], GOLD[3])
	c.Reflectance = 0
	c.Anchored = true
	c.CanCollide = false
	c.CanQuery = false
	c.CanTouch = false
	c.CastShadow = false
	c.Transparency = 1
	c.Parent = fxFolder
	coins[i] = { part = c, live = false, start = 0, from = Vector3.zero, to = nil :: BasePart?, spread = Vector3.zero }
end
local nextCoin = ring(coins)

Remotes.CoinDrop.OnClientEvent:Connect(function(pos: Vector3, count: number, userIds: { number })
	local target: BasePart? = nil
	if table.find(userIds, player.UserId) then
		Audio.playIn(0.9, "coin_pickup") -- as they reach you
	end
	for _, id in userIds do
		local p = Players:GetPlayerByUserId(id)
		local root = p and p.Character and p.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if root then
			target = root
			if id == player.UserId then
				break
			end
		end
	end
	for _ = 1, math.min(count, 5) do
		local c = nextCoin()
		c.live = true
		c.start = os.clock()
		c.from = pos
		c.to = target
		local a = math.random() * 2 * math.pi
		c.spread = Vector3.new(math.cos(a) * 2, 3 + math.random() * 1.5, math.sin(a) * 2)
		c.part.Transparency = 0
	end
end)

local function stepCoins()
	local t = os.clock()
	for _, c in coins do
		if c.live then
			local e = t - c.start
			local p
			if e < 0.35 then
				local u = e / 0.35
				p = c.from + c.spread * u - Vector3.new(0, 4 * u * u, 0) * 0.5
			elseif c.to and c.to.Parent and e < 0.95 then
				local u = (e - 0.35) / 0.6
				local mid = c.from + c.spread - Vector3.new(0, 2, 0)
				p = mid:Lerp(c.to.Position, u * u)
			else
				c.live = false
				c.part.Transparency = 1
				continue
			end
			-- on its edge, spinning, turned 45 about its thin axis (a gold diamond)
			c.part.CFrame = CFrame.new(p) * CFrame.Angles(0, e * 12, math.rad(90)) * CFrame.Angles(0, math.rad(45), 0)
		end
	end
end

---------------------------------------------------------------------------- per-character watchers: trails and dust

local function watchRig(model: Model, isPlayer: boolean)
	local trail: Trail? = nil
	-- the trail rides on the held weapon, which is rebuilt on every equip (Kit/Weapon/SwordHandle)
	local attached: Instance? = nil
	local function attach(weapon: Instance)
		if attached == weapon then
			return
		end
		attached = weapon
		local handle = weapon:WaitForChild("SwordHandle", 10) :: BasePart?
		if not handle or weapon.Parent == nil then
			return
		end
		local tr = Instance.new("Trail")
		tr.Attachment0 = handle:FindFirstChild("TrailBase") :: Attachment
		tr.Attachment1 = handle:FindFirstChild("TrailTip") :: Attachment
		tr.Lifetime = 0.18
		tr.MinLength = 0.1
		tr.LightEmission = 0.4
		tr.Color = ColorSequence.new(rgb(230, 236, 246), rgb(200, 210, 230))
		tr.Transparency = NumberSequence.new(0.15, 1)
		tr.WidthScale = NumberSequence.new(1, 0.3)
		tr.Enabled = false
		tr.Parent = handle
		trail = tr
	end
	if isPlayer then
		-- the server rebuilds the whole Kit when the avatar's body parts change, and the Weapon on every equip
		local function watchKit(kit: Instance)
			kit.ChildAdded:Connect(function(c)
				if c.Name == "Weapon" then
					attach(c)
				end
			end)
			local weapon = kit:FindFirstChild("Weapon")
			if weapon then
				attach(weapon)
			end
		end
		model.ChildAdded:Connect(function(c)
			if c.Name == "Kit" then
				watchKit(c)
			end
		end)
		local kit = model:FindFirstChild("Kit")
		if kit then
			watchKit(kit)
		end
	end
	model:GetAttributeChangedSignal("ActionTick"):Connect(function()
		local action = model:GetAttribute("Action")
		local root = model.PrimaryPart or model:FindFirstChild("HumanoidRootPart") :: BasePart?
		if not root then
			return
		end
		local feet = root.Position - Vector3.new(0, 2.8, 0)
		if action == "Dodge" then
			Audio.play("dodge", root.Position)
			emit(nextDust(), feet, 6, 0.5)
			task.delay(0.45, function()
				if root.Parent then
					emit(nextDust(), root.Position - Vector3.new(0, 2.8, 0), 6, 0.5)
				end
			end)
		elseif action == "Dead" and not isPlayer then
			Audio.play("enemy_death", root.Position)
			task.delay(1.0, function()
				emit(nextDust(), root.Position - Vector3.new(0, 2.5, 0), 6, 0.5)
			end)
		elseif Weapons.fromAction(action) then
			local tr = trail
			-- the swing sounds and the trail comes on for the hit's active window, a little longer so the ribbon
			-- trails off
			local id, hit = Weapons.fromAction(action)
			local h = Weapons.hits(id)[hit :: number]
			local on, off = h.activeStart, h.activeEnd + 0.08
			local tick = model:GetAttribute("ActionTick") :: number
			task.delay(math.max(0, on - (now() - tick)), function()
				if model:GetAttribute("ActionTick") == tick then
					if tr then
						tr.Enabled = true
					end
					if root.Parent then
						Audio.play(SoundConfig.swing(id), root.Position)
					end
				end
			end)
			if tr then
				task.delay(math.max(0, off - (now() - tick)), function()
					tr.Enabled = false
				end)
			end
		end
	end)
end

local function onPlayer(p: Player)
	p.CharacterAdded:Connect(function(c)
		watchRig(c, true)
	end)
	if p.Character then
		watchRig(p.Character, true)
	end
end
Players.PlayerAdded:Connect(onPlayer)
for _, p in Players:GetPlayers() do
	onPlayer(p)
end
local enemiesFolder = workspace:WaitForChild("Enemies")
local watched: { [Instance]: boolean } = {}
local function onEnemy(m: Instance)
	if m:IsA("Model") and not watched[m] then
		watched[m] = true -- pooled rigs come back: watch each once
		watchRig(m, false)
	end
end
enemiesFolder.ChildAdded:Connect(onEnemy)
for _, m in enemiesFolder:GetChildren() do
	onEnemy(m)
end

---------------------------------------------------------------------------- frame loop

local slow, fast = 0, 0
local barClock = 0
RunService.RenderStepped:Connect(function(dt)
	local t = os.clock()
	for _, n in numbers do
		local e = t - n.start
		if n.bb.Enabled then
			if e >= 0.7 then
				n.bb.Enabled = false
			else
				local u = e / 0.7
				n.att.WorldPosition = n.from + Vector3.new(0, 3.5 * (1 - (1 - u) ^ 2), 0)
				local fadeU = math.clamp((e - 0.45) / 0.25, 0, 1)
				n.label.TextTransparency = fadeU
				n.label.TextStrokeTransparency = 0.4 + 0.6 * fadeU
			end
		end
	end
	stepArrows()
	stepTelegraphs()
	stepSkillFx()
	stepCoins()
	barClock += dt
	if barClock > 0.2 then
		barClock = 0
		updateBars()
	end
	-- low frame rate: halve the bursts below 40 fps for 3 s, restore above 50
	local fps = 1 / math.max(dt, 1e-3)
	if fps < 40 then
		slow += dt
		fast = 0
	elseif fps > 50 then
		fast += dt
		slow = 0
	end
	if slow > 3 then
		budget.halve = true
	elseif fast > 3 then
		budget.halve = false
	end
end)
