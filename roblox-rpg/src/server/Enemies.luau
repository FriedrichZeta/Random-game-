--!strict
-- EnemyService (look notes 4.3, 5.5 to 5.8): pooled Grunts and Archers, a 10 Hz AI loop on the server,
-- server-only arrows, the training dummy, kills and rewards.
local RunService = game:GetService("RunService")
local ServerStorage = game:GetService("ServerStorage")

local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Shared")
local ArenaLayout = require(Shared.Logic.ArenaLayout)
local CombatLogic = require(Shared.Logic.CombatLogic)
local EnemyAi = require(Shared.Logic.EnemyAi)
local ArrowMath = require(Shared.Logic.ArrowMath)
local Progression = require(Shared.Logic.Progression)
local RigBuilder = require(Shared.RigBuilder)
local Net = require(script.Parent.Net)
local Progress = require(script.Parent.Progress)

local Enemies = {}

local PER_PIT = { "Grunt", "Grunt", "Archer" }
local CAP = 24
local POOL_SIZE = { Grunt = 16, Archer = 8 }
local DEATH_RETURN = 2.8
local DUMMY_RESET = 4

local fighters: any

local folder = Instance.new("Folder")
folder.Name = "Enemies"
folder.Parent = workspace
local storage = Instance.new("Folder")
storage.Name = "EnemyPool"
storage.Parent = ServerStorage

type Rec = {
	id: number,
	kind: string,
	model: Model,
	root: BasePart,
	hum: Humanoid,
	pit: any,
	ai: EnemyAi.State,
	health: number,
	maxHealth: number,
	damageBy: { [Player]: number },
	alive: boolean,
	resolved: boolean,
	lockPos: Vector3?,
	knockVel: Vector3?,
	knockUntil: number,
	pos: Vector3,
}

local pools: { [string]: { Model } } = { Grunt = {}, Archer = {} }
local live: { Rec } = {}
local nextId = 0
local dummy: Model? = nil
local dummyHit: BasePart? = nil
local dummyLastHit = 0

local function now(): number
	return workspace:GetServerTimeNow()
end

local function setAction(rec: Rec, action: string)
	rec.model:SetAttribute("Action", action)
	rec.model:SetAttribute("ActionTick", now())
end

local function publishHealth(rec: Rec)
	rec.model:SetAttribute("Health", math.max(0, rec.health))
	rec.model:SetAttribute("MaxHealth", rec.maxHealth)
end

---------------------------------------------------------------------------- spawning

local function take(kind: string): Model
	local pool = pools[kind]
	local m = table.remove(pool)
	if m then
		return m
	end
	return RigBuilder.enemy(kind, CFrame.new(0, -200, 0))
end

local function pitSpawn(pit: any): Vector3
	local pitModel = workspace:FindFirstChild("Arena") and workspace.Arena:FindFirstChild(pit.name, true)
	if pitModel and pitModel:GetAttribute("SpawnPoint") then
		return pitModel:GetAttribute("SpawnPoint") :: Vector3
	end
	return Vector3.new(pit.x, 1.06, pit.z)
end

local function spawnAt(kind: string, pit: any)
	if #live >= CAP then
		return
	end
	local model = take(kind)
	local spawn = pitSpawn(pit)
	local k = EnemyAi.KINDS[kind]
	-- spread the three around the pit centre
	local count = 0
	for _, r in live do
		if r.pit == pit then
			count += 1
		end
	end
	local ang = count * 2.1
	local at = spawn + Vector3.new(math.cos(ang) * 2.5, 1 + k.hipHeight, math.sin(ang) * 2.5)
	model:PivotTo(CFrame.new(at))
	;(model.PrimaryPart :: BasePart).CanCollide = true
	for _, d in model:GetDescendants() do
		if d:IsA("BasePart") and d.Name ~= "HumanoidRootPart" and d.Transparency > 0.99 and d.Name:sub(1, 4) ~= "Nock" then
			d.Transparency = 0
		end
	end
	nextId += 1
	local hum = model:FindFirstChildOfClass("Humanoid") :: Humanoid
	local rec: Rec = {
		id = nextId,
		kind = kind,
		model = model,
		root = model.PrimaryPart :: BasePart,
		hum = hum,
		pit = pit,
		ai = EnemyAi.new(kind),
		health = k.health,
		maxHealth = k.health,
		damageBy = {},
		alive = true,
		resolved = true,
		lockPos = nil,
		knockVel = nil,
		knockUntil = 0,
		pos = at,
	}
	hum.WalkSpeed = k.speed
	hum.AutoRotate = true
	model:SetAttribute("Kind", kind)
	model:SetAttribute("EnemyId", rec.id)
	publishHealth(rec)
	setAction(rec, "Idle")
	model.Parent = folder
	rec.root:SetNetworkOwner(nil)
	table.insert(live, rec)
end

local function despawn(rec: Rec)
	local i = table.find(live, rec)
	if i then
		table.remove(live, i)
	end
	rec.model.Parent = storage
	table.insert(pools[rec.kind], rec.model)
	local pit, kind = rec.pit, rec.kind
	task.delay(EnemyAi.RESPAWN, function()
		spawnAt(kind, pit)
	end)
end

---------------------------------------------------------------------------- damage

local function kill(rec: Rec)
	rec.alive = false
	rec.root.CanCollide = false
	rec.hum:MoveTo(rec.root.Position)
	setAction(rec, "Dead")
	local earners = Progression.earners(rec.damageBy, rec.maxHealth)
	Progress.award(earners, rec.kind, rec.root.Position)
	task.delay(DEATH_RETURN, function()
		despawn(rec)
	end)
end

-- Targets the players' swings can hit: enemies and the dummy. { id, pos, rec?, dummy? }
function Enemies.hittable(): { any }
	local list = {}
	for _, rec in live do
		if rec.alive then
			table.insert(list, { id = rec, pos = rec.root.Position, rec = rec })
		end
	end
	if dummyHit then
		table.insert(list, { id = dummyHit, pos = (dummyHit :: BasePart).Position, dummy = true })
	end
	return list
end

function Enemies.rayIgnore(): { Instance }
	local list: { Instance } = { folder }
	if dummy then
		table.insert(list, dummy :: Model)
	end
	return list
end

-- `knock` (a skill, or the weapon's hit) overrides the sword hit's knockback; hit 3 means a heavy hit (stagger, big effects).
function Enemies.damage(target: any, amount: number, player: Player, hit: number, from: Vector3, knock: any?)
	local t = now()
	local h: any = knock or CombatLogic.HITS[hit]
	if target.dummy then
		local d = dummy :: Model
		local hp = (d:GetAttribute("Health") :: number) - amount
		if hp <= 0 then
			hp = d:GetAttribute("MaxHealth") :: number
		end
		d:SetAttribute("Health", hp)
		d:SetAttribute("HitTick", t)
		dummyLastHit = t
		Net.HitFx:FireAllClients(target.pos, amount, hit, player.UserId, 0, true)
		return
	end
	local rec = target.rec :: Rec
	if not rec.alive then
		return
	end
	rec.health -= amount
	rec.damageBy[player] = (rec.damageBy[player] or 0) + amount
	publishHealth(rec)
	Net.HitFx:FireAllClients(rec.root.Position + Vector3.new(0, 1, 0), amount, hit, player.UserId, 0, true)
	if rec.health <= 0 then
		kill(rec)
		return
	end
	local reaction, _ = EnemyAi.onHit(rec.ai, t, hit == 3)
	if reaction == "Stagger" then
		rec.resolved = true
	end
	local mode = rec.ai.mode
	if mode ~= "attack" then
		setAction(rec, reaction)
	else
		-- a Grunt flinching in its wind-up keeps the wind-up; the flinch shows as a hit flash only
		rec.model:SetAttribute("FlinchTick", t)
	end
	local d = Vector3.new(rec.root.Position.X - from.X, 0, rec.root.Position.Z - from.Z)
	if d.Magnitude > 1e-3 then
		rec.knockVel = d.Unit * (h.knockback / h.knockTime)
		rec.knockUntil = t + h.knockTime
	end
end

---------------------------------------------------------------------------- the AI

local clearParams = RaycastParams.new()
clearParams.FilterType = Enum.RaycastFilterType.Exclude

local function bowOrigin(rec: Rec): Vector3
	return (rec.root.CFrame * CFrame.new(-0.3, 1.25, -1.81)).Position
end

local function aiTick()
	local t = now()
	local bodies = fighters.bodies()
	local targets = {}
	for _, b in bodies do
		table.insert(targets, { id = b.player, x = b.pos.X, z = b.pos.Z, alive = true, pos = b.pos })
	end
	clearParams.FilterDescendantsInstances = fighters.rayParams.FilterDescendantsInstances
	for _, rec in live do
		if rec.alive then
			if rec.root:GetNetworkOwner() ~= nil then
				rec.root:SetNetworkOwner(nil)
			end
			local p = rec.root.Position
			rec.pos = p
			local ctx = {
				x = p.X,
				z = p.Z,
				px = rec.pit.x,
				pz = rec.pit.z,
				targets = targets,
				clearShot = function(tg)
					local o = bowOrigin(rec)
					return workspace:Raycast(o, tg.pos - o, clearParams) == nil
				end,
			}
			local k = EnemyAi.KINDS[rec.kind]
			local cmd = EnemyAi.step(rec.ai, t, ctx)
			if cmd.heal and rec.health < rec.maxHealth then
				rec.health = math.min(rec.maxHealth, rec.health + rec.maxHealth / EnemyAi.HEAL_TIME * EnemyAi.TICK)
				rec.damageBy = if rec.health >= rec.maxHealth then {} else rec.damageBy
				publishHealth(rec)
			end
			if cmd.start then
				rec.resolved = false
				rec.lockPos = nil
				rec.hum:MoveTo(p)
				setAction(rec, cmd.start)
			end
			if rec.ai.mode == "attack" or rec.ai.mode == "react" then
				rec.hum:MoveTo(p)
				rec.hum.AutoRotate = false
				if cmd.face then
					rec.root.CFrame = CFrame.lookAt(p, Vector3.new(cmd.face[1], p.Y, cmd.face[2]))
				end
			else
				rec.hum.AutoRotate = true
				rec.hum.WalkSpeed = cmd.speed
				if cmd.goal then
					rec.hum:MoveTo(Vector3.new(cmd.goal[1], p.Y, cmd.goal[2]))
				end
				local moving = cmd.goal ~= nil
					and t >= rec.knockUntil
					and Vector2.new(cmd.goal[1] - p.X, cmd.goal[2] - p.Z).Magnitude > 2
				local stuck = EnemyAi.stuck(rec.ai, t, p.X, p.Z, moving)
				if stuck == "jump" then
					rec.hum.Jump = true
				elseif stuck == "giveUp" then
					if rec.ai.mode == "return" then
						-- wedged on the way home: put it back in its pit
						local home = pitSpawn(rec.pit) + Vector3.new(0, 1 + k.hipHeight, 0)
						rec.model:PivotTo(CFrame.new(home) * rec.root.CFrame.Rotation)
					else
						EnemyAi.giveUp(rec.ai)
					end
				end
				local mv = rec.model:GetAttribute("Action")
				if mv ~= "Idle" and t - ((rec.model:GetAttribute("ActionTick") :: number?) or 0) > k.clip then
					setAction(rec, "Idle")
				end
			end
			-- the Archer's aim locks 0.75 s into the draw
			if rec.kind == "Archer" and rec.ai.mode == "attack" and rec.lockPos == nil and t - rec.ai.actionStart >= k.trackUntil then
				local tg = rec.ai.target
				for _, c in targets do
					if tg and c.id == tg.id then
						rec.lockPos = c.pos
					end
				end
			end
		end
	end
	-- the dummy resets after 4 s without a hit
	if dummy and t - dummyLastHit > DUMMY_RESET then
		local d = dummy :: Model
		if d:GetAttribute("Health") ~= d:GetAttribute("MaxHealth") then
			d:SetAttribute("Health", d:GetAttribute("MaxHealth"))
		end
	end
end

---------------------------------------------------------------------------- resolves and arrows

type Arrow = { id: number, origin: Vector3, dir: Vector3, t0: number, last: Vector3, shooter: Rec }
local arrows: { Arrow } = {}
local arrowId = 0

local function resolveGrunt(rec: Rec)
	local k = EnemyAi.KINDS.Grunt
	local p = rec.root.Position
	local look = rec.root.CFrame.LookVector
	local t = now()
	for _, b in fighters.bodies() do
		local bp = b.pos
		if
			CombatLogic.inArc(p.X, p.Z, look.X, look.Z, bp.X, bp.Z, k.reach, k.halfAngle)
			and math.abs(bp.Y - p.Y) < 6
			and not fighters.isInvulnerable(b.player, t)
			and not EnemyAi.inRect(bp.X, bp.Z, 0)
			and workspace:Raycast(p, bp - p, clearParams) == nil
		then
			fighters.damagePlayer(b.player, k.damage, p, k.knockback, k.knockTime)
		end
	end
end

local function fireArrow(rec: Rec)
	local origin = bowOrigin(rec)
	local aim = rec.lockPos or (origin + rec.root.CFrame.LookVector * 10)
	local dir = aim - origin
	if dir.Magnitude < 1e-3 then
		return
	end
	dir = dir.Unit
	arrowId += 1
	local a = { id = arrowId, origin = origin, dir = dir, t0 = now(), last = origin, shooter = rec }
	table.insert(arrows, a)
	Net.ArrowFired:FireAllClients(a.id, origin, dir, a.t0, ArrowMath.RANGE)
end

local function endArrow(i: number, point: Vector3)
	local a = arrows[i]
	arrows[i] = arrows[#arrows]
	arrows[#arrows] = nil
	Net.ArrowEnded:FireAllClients(a.id, point)
end

local function stepArrows(t: number)
	local bodies = nil
	local i = 1
	while i <= #arrows do
		local a = arrows[i]
		local flown = ArrowMath.flown(t - a.t0)
		local p = a.origin + a.dir * flown
		local ended = false
		local hit = workspace:Raycast(a.last, p - a.last, clearParams)
		local stop = if hit then hit.Position else p
		bodies = bodies or fighters.bodies()
		for _, b in bodies do
			local bp = b.pos
			if
				not fighters.isInvulnerable(b.player, t)
				and ArrowMath.hits(a.last.X, a.last.Y, a.last.Z, stop.X, stop.Y, stop.Z, bp.X, bp.Y, bp.Z)
			then
				local k = EnemyAi.KINDS.Archer
				-- end the arrow first: clients hear its landing before the hit, so the hit doesn't add a blade clang
				endArrow(i, bp)
				fighters.damagePlayer(b.player, k.damage, a.last, k.knockback, k.knockTime)
				ended = true
				break
			end
		end
		if not ended then
			if hit or flown >= ArrowMath.RANGE or EnemyAi.inRect(stop.X, stop.Z, 2) then
				endArrow(i, stop)
			else
				a.last = p
				i += 1
			end
		end
	end
end

local function heartbeat()
	local t = now()
	for _, rec in live do
		if rec.alive then
			if not rec.resolved and EnemyAi.resolves(rec.ai, t) then
				rec.resolved = true
				if rec.kind == "Grunt" then
					resolveGrunt(rec)
				else
					fireArrow(rec)
				end
			end
			if rec.knockVel and t < rec.knockUntil then
				local v = rec.knockVel :: Vector3
				rec.root.AssemblyLinearVelocity = Vector3.new(v.X, rec.root.AssemblyLinearVelocity.Y, v.Z)
			elseif rec.knockVel then
				rec.knockVel = nil
			end
		end
	end
	stepArrows(t)
end

---------------------------------------------------------------------------- start

function Enemies.init(fighterService: any)
	fighters = fighterService
	-- pools are made once, up front (look notes 7: nothing is created during play)
	for kind, n in POOL_SIZE do
		for _ = 1, n do
			local m = RigBuilder.enemy(kind, CFrame.new(0, -200, 0))
			m.Parent = storage
			table.insert(pools[kind], m)
		end
	end
	local arena = workspace:WaitForChild("Arena")
	dummy = arena:FindFirstChild("TrainingDummy", true) :: Model?
	if dummy then
		dummyHit = (dummy :: Model):FindFirstChild("DummyHit") :: BasePart?
	end
	fighters.refreshFilter()
	for _, pit in ArenaLayout.features().pits do
		for _, kind in PER_PIT do
			spawnAt(kind, pit)
		end
	end
	fighters.refreshFilter()
	task.spawn(function()
		while true do
			task.wait(EnemyAi.TICK)
			aiTick()
		end
	end)
	RunService.Heartbeat:Connect(heartbeat)
end

return Enemies
