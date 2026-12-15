--!strict
-- CombatService: the players' side of combat (look notes 4.1, 4.2, 5.7, 5.8).
-- The server owns the combo, stamina, dodge, i-frames, hit tests and damage. Clients only ask.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")

local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Shared")
local CombatLogic = require(Shared.Logic.CombatLogic)
local RateLimit = require(Shared.Logic.RateLimit)
local EnemyAi = require(Shared.Logic.EnemyAi)
local TownLayout = require(Shared.Logic.TownLayout)
local RigBuilder = require(Shared.RigBuilder)
local Net = require(script.Parent.Net)
local Progress = require(script.Parent.Progress)

local Fighters = {}

local DODGE = CombatLogic.DODGE
local NEVER = -math.huge

type Swing = { hit: number, start: number, struck: { [any]: boolean } }
type State = {
	combo: CombatLogic.Combo,
	stamina: CombatLogic.Stamina,
	dodgeStart: number,
	dodgeFrom: Vector3?,
	swing: Swing?,
	attackRL: any,
	dodgeRL: any,
	lastPos: Vector3?,
	dead: boolean,
	character: Model?,
	root: BasePart?,
	humanoid: Humanoid?,
}

local states: { [Player]: State } = {}
local enemies: any -- set by init (the EnemyService)

local function now(): number
	return workspace:GetServerTimeNow()
end

local function setAction(st: State, action: string, dir: number?)
	local char = st.character
	if not char then
		return
	end
	char:SetAttribute("Action", action)
	char:SetAttribute("ActionTick", now())
	if dir then
		char:SetAttribute("ActionDir", dir)
	end
end

local function publishStamina(st: State)
	local char = st.character
	if char then
		char:SetAttribute("StaminaValue", st.stamina.value)
		char:SetAttribute("StaminaSpend", if st.stamina.lastSpend == NEVER then 0 else st.stamina.lastSpend)
	end
end

local function newState(): State
	return {
		combo = CombatLogic.newCombo(),
		stamina = CombatLogic.newStamina(),
		dodgeStart = NEVER,
		dodgeFrom = nil,
		swing = nil,
		attackRL = RateLimit.new(6),
		dodgeRL = RateLimit.new(3),
		lastPos = nil,
		dead = false,
		character = nil,
		root = nil,
		humanoid = nil,
	}
end

local function alive(st: State): boolean
	return not st.dead and st.humanoid ~= nil and (st.humanoid :: Humanoid).Health > 0 and st.root ~= nil
end

function Fighters.isInvulnerable(player: Player, t: number): boolean
	local st = states[player]
	return st ~= nil and CombatLogic.isInvulnerable(st.dodgeStart, t)
end

-- Live player bodies for the enemies: { player, root, pos }
function Fighters.bodies(): { any }
	local list = {}
	for player, st in states do
		if alive(st) then
			table.insert(list, { player = player, root = st.root, pos = (st.root :: BasePart).Position })
		end
	end
	return list
end

-- An enemy hits a player. Returns true if it landed.
function Fighters.damagePlayer(player: Player, amount: number, from: Vector3, knock: number, knockTime: number): boolean
	local st = states[player]
	if not st or not alive(st) then
		return false
	end
	local t = now()
	if CombatLogic.isInvulnerable(st.dodgeStart, t) then
		return false
	end
	local root = st.root :: BasePart
	local pos = root.Position
	if EnemyAi.inRect(pos.X, pos.Z, 0) then
		return false
	end
	local hum = st.humanoid :: Humanoid
	hum.Health = math.max(0, hum.Health - amount)
	Net.HitFx:FireAllClients(pos + Vector3.new(0, 1.5, 0), amount, 0, 0, player.UserId, false)
	if hum.Health <= 0 then
		return true
	end
	CombatLogic.hitReact(st.combo, t)
	st.swing = nil
	if t - st.dodgeStart > DODGE.duration then
		setAction(st, "Hit")
	end
	local d = Vector3.new(pos.X - from.X, 0, pos.Z - from.Z)
	if d.Magnitude > 1e-3 then
		d = d.Unit
		Net.Knock:FireClient(player, d.X, d.Z, knock, knockTime)
	end
	return true
end

-- Wall ray between two points: true if nothing in the world blocks it.
local rayParams = RaycastParams.new()
rayParams.FilterType = Enum.RaycastFilterType.Exclude
rayParams.IgnoreWater = true

local function refreshFilter()
	local list: { Instance } = {}
	for _, st in states do
		if st.character then
			table.insert(list, st.character :: Model)
		end
	end
	for _, inst in enemies.rayIgnore() do
		table.insert(list, inst)
	end
	local fx = workspace:FindFirstChild("FX")
	if fx then
		table.insert(list, fx)
	end
	rayParams.FilterDescendantsInstances = list
end
Fighters.rayParams = rayParams
Fighters.refreshFilter = refreshFilter

function Fighters.clear(a: Vector3, b: Vector3): boolean
	return workspace:Raycast(a, b - a, rayParams) == nil
end

---------------------------------------------------------------------------- requests

local function onAttack(player: Player, clientTime: any)
	local st = states[player]
	local t = now()
	if not st or not alive(st) or not RateLimit.allow(st.attackRL, t) then
		return
	end
	if type(clientTime) ~= "number" or not CombatLogic.acceptTimestamp(clientTime, t) then
		Net.Rejected:FireClient(player, "Attack")
		return
	end
	if t - st.dodgeStart < DODGE.duration then
		Net.Rejected:FireClient(player, "Attack")
		return
	end
	local here = (st.root :: BasePart).Position
	if TownLayout.contains(here.X, here.Z) then
		Net.Rejected:FireClient(player, "Attack") -- no combat in the town
		return
	end
	local hit = CombatLogic.nextSwing(st.combo, t)
	if not hit then
		Net.Rejected:FireClient(player, "Attack")
		return
	end
	CombatLogic.startSwing(st.combo, hit, t)
	st.swing = { hit = hit, start = t, struck = {} }
	setAction(st, "Attack" .. hit)
end

local function onDodge(player: Player, clientTime: any, dir: any)
	local st = states[player]
	local t = now()
	if not st or not alive(st) or not RateLimit.allow(st.dodgeRL, t) then
		return
	end
	local ok = type(clientTime) == "number"
		and CombatLogic.acceptTimestamp(clientTime, t)
		and type(dir) == "number"
		and dir == dir
		and dir >= 0
		and dir <= 360
		and CombatLogic.canDodge(st.combo, t)
		and CombatLogic.dodgeReady(st.dodgeStart, t)
	if not ok or not CombatLogic.trySpend(st.stamina, t) then
		Net.Rejected:FireClient(player, "Dodge")
		return
	end
	st.dodgeStart = t
	st.dodgeFrom = (st.root :: BasePart).Position
	st.swing = nil
	CombatLogic.hitReact(st.combo, t - 1) -- ends the combo without a lock (the lock times are in the past)
	publishStamina(st)
	setAction(st, "Dodge", dir)
end

---------------------------------------------------------------------------- heartbeat

local function flat(v: Vector3): Vector3
	return Vector3.new(v.X, 0, v.Z)
end

local function stepMovement(st: State, t: number, dt: number)
	local root = st.root :: BasePart
	local pos = root.Position
	local last = st.lastPos
	if last == nil then
		st.lastPos = pos
		return
	end
	local inDodge = t - st.dodgeStart < DODGE.duration + 0.1
	local ok
	if inDodge and st.dodgeFrom then
		ok = flat(pos - st.dodgeFrom :: Vector3).Magnitude <= DODGE.distance + 2
	else
		ok = flat(pos - last).Magnitude <= 16 * dt + 4
	end
	if ok then
		st.lastPos = pos
	else
		local look = root.CFrame.LookVector
		;(st.character :: Model):PivotTo(CFrame.lookAt(last, last + Vector3.new(look.X, 0, look.Z)))
		st.swing = nil
		setAction(st, "Idle")
	end
end

local function stepSwing(player: Player, st: State, t: number)
	local swing = st.swing
	if not swing then
		return
	end
	local e = t - swing.start
	local h = CombatLogic.HITS[swing.hit]
	if e > h.activeEnd + 0.05 then
		st.swing = nil
		return
	end
	if not CombatLogic.isActive(swing.hit, e) then
		return
	end
	local root = st.root :: BasePart
	local pos = root.Position
	local look = root.CFrame.LookVector
	for _, target in enemies.hittable() do
		if not swing.struck[target.id] then
			local tp = target.pos
			if
				CombatLogic.inArc(pos.X, pos.Z, look.X, look.Z, tp.X, tp.Z, h.range, h.halfAngle)
				and math.abs(tp.Y - pos.Y) < 6
				and Fighters.clear(pos + Vector3.new(0, 0.5, 0), tp)
			then
				swing.struck[target.id] = true
				local dmg = Progress.damage(player, swing.hit)
				enemies.damage(target, dmg, player, swing.hit, pos)
			end
		end
	end
end

local lastBeat = os.clock()
local function heartbeat()
	local t = now()
	local clock = os.clock()
	local dt = clock - lastBeat
	lastBeat = clock
	for player, st in states do
		if alive(st) then
			stepMovement(st, t, dt)
			stepSwing(player, st, t)
		end
	end
end

---------------------------------------------------------------------------- characters

local function onCharacter(player: Player, char: Model)
	local st = newState()
	states[player] = st
	st.character = char
	local hum = char:WaitForChild("Humanoid", 10) :: Humanoid?
	local root = char:WaitForChild("HumanoidRootPart", 10) :: BasePart?
	if not hum or not root or char.Parent == nil then
		return
	end
	st.humanoid = hum
	st.root = root
	hum.BreakJointsOnDeath = false
	Progress.applyHealth(player, true)
	char:SetAttribute("Action", "Idle")
	char:SetAttribute("ActionTick", now())
	char:SetAttribute("ActionDir", 0)
	publishStamina(st)
	RigBuilder.kit(char)
	refreshFilter()
	hum.Died:Connect(function()
		if states[player] == st then
			st.dead = true
			st.swing = nil
			setAction(st, "Dead")
		end
	end)
end

function Fighters.init(enemyService: any)
	enemies = enemyService
	Players.RespawnTime = 5
	Net.Attack.OnServerEvent:Connect(onAttack)
	Net.Dodge.OnServerEvent:Connect(onDodge)
	local function added(player: Player)
		player.CharacterAdded:Connect(function(char)
			onCharacter(player, char)
		end)
		if player.Character then
			task.spawn(onCharacter, player, player.Character)
		end
	end
	Players.PlayerAdded:Connect(added)
	for _, p in Players:GetPlayers() do
		added(p)
	end
	Players.PlayerRemoving:Connect(function(p)
		states[p] = nil
		refreshFilter()
	end)
	RunService.Heartbeat:Connect(heartbeat)
	-- stamina is computed from the spend time; publish it again whenever it refills fully
	task.spawn(function()
		while true do
			task.wait(0.5)
			local t = now()
			for _, st in states do
				if st.stamina.value < CombatLogic.STAMINA_MAX and CombatLogic.staminaAt(st.stamina, t) >= CombatLogic.STAMINA_MAX then
					CombatLogic.refill(st.stamina)
					publishStamina(st)
				end
			end
		end
	end)
end

return Fighters
