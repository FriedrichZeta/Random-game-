--!strict
-- CombatService: the players' side of combat (look notes 4.1, 4.2, 5.7, 5.8).
-- The server owns the combo, stamina, dodge, i-frames, skills, mana, cooldowns, hit tests and damage.
-- Clients only ask.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")

local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Shared")
local CombatLogic = require(Shared.Logic.CombatLogic)
local RateLimit = require(Shared.Logic.RateLimit)
local EnemyAi = require(Shared.Logic.EnemyAi)
local TownLayout = require(Shared.Logic.TownLayout)
local Skills = require(Shared.Logic.Skills)
local Weapons = require(Shared.Logic.Weapons)
local RigBuilder = require(Shared.RigBuilder)
local Net = require(script.Parent.Net)
local Progress = require(script.Parent.Progress)

local Fighters = {}

local DODGE = CombatLogic.DODGE
local NEVER = -math.huge

type Swing = { hit: number, start: number, struck: { [any]: boolean }, h: CombatLogic.Hit }
type Cast = { skill: Skills.Skill, start: number, struck: { [any]: boolean }, from: Vector3 }
type State = {
	combo: CombatLogic.Combo,
	stamina: CombatLogic.Stamina,
	dodgeStart: number,
	dodgeFrom: Vector3?,
	swing: Swing?,
	caster: Skills.Caster,
	cast: Cast?,
	attackRL: any,
	dodgeRL: any,
	skillRL: any,
	sprintRL: any,
	equipRL: any,
	weapon: string,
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
		char:SetAttribute("StaminaDrain", st.stamina.drainFrom or 0)
	end
end

local function publishMana(st: State)
	local char = st.character
	if char then
		char:SetAttribute("ManaValue", st.caster.mana.value)
		char:SetAttribute("ManaSpend", if st.caster.mana.lastSpend == NEVER then 0 else st.caster.mana.lastSpend)
	end
end

local function newState(): State
	return {
		combo = CombatLogic.newCombo(),
		stamina = CombatLogic.newStamina(),
		dodgeStart = NEVER,
		dodgeFrom = nil,
		swing = nil,
		caster = Skills.newCaster(),
		cast = nil,
		attackRL = RateLimit.new(6),
		dodgeRL = RateLimit.new(3),
		skillRL = RateLimit.new(4),
		sprintRL = RateLimit.new(8),
		equipRL = RateLimit.new(4),
		weapon = Weapons.DEFAULT,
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
	if Skills.busy(st.caster, t) then
		return true -- light armour: a skill takes the damage but is not interrupted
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
	if t - st.dodgeStart < DODGE.duration or Skills.busy(st.caster, t) then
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
	st.swing = { hit = hit, start = t, struck = {}, h = st.combo.hits[hit] }
	setAction(st, Weapons.clip(st.weapon, hit))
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
		and Skills.canDodge(st.caster, t)
		and CombatLogic.dodgeReady(st.dodgeStart, t)
	if not ok or not CombatLogic.trySpend(st.stamina, t) then
		Net.Rejected:FireClient(player, "Dodge")
		return
	end
	st.dodgeStart = t
	st.dodgeFrom = (st.root :: BasePart).Position
	st.swing = nil
	st.cast = nil
	st.caster.cast = nil -- a dodge ends a skill whose hits are over
	CombatLogic.hitReact(st.combo, t - 1) -- ends the combo without a lock (the lock times are in the past)
	publishStamina(st)
	setAction(st, "Dodge", dir)
end

local function onSkill(player: Player, id: any, clientTime: any)
	local st = states[player]
	local t = now()
	if not st or not alive(st) or not RateLimit.allow(st.skillRL, t) then
		return
	end
	local root = st.root :: BasePart
	local here = root.Position
	local ok = type(clientTime) == "number"
		and CombatLogic.acceptTimestamp(clientTime, t)
		and t - st.dodgeStart >= DODGE.duration
		and not TownLayout.contains(here.X, here.Z) -- no combat in the town
		and CombatLogic.canDodge(st.combo, t) -- a sword hit window is not still open
	if not ok or not Skills.start(st.caster, Progress.class(player), id, t, CombatLogic.SLACK) then
		Net.Rejected:FireClient(player, "Skill")
		return
	end
	local s = Skills.LIST[id :: string]
	-- attacks wait for the whole move, a dodge for its hits
	st.combo.hit = 0
	st.combo.start = NEVER
	st.combo.lockUntil = t + s.duration
	st.combo.dodgeLockUntil = t + s.activeEnd
	st.swing = nil
	st.cast = { skill = s, start = t, struck = {}, from = here }
	publishMana(st)
	;(st.character :: Model):SetAttribute("SkillReady_" .. s.id, st.caster.ready[s.id])
	setAction(st, s.clip)
	local look = root.CFrame.LookVector
	Net.SkillFx:FireAllClients(player.UserId, s.id, t, here, look.X, look.Z)
end

-- Sprint on or off (hold Shift). Stamina drains while it is on; the client sets its own walk speed, and the
-- movement check already allows sprint speed.
local function onSprint(player: Player, on: any, clientTime: any)
	local st = states[player]
	local t = now()
	if not st or not RateLimit.allow(st.sprintRL, t) or type(on) ~= "boolean" or type(clientTime) ~= "number" then
		return
	end
	if on then
		if not alive(st) or not CombatLogic.startSprint(st.stamina, t) then
			Net.Rejected:FireClient(player, "Sprint")
			return
		end
	else
		CombatLogic.stopSprint(st.stamina, t)
	end
	publishStamina(st)
end

-- Puts weapon `id` in hand: refused unless the player owns it, is alive and is not swinging, dodging or
-- casting. Returns ok and why ("busy", "dead", or Weapons.equip's reason). The shop calls it too.
function Fighters.equip(player: Player, id: any): (boolean, string?)
	local prof = Progress.profile(player)
	local st = states[player]
	if not prof then
		return false, "dead"
	end
	if not Weapons.owns(prof, id) then
		return Weapons.equip(prof, id)
	end
	if st and alive(st) then
		local t = now()
		if st.swing or not CombatLogic.idle(st.combo, t) or t - st.dodgeStart < DODGE.duration or Skills.busy(st.caster, t) then
			return false, "busy"
		end
	end
	Weapons.equip(prof, id)
	Progress.publish(player)
	Fighters.applyWeapon(player)
	return true, nil
end

-- Makes the held model and the combo match the profile's equipped weapon (after an equip, or a sale of the
-- weapon in hand).
function Fighters.applyWeapon(player: Player)
	local st = states[player]
	local id = Progress.weapon(player)
	if not st or st.weapon == id then
		return
	end
	st.weapon = id
	CombatLogic.setHits(st.combo, Weapons.hits(id))
	st.swing = nil
	local char = st.character
	if char then
		char:SetAttribute("WeaponId", id)
		if not st.dead then
			RigBuilder.weapon(char, id)
		end
	end
end

local function onEquip(player: Player, id: any)
	local st = states[player]
	if not st or not RateLimit.allow(st.equipRL, now()) then
		return
	end
	local ok, why = Fighters.equip(player, id)
	if not ok then
		local messages = {
			busy = "Finish your move first.",
			none = "You don't own that weapon.",
			unknown = "That isn't a weapon.",
			dead = "You can't do that right now.",
		}
		Net.ShopResult:FireClient(player, false, messages[why or "unknown"] or "That didn't work.")
	end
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
	local cast = st.cast
	local dash = cast and cast.skill.dash
	local ok
	if inDodge and st.dodgeFrom then
		ok = flat(pos - st.dodgeFrom :: Vector3).Magnitude <= DODGE.distance + 2
	elseif cast and dash and t - cast.start < dash.duration + 0.1 then
		ok = flat(pos - cast.from).Magnitude <= dash.distance + 2
	else
		ok = flat(pos - last).Magnitude <= 16 * dt + 4
	end
	if ok then
		st.lastPos = pos
	else
		local look = root.CFrame.LookVector
		;(st.character :: Model):PivotTo(CFrame.lookAt(last, last + Vector3.new(look.X, 0, look.Z)))
		st.swing = nil
		st.cast = nil
		setAction(st, "Idle")
	end
end

local function stepSwing(player: Player, st: State, t: number)
	local swing = st.swing
	if not swing then
		return
	end
	local e = t - swing.start
	local h = swing.h
	if e > h.activeEnd + 0.05 then
		st.swing = nil
		return
	end
	if not CombatLogic.isActive(swing.hit, e, { [swing.hit] = h }) then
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
				enemies.damage(target, dmg, player, swing.hit, pos, h) -- the weapon's knockback
			end
		end
	end
end

local function stepCast(player: Player, st: State, t: number)
	local cast = st.cast
	if not cast then
		return
	end
	local s = cast.skill
	local e = t - cast.start
	if e > s.activeEnd + 0.05 then
		st.cast = nil
		return
	end
	if not Skills.isActive(s, e) then
		return
	end
	local root = st.root :: BasePart
	local pos = root.Position
	local look = root.CFrame.LookVector
	for _, target in enemies.hittable() do
		if not cast.struck[target.id] then
			local tp = target.pos
			if
				Skills.inShape(s, pos.X, pos.Z, look.X, look.Z, tp.X, tp.Z)
				and math.abs(tp.Y - pos.Y) < 6
				and Fighters.clear(pos + Vector3.new(0, 0.5, 0), tp)
			then
				cast.struck[target.id] = true
				enemies.damage(target, Progress.skillDamage(player, s), player, if s.heavy then 3 else 1, pos, s)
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
			stepCast(player, st, t)
		end
	end
end

---------------------------------------------------------------------------- characters

-- body parts the kit is welded to (R15, and R6 for the weapon)
local BODY_PARTS = {
	RightHand = true, RightLowerArm = true, RightUpperArm = true, UpperTorso = true, LowerTorso = true,
	LeftUpperArm = true, LeftLowerArm = true, LeftHand = true, RightUpperLeg = true, LeftUpperLeg = true,
	["Right Arm"] = true, Torso = true,
}

local function onCharacter(player: Player, char: Model)
	local st = newState()
	states[player] = st
	st.character = char
	st.weapon = Progress.weapon(player)
	st.combo = CombatLogic.newCombo(Weapons.hits(st.weapon))
	char:SetAttribute("WeaponId", st.weapon)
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
	publishMana(st)
	for _, id in Skills.loadout(Progress.class(player)) do
		char:SetAttribute("SkillReady_" .. id, 0)
	end
	RigBuilder.kit(char, st.weapon)
	-- The avatar's body parts can arrive or be swapped after spawn (appearance loading, bundles). The kit is
	-- welded to them, so rebuild it on the new parts, or the weapon falls out of the hand.
	local pending = false
	local function rebuild()
		if pending then
			return
		end
		pending = true
		task.delay(0.1, function()
			pending = false
			if states[player] == st and char.Parent and not st.dead then
				RigBuilder.kit(char, st.weapon)
			end
		end)
	end
	char.ChildAdded:Connect(function(c)
		if c:IsA("BasePart") and BODY_PARTS[c.Name] then
			rebuild()
		end
	end)
	if not player:HasAppearanceLoaded() then
		player.CharacterAppearanceLoaded:Once(function(c)
			if c == char then
				rebuild()
			end
		end)
	end
	refreshFilter()
	hum.Died:Connect(function()
		if states[player] == st then
			st.dead = true
			st.swing = nil
			st.cast = nil
			CombatLogic.stopSprint(st.stamina, now())
			setAction(st, "Dead")
		end
	end)
end

function Fighters.init(enemyService: any)
	enemies = enemyService
	Players.RespawnTime = 5
	Net.Attack.OnServerEvent:Connect(onAttack)
	Net.Dodge.OnServerEvent:Connect(onDodge)
	Net.Skill.OnServerEvent:Connect(onSkill)
	Net.Sprint.OnServerEvent:Connect(onSprint)
	Net.WeaponEquip.OnServerEvent:Connect(onEquip)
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
	-- stamina and mana are computed from the spend time; publish them again whenever they refill fully
	task.spawn(function()
		while true do
			task.wait(0.25)
			local t = now()
			for player, st in states do
				if CombatLogic.sprintSpent(st.stamina, t) then
					CombatLogic.stopSprint(st.stamina, t) -- ran dry
					publishStamina(st)
					Net.Rejected:FireClient(player, "Sprint")
				end
				if not st.stamina.drainFrom and st.stamina.value < CombatLogic.STAMINA_MAX and CombatLogic.staminaAt(st.stamina, t) >= CombatLogic.STAMINA_MAX then
					CombatLogic.refill(st.stamina)
					publishStamina(st)
				end
				local mana = st.caster.mana
				if mana.lastSpend ~= NEVER and Skills.manaAt(mana, t) >= Skills.MANA.max then
					mana.value = Skills.MANA.max
					mana.lastSpend = NEVER
					publishMana(st)
				end
			end
		end
	end)
end

return Fighters
