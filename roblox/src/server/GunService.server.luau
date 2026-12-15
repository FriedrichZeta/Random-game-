-- Server side of the guns: the server owns ammo, fire rate, reloads, hits and damage; the
-- client only asks. Notes: docs/superpowers/specs/2026-12-15-zombie-ruins-guns-look.md
-- (sections 2 and 2.1). Ammo lives on the Tool as the attributes Mag, Reserve and
-- Reloading (LoadoutApi creates Mag and Reserve), so each gun keeps its own.
--
-- RemoteEvents (ReplicatedStorage.GunRemotes):
--   Fire      client -> server  (gunId, origin: Vector3, aim: unit Vector3, seed: integer)
--   Reload    client -> server  (gunId)
--   Shot      server -> clients (shooterUserId, gunId, origin, hits, rocketId?)
--               hits = { {pos: Vector3, normal: Vector3, kind: 0 sky | 1 world | 2 body}, ... }
--               (up to 4 entries for the shotgun, otherwise 1). Others get it for their FX
--               and sounds; the shooter already drew his own, except for rockets.
--   HitMarker server -> shooter (kind: "body" | "head" | "kill")
--   AmmoSync  server -> owner   (gunId, mag, reserve, reloading, reloadSeconds)
--   Explode   server -> clients (rocketId, position, normal)

local CollectionService = game:GetService("CollectionService")
local PhysicsService = game:GetService("PhysicsService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Guns = require(Shared.Guns)
local GunLogic = require(Shared.Logic.GunLogic)
local ShotRules = require(Shared.Logic.ShotRules)

---------------------------------------------------------------------------- remotes

local remotes = Instance.new("Folder")
remotes.Name = "GunRemotes"
local function remote(name: string): RemoteEvent
	local r = Instance.new("RemoteEvent")
	r.Name = name
	r.Parent = remotes
	return r
end
local FireRemote = remote("Fire")
local ReloadRemote = remote("Reload")
local ShotRemote = remote("Shot")
local HitMarkerRemote = remote("HitMarker")
local AmmoSyncRemote = remote("AmmoSync")
local ExplodeRemote = remote("Explode")
remotes.Parent = ReplicatedStorage

-- casings (client FX) collide with the world but not with each other
pcall(function()
	PhysicsService:RegisterCollisionGroup("Casings")
	PhysicsService:CollisionGroupSetCollidable("Casings", "Casings", false)
end)

---------------------------------------------------------------------------- per-tool state

type ToolState = { lastShot: number, reloadEnd: number?, token: number, owner: Player, lastSync: number }
local states: { [Tool]: ToolState } = setmetatable({}, { __mode = "k" }) :: any

local function sync(ts: ToolState, tool: Tool, gun)
	local reloading = ts.reloadEnd ~= nil
	AmmoSyncRemote:FireClient(
		ts.owner,
		gun.id,
		tool:GetAttribute("Mag") or 0,
		tool:GetAttribute("Reserve") or 0,
		reloading,
		GunLogic.reloadDuration(gun, tool:GetAttribute("Mag") or 0)
	)
end

local function readAmmo(tool: Tool, ts: ToolState)
	return {
		mag = tool:GetAttribute("Mag") or 0,
		reserve = tool:GetAttribute("Reserve") or 0,
		lastShot = ts.lastShot,
		reloadEnd = ts.reloadEnd,
	}
end

local function writeAmmo(tool: Tool, ts: ToolState, gun, state)
	tool:SetAttribute("Mag", state.mag)
	tool:SetAttribute("Reserve", state.reserve)
	tool:SetAttribute("Reloading", state.reloadEnd ~= nil)
	ts.lastShot = state.lastShot
	ts.reloadEnd = state.reloadEnd
	sync(ts, tool, gun)
end

local function cancelReload(tool: Tool)
	local ts = states[tool]
	if not ts or ts.reloadEnd == nil then
		return
	end
	-- a swap or a death changes nothing in the ammo: the magazine keeps what it had
	ts.reloadEnd = nil
	ts.token += 1
	tool:SetAttribute("Reloading", false)
	local gun = Guns[tool:GetAttribute("GunId")]
	if gun and ts.owner.Parent then
		sync(ts, tool, gun)
	end
end

local function getState(tool: Tool, owner: Player): ToolState
	local ts = states[tool]
	if ts then
		return ts
	end
	ts = { lastShot = -math.huge, reloadEnd = nil, token = 0, owner = owner, lastSync = -math.huge }
	states[tool] = ts
	tool.Unequipped:Connect(function()
		cancelReload(tool)
	end)
	tool.Destroying:Connect(function()
		if ts then
			ts.token += 1
		end
		states[tool] = nil
	end)
	return ts
end

---------------------------------------------------------------------------- the shooter

type Ctx = {
	player: Player,
	character: Model,
	humanoid: Humanoid,
	root: BasePart,
	head: BasePart,
	tool: Tool,
	gun: any,
}

-- The player's alive character and the gun Tool in its hand, or nil.
local function contextOf(player: Player): Ctx?
	local character = player.Character
	if not character then
		return nil
	end
	local humanoid = character:FindFirstChildOfClass("Humanoid")
	local root = character:FindFirstChild("HumanoidRootPart")
	local head = character:FindFirstChild("Head")
	if not humanoid or humanoid.Health <= 0 or not root or not head then
		return nil
	end
	for _, child in character:GetChildren() do
		if child:IsA("Tool") then
			local id = child:GetAttribute("GunId")
			local gun = if type(id) == "string" then Guns[id] else nil
			if gun then
				return {
					player = player,
					character = character,
					humanoid = humanoid,
					root = root :: BasePart,
					head = head :: BasePart,
					tool = child,
					gun = gun,
				}
			end
		end
	end
	return nil
end

local function finishReload(tool: Tool, token: number)
	local ts = states[tool]
	if not ts or ts.token ~= token or ts.reloadEnd == nil then
		return
	end
	local ctx = contextOf(ts.owner)
	if not ctx or ctx.tool ~= tool then
		cancelReload(tool)
		return
	end
	local state = readAmmo(tool, ts)
	state = GunLogic.updateReload(state, ctx.gun, math.max(time(), state.reloadEnd :: number))
	writeAmmo(tool, ts, ctx.gun, state)
end

---------------------------------------------------------------------------- ray casting

-- the Humanoid model a part belongs to (a character, a dummy, a zombie), if any
local function humanoidModel(inst: Instance): (Model?, Humanoid?)
	local m = inst:FindFirstAncestorWhichIsA("Model")
	while m do
		local h = m:FindFirstChildOfClass("Humanoid")
		if h then
			return m, h
		end
		m = m:FindFirstAncestorWhichIsA("Model")
	end
	return nil, nil
end

-- A filter list: the shooter's whole character, plus the accessories of every other
-- player (hats and hair must not catch bullets).
local function filterFor(character: Model): { Instance }
	local list: { Instance } = { character }
	for _, p in Players:GetPlayers() do
		local c = p.Character
		if c and c ~= character then
			for _, child in c:GetChildren() do
				if child:IsA("Accessory") then
					table.insert(list, child)
				end
			end
		end
	end
	return list
end

local function newParams(filter: { Instance }): RaycastParams
	local p = RaycastParams.new()
	p.FilterType = Enum.RaycastFilterType.Exclude
	p.FilterDescendantsInstances = filter
	p.IgnoreWater = true
	return p
end

-- Cast a ray against collidable geometry (and Humanoid bodies). Parts that are not
-- collidable and not part of a Humanoid are skipped, so are dead Humanoids (and with
-- skipHumanoids every Humanoid: used for the rocket's wall check).
local function cast(origin: Vector3, vec: Vector3, filter: { Instance }, skipHumanoids: boolean?): RaycastResult?
	local list = table.clone(filter)
	local params = newParams(list)
	local skips = 0
	local last: RaycastResult? = nil
	while true do
		-- too many skipped parts: treat the shot as blocked by the last one, never as a miss
		if ShotRules.skipOutcome(skips) == "blocked" then
			return last
		end
		local r = workspace:Raycast(origin, vec, params)
		if not r then
			return nil
		end
		last = r
		skips += 1
		local inst = r.Instance
		local model, hum = humanoidModel(inst)
		local skip: Instance? = nil
		if model and hum then
			if skipHumanoids or hum.Health <= 0 then
				skip = model
			end
		elseif not inst.CanCollide then
			skip = inst
		end
		if not skip then
			return r
		end
		table.insert(list, skip)
		params.FilterDescendantsInstances = list
	end
end

---------------------------------------------------------------------------- hits

-- Damage a Humanoid that is not a player. Returns the hit kind ("body" | "head" |
-- "kill") or nil when nothing was damaged.
local function damage(inst: Instance, amount: number, isHead: boolean): string?
	local model, hum = humanoidModel(inst)
	if not model or not hum or hum.Health <= 0 then
		return nil
	end
	if Players:GetPlayerFromCharacter(model) then
		return nil -- no friendly fire; the body only stops the bullet
	end
	hum:TakeDamage(amount)
	if hum.Health <= 0 then
		return "kill"
	end
	return if isHead then "head" else "body"
end

local function toClients(except: Player?, remoteEvent: RemoteEvent, ...)
	for _, p in Players:GetPlayers() do
		if p ~= except then
			remoteEvent:FireClient(p, ...)
		end
	end
end

---------------------------------------------------------------------------- rockets

type Rocket = {
	id: number,
	owner: Player,
	pos: Vector3,
	dir: Vector3,
	flown: number,
	born: number,
	filter: { Instance },
}
-- per player: the earliest time any gun may fire again (survives swaps)
local nextAllowed: { [Player]: number } = setmetatable({}, { __mode = "k" }) :: any

local rockets: { [number]: Rocket } = {}
local rocketCount = 0
local nextRocketId = 0

-- Splash and direct damage at the blast. No friendly fire; the shooter takes a capped
-- share; nothing through walls (a ray from the blast, 1 stud off the surface, to the root).
local function explode(r: Rocket, pos: Vector3, normal: Vector3, hitInst: Instance?)
	local gun = Guns.rocket
	local rk = gun.rocket
	local scale, canHurtShooter = GunLogic.explosionScale(rk, r.flown)
	local center = pos + normal * 1
	local best: string? = nil

	if hitInst then
		best = ShotRules.betterHit(best, damage(hitInst, rk.direct, false))
	end

	local function splashOn(model: Model, role: string)
		local hum = model:FindFirstChildOfClass("Humanoid")
		local root = model:FindFirstChild("HumanoidRootPart") or model.PrimaryPart
		if not hum or not root or hum.Health <= 0 then
			return
		end
		local d = ((root :: BasePart).Position - pos).Magnitude
		local amount = GunLogic.splashDamage(rk, d, role, scale)
		if amount <= 0 then
			return
		end
		if cast(center, (root :: BasePart).Position - center, { model }, true) then
			return -- a wall is in the way
		end
		hum:TakeDamage(amount)
		if role == "zombie" then
			best = ShotRules.betterHit(best, if hum.Health <= 0 then "kill" else "body")
		end
	end

	for _, model in CollectionService:GetTagged("Zombie") do
		if model:IsA("Model") and not Players:GetPlayerFromCharacter(model) then
			splashOn(model, "zombie")
		end
	end
	local ownerChar = r.owner.Character
	if ownerChar and canHurtShooter then
		splashOn(ownerChar, "shooter")
	end

	ExplodeRemote:FireAllClients(r.id, pos, normal)
	if best and r.owner.Parent then
		HitMarkerRemote:FireClient(r.owner, best)
	end
end

local function removeRocket(r: Rocket)
	if rockets[r.id] then
		rockets[r.id] = nil
		rocketCount -= 1
	end
end

RunService.Heartbeat:Connect(function(dt)
	if rocketCount == 0 then
		return
	end
	local gun = Guns.rocket
	local rk = gun.rocket
	local now = time()
	for _, r in rockets do
		if not r.owner.Parent then
			removeRocket(r)
			continue
		end
		local step = math.min(rk.speed * math.min(dt, 0.1), gun.range - r.flown)
		local res = if step > 1e-4 then cast(r.pos, r.dir * step, r.filter) else nil
		if res then
			r.flown += (res.Position - r.pos).Magnitude
			removeRocket(r)
			explode(r, res.Position, res.Normal, res.Instance)
		else
			r.pos += r.dir * step
			r.flown += step
			if r.flown >= gun.range - 1e-6 or now - r.born >= rk.fuse then
				removeRocket(r)
				explode(r, r.pos, -r.dir, nil)
			end
		end
	end
end)

---------------------------------------------------------------------------- firing

local function fire(ctx: Ctx, origin: Vector3, aim: Vector3, seed: number)
	local gun = ctx.gun
	local head = ctx.head.Position
	local vel = ctx.root.AssemblyLinearVelocity
	local speed = Vector3.new(vel.X, 0, vel.Z).Magnitude
	local filter = filterFor(ctx.character)

	-- origin: the muzzle if it is close enough to the head, else the head
	if not ShotRules.originOk((origin - head).Magnitude, speed) then
		origin = head
	end
	-- wall rule: a gun poked through a wall cannot fire through it
	local toOrigin = origin - head
	if toOrigin.Magnitude > 0.01 then
		local wall = cast(head, toOrigin, filter)
		if wall then
			origin = wall.Position - toOrigin.Unit * ShotRules.WALL_BACKOFF
		end
	end

	local airborne = ctx.humanoid.FloorMaterial == Enum.Material.Air
	local spread = GunLogic.currentSpread(gun, speed, airborne, Guns.WALK_SPEED)
	local random = Random.new(seed)
	local rng = function()
		return random:NextNumber()
	end

	if gun.id == "rocket" then
		nextRocketId += 1
		local r: Rocket = {
			id = nextRocketId,
			owner = ctx.player,
			pos = origin,
			dir = aim,
			flown = 0,
			born = time(),
			filter = filter,
		}
		rockets[r.id] = r
		rocketCount += 1
		toClients(nil, ShotRemote, ctx.player.UserId, gun.id, origin, { { origin + aim * gun.range, -aim, 0 } }, r.id)
		return
	end

	local dirs: { { number } }
	if gun.pellets > 1 then
		dirs = GunLogic.pelletFan(aim.X, aim.Y, aim.Z, rng, spread, gun.pellets)
	else
		local x, y, z = GunLogic.coneDirection(aim.X, aim.Y, aim.Z, rng, spread)
		dirs = { { x, y, z } }
	end

	local hits = {}
	local best: string? = nil
	for _, d in dirs do
		local dir = Vector3.new(d[1], d[2], d[3])
		local res = cast(origin, dir * gun.range, filter)
		if res then
			local dist = (res.Position - origin).Magnitude
			local model, hum = humanoidModel(res.Instance)
			local kind = 1
			if model and hum then
				kind = 2
				local isHead = res.Instance.Name == "Head"
				local amount = GunLogic.hitDamage(gun, dist, isHead)
				if amount > 0 then
					best = ShotRules.betterHit(best, damage(res.Instance, amount, isHead))
				end
			end
			table.insert(hits, { dist, res.Position, res.Normal, kind })
		else
			table.insert(hits, { gun.range, origin + dir * gun.range, -dir, 0 })
		end
	end

	-- the others draw the nearest pellets only (the shotgun: 4 of 8)
	table.sort(hits, function(a, b)
		return a[1] < b[1]
	end)
	local drawn = if gun.falloff then gun.falloff.pelletsDrawn else 1
	local out = {}
	for i = 1, math.min(drawn, #hits) do
		out[i] = { hits[i][2], hits[i][3], hits[i][4] }
	end
	toClients(ctx.player, ShotRemote, ctx.player.UserId, gun.id, origin, out)
	if best then
		HitMarkerRemote:FireClient(ctx.player, best)
	end
end

FireRemote.OnServerEvent:Connect(function(player: Player, gunId: any, origin: any, aim: any, seed: any)
	if type(gunId) ~= "string" or typeof(origin) ~= "Vector3" or typeof(aim) ~= "Vector3" or not ShotRules.seedOk(seed) then
		return
	end
	if not ShotRules.isUnit(aim.X, aim.Y, aim.Z) then
		return
	end
	if not (ShotRules.isFiniteNumber(origin.X) and ShotRules.isFiniteNumber(origin.Y) and ShotRules.isFiniteNumber(origin.Z)) then
		return
	end
	local ctx = contextOf(player)
	if not ctx or ctx.gun.id ~= gunId then
		return
	end
	local gun = ctx.gun
	local ts = getState(ctx.tool, player)
	local now = time()
	if not ShotRules.shotAllowed(now, nextAllowed[player] or -math.huge) then
		return
	end

	local state = readAmmo(ctx.tool, ts)
	state = GunLogic.updateReload(state, gun, now)
	-- the rocket cap is checked before any ammo is used
	if gun.id == "rocket" and not GunLogic.canSpawnRocket(gun.rocket, rocketCount) then
		return
	end
	local after, result = GunLogic.fire(state, gun, now)
	if result ~= "ok" then
		if result ~= "rate" and now - ts.lastSync > 0.5 then
			ts.lastSync = now
			sync(ts, ctx.tool, gun) -- the client's count was stale
		end
		return
	end
	nextAllowed[player] = ShotRules.afterShot(nextAllowed[player] or -math.huge, now, gun.interval)
	writeAmmo(ctx.tool, ts, gun, after)
	fire(ctx, origin, aim.Unit, seed)
end)

ReloadRemote.OnServerEvent:Connect(function(player: Player, gunId: any)
	if type(gunId) ~= "string" then
		return
	end
	local ctx = contextOf(player)
	if not ctx or ctx.gun.id ~= gunId then
		return
	end
	local ts = getState(ctx.tool, player)
	local now = time()
	local state = GunLogic.updateReload(readAmmo(ctx.tool, ts), ctx.gun, now)
	local after, result = GunLogic.startReload(state, ctx.gun, now)
	if result ~= "ok" then
		return
	end
	ts.token += 1
	local token = ts.token
	writeAmmo(ctx.tool, ts, ctx.gun, after)
	task.delay((after.reloadEnd :: number) - now + 0.02, finishReload, ctx.tool, token)
end)

-- dying drops any reload (LoadoutApi also destroys the guns)
local function watchCharacter(player: Player, character: Model)
	character.ChildAdded:Connect(function(child)
		if child:IsA("Tool") and child:GetAttribute("GunId") then
			nextAllowed[player] = ShotRules.afterEquip(nextAllowed[player] or -math.huge, time())
		end
	end)
end

local function watchPlayer(player: Player)
	if player.Character then
		watchCharacter(player, player.Character)
	end
	player.CharacterAdded:Connect(function(character)
		watchCharacter(player, character)
		local humanoid = character:WaitForChild("Humanoid", 10) :: Humanoid?
		if humanoid then
			humanoid.Died:Connect(function()
				for tool in states do
					if states[tool] and states[tool].owner == player then
						cancelReload(tool)
					end
				end
			end)
		end
	end)
end
Players.PlayerAdded:Connect(watchPlayer)
for _, p in Players:GetPlayers() do
	watchPlayer(p)
end

print("[ZombieRuins] gun service ready")
