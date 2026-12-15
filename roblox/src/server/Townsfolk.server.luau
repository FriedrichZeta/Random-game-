--!strict
-- Townsfolk walking the sidewalks, and street crime (plan Task 5).
--
-- * `walkers` (24) people walk the sidewalk loops from workspace.CityData "paths"
--   (closed loops: the edge from the last point back to the first is walked too);
--   `walkersBusy` (12) when 4 or more players are in, to protect phones. 60 HP.
-- * Damage is applied by GunService before ServerStorage.ServerHit fires; here the
--   hit only records the attacker. Each NPC dies once (Humanoid.Died, guarded):
--   the body falls, stays bodyT s (anchored and non-colliding after 2 s so it never
--   blocks cars) and is removed; Crime fires for the killer; a coin pile drops
--   (ServerStorage.DropPile, owned by Piles.server).
-- * Refill: every `refill` s, if the crowd is short, one walker spawns at least
--   refillMin from every player and out of their line of sight.
--
-- Produces ServerStorage.Crime (BindableEvent):
--   Crime:Fire(player: Player, kind: "kill" | "copKill", pos: Vector3)
-- Produces ServerStorage.RegisterNpc (BindableEvent), see below: Task 7 registers
-- its cops so they die the same way (cop pile, "copKill").

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerStorage = game:GetService("ServerStorage")
local HttpService = game:GetService("HttpService")
local ServerScriptService = game:GetService("ServerScriptService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Balance = require(Shared:WaitForChild("Balance"))
local Economy = require(Shared:WaitForChild("Logic"):WaitForChild("Economy"))
local NpcRig = require(ServerScriptService:WaitForChild("Server"):WaitForChild("NpcRig"))

local C = Balance.crime
local STUDS = Balance.STUDS_PER_M
local FALL_S = 2 -- a body stops colliding this long after death
local ATTACKER_S = 5 -- a hit this recent counts as the killer when Died fires alone
local STEP_S = 0.25 -- walker steering tick
local SIGHT_STUDS = 400 -- beyond this a spawn counts as out of sight anyway
local WALK_ANIM = "rbxassetid://507777826" -- Roblox's default R15 walk

---------------------------------------------------------------------------
-- Events

local crime = ServerStorage:FindFirstChild("Crime") :: BindableEvent?
if not crime then
	local ev = Instance.new("BindableEvent")
	ev.Name = "Crime"
	ev.Parent = ServerStorage
	crime = ev
end
local Crime = crime :: BindableEvent

local registerNpc = ServerStorage:FindFirstChild("RegisterNpc") :: BindableEvent?
if not registerNpc then
	local ev = Instance.new("BindableEvent")
	ev.Name = "RegisterNpc"
	ev.Parent = ServerStorage
	registerNpc = ev
end
local RegisterNpc = registerNpc :: BindableEvent

local ServerHit = ServerStorage:WaitForChild("ServerHit") :: BindableEvent
local DropPile = ServerStorage:WaitForChild("DropPile") :: BindableEvent

---------------------------------------------------------------------------
-- Sidewalk paths

local cityData = workspace:WaitForChild("CityData")
local function readPaths(): { { Vector3 } }
	local raw = cityData:GetAttribute("paths")
	while type(raw) ~= "string" do
		task.wait(0.5)
		raw = cityData:GetAttribute("paths")
	end
	local out: { { Vector3 } } = {}
	local ok, decoded = pcall(function()
		return HttpService:JSONDecode(raw :: string)
	end)
	if ok and type(decoded) == "table" then
		for _, path in decoded do
			local pts: { Vector3 } = {}
			for _, p in path do
				table.insert(pts, Vector3.new(p.x, p.y, p.z))
			end
			if #pts >= 2 then
				table.insert(out, pts)
			end
		end
	end
	return out
end
local paths = readPaths()
if #paths == 0 then
	warn("[Townsfolk] no sidewalk paths in CityData; no townsfolk")
end

local folder = Instance.new("Folder")
folder.Name = "Townsfolk"
folder.Parent = workspace

local rng = Random.new()

---------------------------------------------------------------------------
-- Walkers

type Walker = {
	model: Model,
	hum: Humanoid,
	root: BasePart,
	path: { Vector3 },
	idx: number, -- index of the point being walked to
	dir: number, -- +1 or -1 around the loop
	side: Vector3, -- a small sideways offset so people don't walk in one line
	dead: boolean,
	lastAttacker: Player?,
	lastHitAt: number,
	lastPos: Vector3,
	stuck: number,
	kind: string, -- "walker" or "cop" (loot kind)
	counted: boolean, -- a crowd walker (counts toward the total, is steered and refilled)
}

local tracked: { [Model]: Walker } = {} -- every NPC whose death is handled here
local walkers: { [Model]: Walker } = {} -- the crowd walkers among them
local aliveCount = 0

local function target(w: Walker): Vector3
	return w.path[w.idx] + w.side
end

local function nextIndex(w: Walker): number
	local n = #w.path
	-- closed loop: after the last point comes the first, and before the first the last
	return ((w.idx - 1 + w.dir) % n) + 1
end

local function playerRoots(): { BasePart }
	local roots = {}
	for _, player in Players:GetPlayers() do
		local char = player.Character
		local root = char and char:FindFirstChild("HumanoidRootPart")
		if root and root:IsA("BasePart") then
			table.insert(roots, root)
		end
	end
	return roots
end

local function wanted(): number
	return if #Players:GetPlayers() >= 4 then C.walkersBusy else C.walkers
end

-- True if pos is at least refillMin from every player and none of them can see it.
local function hidden(pos: Vector3, roots: { BasePart }): boolean
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	local ignore: { Instance } = { folder }
	for _, root in roots do
		if root.Parent then
			table.insert(ignore, root.Parent)
		end
	end
	params.FilterDescendantsInstances = ignore
	local eyeUp = Vector3.new(0, 4, 0)
	for _, root in roots do
		local d = (root.Position - pos).Magnitude
		if d < Balance.studs.refillMin then
			return false
		end
		if d < SIGHT_STUDS then
			local from = root.Position + Vector3.new(0, 1.5, 0)
			local to = pos + eyeUp
			if not workspace:Raycast(from, to - from, params) then
				return false -- a clear line: they would see it appear
			end
		end
	end
	return true
end

-- A random spot on a random sidewalk loop: (path, index of the segment's end, point).
local function randomSpot(): ({ Vector3 }, number, Vector3)
	local path = paths[rng:NextInteger(1, #paths)]
	local i = rng:NextInteger(1, #path)
	local j = (i % #path) + 1 -- the closing edge (last -> first) is a segment too
	local pos = path[i]:Lerp(path[j], rng:NextNumber())
	return path, j, pos
end

local function startWalkAnim(hum: Humanoid, speed: number)
	if hum.RigType ~= Enum.HumanoidRigType.R15 then
		return
	end
	pcall(function()
		local animator = hum:FindFirstChildOfClass("Animator")
		if not animator then
			animator = Instance.new("Animator")
			animator.Parent = hum
		end
		local anim = Instance.new("Animation")
		anim.AnimationId = WALK_ANIM
		local track = (animator :: Animator):LoadAnimation(anim)
		track.Looped = true
		track:Play(0.2)
		track:AdjustSpeed(speed / 14.5) -- the default walk matches about 14.5 studs/s
	end)
end

local die: (w: Walker, attacker: Player?) -> ()

-- Starts handling an NPC's death (and, for crowd walkers, counting it).
local function watch(w: Walker)
	tracked[w.model] = w
	if w.counted then
		walkers[w.model] = w
		aliveCount += 1
	end
	w.hum.Died:Connect(function()
		-- deferred, so a ServerHit queued for the killing shot records the killer first
		task.defer(die, w, nil)
	end)
	-- removed without dying (another script, a fall out of the world): forget it so
	-- the crowd count stays right and the walker is refilled
	w.model.Destroying:Connect(function()
		if not w.dead then
			w.dead = true
			tracked[w.model] = nil
			if walkers[w.model] then
				walkers[w.model] = nil
				aliveCount -= 1
			end
		end
	end)
end

local function spawnWalker(path: { Vector3 }, idx: number, pos: Vector3): Walker?
	local ok, model = pcall(NpcRig.townsfolk, rng)
	if not ok or not model then
		warn("[Townsfolk] could not build a walker: " .. tostring(model))
		return nil
	end
	local hum = model:FindFirstChildOfClass("Humanoid") :: Humanoid
	local root = (model.PrimaryPart or model:FindFirstChild("HumanoidRootPart")) :: BasePart?
	if not root then
		model:Destroy()
		return nil
	end
	hum.MaxHealth = C.hp
	hum.Health = C.hp
	local speed = rng:NextNumber(1.15, 1.6) * STUDS
	hum.WalkSpeed = speed

	local dir = if rng:NextNumber() < 0.5 then 1 else -1
	local w: Walker = {
		model = model,
		hum = hum,
		root = root,
		path = path,
		idx = idx,
		dir = 1,
		side = Vector3.new(rng:NextNumber(-2.5, 2.5), 0, rng:NextNumber(-2.5, 2.5)),
		dead = false,
		lastAttacker = nil,
		lastHitAt = -math.huge,
		lastPos = pos,
		stuck = 0,
		kind = "walker",
		counted = true,
	}
	if dir < 0 then
		-- walking the other way: head for the segment's start instead
		w.dir = -1
		w.idx = ((idx - 2) % #path) + 1
	end

	-- stand it on the sidewalk, facing where it walks
	local pivot = model:GetPivot()
	local bbCf, bbSize = model:GetBoundingBox()
	local above = pivot.Position.Y - (bbCf.Position.Y - bbSize.Y / 2)
	local spot = pos + w.side
	local look = target(w)
	local at = Vector3.new(spot.X, pos.Y + above + 0.05, spot.Z)
	local face = Vector3.new(look.X, at.Y, look.Z)
	if (face - at).Magnitude < 0.1 then
		face = at + Vector3.new(0, 0, -1)
	end
	model:PivotTo(CFrame.lookAt(at, face))
	model.ModelStreamingMode = Enum.ModelStreamingMode.Atomic -- never half a person
	model.Parent = folder
	pcall(function()
		root:SetNetworkOwner(nil)
	end)

	watch(w)
	hum:MoveTo(target(w))
	startWalkAnim(hum, speed)
	return w
end

---------------------------------------------------------------------------
-- Death

local function groundBelow(pos: Vector3): Vector3
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	local ignore: { Instance } = { folder }
	local piles = workspace:FindFirstChild("Piles")
	if piles then
		table.insert(ignore, piles)
	end
	for _, player in Players:GetPlayers() do
		if player.Character then
			table.insert(ignore, player.Character)
		end
	end
	params.FilterDescendantsInstances = ignore
	local hit = workspace:Raycast(pos + Vector3.new(0, 2, 0), Vector3.new(0, -30, 0), params)
	if hit then
		return hit.Position
	end
	return Vector3.new(pos.X, 0, pos.Z)
end

die = function(w: Walker, attacker: Player?)
	if w.dead then
		return
	end
	w.dead = true
	tracked[w.model] = nil
	if walkers[w.model] then
		walkers[w.model] = nil
		aliveCount -= 1
	end

	if not attacker and w.lastAttacker and os.clock() - w.lastHitAt <= ATTACKER_S then
		attacker = w.lastAttacker
	end
	if attacker and attacker.Parent ~= Players then
		attacker = nil -- left meanwhile
	end

	local pos = w.root.Position
	local isCop = w.kind == "cop" or w.model:GetAttribute("Cop") == true
	local kind = if isCop then "cop" else "walker"
	local amount, rich = Economy.lootRoll(function()
		return rng:NextNumber()
	end, kind, Balance)
	local look = if isCop then "cop" elseif rich then "rich" else "normal"
	DropPile:Fire(groundBelow(pos), amount, look)

	if attacker then
		Crime:Fire(attacker, if isCop then "copKill" else "kill", pos)
	end

	-- the body: falls (BreakJointsOnDeath), then stops colliding, then goes. Limbs
	-- and hair collide while falling so they land on the ground instead of sinking.
	local model = w.model
	for _, d in model:GetDescendants() do
		if d:IsA("BasePart") then
			if d.Name ~= "HumanoidRootPart" then
				d.CanCollide = true
			end
			pcall(function()
				d:SetNetworkOwner(nil)
			end)
		end
	end
	task.delay(FALL_S, function()
		if not model.Parent then
			return
		end
		for _, d in model:GetDescendants() do
			if d:IsA("BasePart") then
				d.Anchored = true
				d.CanCollide = false
				d.CanTouch = false
				-- landed: shots and the aim ray pass through, so a body on the pavement
				-- doesn't soak up bullets meant for the people beside it
				d.CanQuery = false
			end
		end
	end)
	task.delay(C.bodyT, function()
		model:Destroy()
	end)
end

ServerHit.Event:Connect(function(attacker: Player, victimModel: Model, _dmg: number, _isHead: boolean, _pos: Vector3)
	-- the damage is already applied (GunService); only record who did it
	local w = tracked[victimModel]
	if not w or w.dead then
		return
	end
	w.lastAttacker = attacker
	w.lastHitAt = os.clock()
	if w.hum.Health <= 0 then
		die(w, attacker)
	end
end)

---------------------------------------------------------------------------
-- RegisterNpc: other scripts' NPCs (Task 7 cops) get the same death handling
--   RegisterNpc:Fire(model: Model, opts: { kind: "cop" | "walker" }?)
-- Last-attacker tracking, loot (kind "cop": a cop pile), Crime ("copKill" for cops),
-- body fall and cleanup. Not counted toward the crowd and never refilled; the
-- caller spawns, moves and parents the model (parent it before firing). Fire only
-- once RegisterNpc:GetAttribute("Ready") is true (wait on its attribute signal).

RegisterNpc.Event:Connect(function(model: any, opts: any)
	if typeof(model) ~= "Instance" or not model:IsA("Model") or tracked[model] then
		return
	end
	local hum = model:FindFirstChildOfClass("Humanoid")
	local root = model.PrimaryPart or model:FindFirstChild("HumanoidRootPart")
	if not hum or not root or not root:IsA("BasePart") then
		warn("[Townsfolk] RegisterNpc: " .. model:GetFullName() .. " has no Humanoid or root part")
		return
	end
	local kind = if type(opts) == "table" and opts.kind == "cop" then "cop" else "walker"
	watch({
		model = model,
		hum = hum,
		root = root,
		path = {},
		idx = 1,
		dir = 1,
		side = Vector3.zero,
		dead = hum.Health <= 0,
		lastAttacker = nil,
		lastHitAt = -math.huge,
		lastPos = root.Position,
		stuck = 0,
		kind = kind,
		counted = false,
	})
end)
-- A BindableEvent fired before anyone listens is lost: callers wait for this.
RegisterNpc:SetAttribute("Ready", true)

---------------------------------------------------------------------------
-- Steering: walk point to point around the loop

local function step(w: Walker)
	if w.dead or not w.model.Parent then
		return
	end
	local pos = w.root.Position
	local goal = target(w)
	local flat = Vector3.new(goal.X - pos.X, 0, goal.Z - pos.Z)
	if flat.Magnitude < 2 then
		w.idx = nextIndex(w)
		goal = target(w)
		w.stuck = 0
	else
		-- stuck against something (a car, a player): turn around
		local moved = Vector3.new(pos.X - w.lastPos.X, 0, pos.Z - w.lastPos.Z).Magnitude
		if moved < 0.2 then
			w.stuck += STEP_S
			if w.stuck > 1.6 then
				w.dir = -w.dir
				w.idx = nextIndex(w)
				goal = target(w)
				w.stuck = 0
			end
		else
			w.stuck = 0
		end
	end
	w.lastPos = pos
	-- calling MoveTo again keeps it going past the 8 s MoveTo timeout
	w.hum:MoveTo(goal)
end

task.spawn(function()
	while true do
		task.wait(STEP_S)
		for _, w in walkers do
			step(w)
		end
	end
end)

---------------------------------------------------------------------------
-- Fill and refill

-- When the server is busy (4+ players), remove one walker nobody can see.
local function trimOne(roots: { BasePart })
	for model, w in walkers do
		if not w.dead and hidden(w.root.Position, roots) then
			model:Destroy() -- Destroying takes it out of the count
			return
		end
	end
end

local function refillOne(): boolean
	local roots = playerRoots()
	for _ = 1, 30 do
		local path, idx, pos = randomSpot()
		if #roots == 0 or hidden(pos, roots) then
			return spawnWalker(path, idx, pos) ~= nil
		end
	end
	return false
end

-- First crowd: anywhere (players are rarely in yet), a few per frame.
task.spawn(function()
	if #paths == 0 then
		return
	end
	for i = 1, wanted() do
		local path, idx, pos = randomSpot()
		local roots = playerRoots()
		if #roots > 0 and not hidden(pos, roots) then
			refillOne()
		else
			spawnWalker(path, idx, pos)
		end
		if i % 4 == 0 then
			task.wait()
		end
	end

	while true do
		task.wait(C.refill)
		local want = wanted()
		if aliveCount < want then
			refillOne()
		elseif aliveCount > want then
			trimOne(playerRoots())
		end
	end
end)
