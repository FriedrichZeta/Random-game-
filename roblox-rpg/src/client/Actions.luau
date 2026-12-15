--!strict
-- The local player's attack, dodge, skill and sprint requests, with prediction (look notes 4.1, 4.2, 5.7;
-- skills note). It also owns the walk speed: still during a dodge or dash, faster while sprinting.
-- Used by Controls (keys and touch buttons) and read by the Animator and the HUD.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local CombatLogic = require(Shared.Logic.CombatLogic)
local TownLayout = require(Shared.Logic.TownLayout)
local Skills = require(Shared.Logic.Skills)
local Weapons = require(Shared.Logic.Weapons)
local Remotes = ReplicatedStorage:WaitForChild("Remotes")

local player = Players.LocalPlayer
local DODGE = CombatLogic.DODGE

local Actions = {}

-- The predicted action: { action, tick } in server time, or nil.
Actions.predicted = nil :: { action: string, tick: number }?
Actions.dodgeRejectedAt = -math.huge
Actions.skillRejectedAt = -math.huge
Actions.skillRejectedId = ""

-- The equipped weapon, as the server published it.
function Actions.weapon(): string
	local id = player:GetAttribute("EquippedWeapon")
	return if Weapons.get(id) then id :: string else Weapons.DEFAULT
end

local function newCombo(): CombatLogic.Combo
	return CombatLogic.newCombo(Weapons.hits(Actions.weapon()))
end

local combo = newCombo()
local dodgeStart = -math.huge
local castStart, castId = -math.huge, ""
local freezeUntil = 0 -- os.clock(): walk speed 0 until then (dodge, dash)
local sprintWanted = false -- Shift held, or RUN toggled on a phone
local sprinting = false
local sprintBlockedUntil = 0
local SPRINT = CombatLogic.SPRINT
local queued: thread? = nil

local function now(): number
	return workspace:GetServerTimeNow()
end

local function character(): (Model?, BasePart?, Humanoid?)
	local char = player.Character
	if not char then
		return nil
	end
	local root = char:FindFirstChild("HumanoidRootPart") :: BasePart?
	local hum = char:FindFirstChildOfClass("Humanoid")
	if not root or not hum or hum.Health <= 0 then
		return nil
	end
	return char, root, hum
end

-- Stamina as the server last published it, regenerated locally.
function Actions.stamina(): number
	local char = player.Character
	if not char then
		return CombatLogic.STAMINA_MAX
	end
	local v = char:GetAttribute("StaminaValue") :: number?
	local spend = char:GetAttribute("StaminaSpend") :: number?
	local drain = char:GetAttribute("StaminaDrain") :: number?
	if v == nil then
		return CombatLogic.STAMINA_MAX
	end
	if drain and drain > 0 then
		return CombatLogic.staminaAt({ value = v, lastSpend = spend or drain, drainFrom = drain }, now())
	end
	if spend == nil or spend == 0 then
		return v
	end
	return CombatLogic.staminaAt({ value = v, lastSpend = spend }, now())
end

function Actions.inDodge(): boolean
	return now() - dodgeStart < DODGE.duration
end

-- Mana as the server last published it, regenerated locally.
function Actions.mana(): number
	local char = player.Character
	local v = char and char:GetAttribute("ManaValue") :: number?
	if v == nil then
		return Skills.MANA.max
	end
	local spend = (char :: Model):GetAttribute("ManaSpend") :: number?
	if spend == nil or spend == 0 then
		return v
	end
	return Skills.manaAt({ value = v, lastSpend = spend }, now())
end

-- Seconds left on a skill's cooldown, from the server's SkillReady_<id> attribute.
function Actions.cooldownLeft(id: string): number
	local char = player.Character
	local ready = char and char:GetAttribute("SkillReady_" .. id) :: number?
	return math.max(0, (ready or 0) - now())
end

-- The local player's skills in Q, E, R order (one class for now).
function Actions.loadout(): { string }
	return Skills.loadout(nil)
end

local function inCast(): boolean
	local s = Skills.LIST[castId]
	return s ~= nil and now() - castStart < s.duration
end

local function fire()
	local t = now()
	local hit = CombatLogic.nextSwing(combo, t, 0)
	if not hit then
		return
	end
	CombatLogic.startSwing(combo, hit, t)
	Actions.predicted = { action = Weapons.clip(Actions.weapon(), hit), tick = t }
	Remotes.Attack:FireServer(t)
end

function Actions.attack()
	local char, root = character()
	if not char or Actions.inDodge() or inCast() then
		return
	end
	if root and TownLayout.contains(root.Position.X, root.Position.Z) then
		return -- no combat in the town (the server refuses it too)
	end
	local t = now()
	local what, at = CombatLogic.tap(combo, t)
	if what == "fire" then
		fire()
	elseif what == "queue" and queued == nil then
		queued = task.delay((at :: number) - t, function()
			queued = nil
			if character() and not Actions.inDodge() and not inCast() then
				fire()
			end
		end)
	end
end

local function angleOf(v: Vector3): number
	return math.deg(math.atan2(v.X, v.Z)) % 360
end

function Actions.dirFromAngle(a: number): Vector3
	local r = math.rad(a)
	return Vector3.new(math.sin(r), 0, math.cos(r))
end

local moving: RBXScriptConnection? = nil

-- Moves the root along dir by dist over time, distance falling off like the dodge (fast, then slow).
local function slide(root: BasePart, dir: Vector3, dist: number, duration: number, onDone: (() -> ())?)
	if moving then
		moving:Disconnect()
	end
	local start = os.clock()
	local done = 0
	local conn
	conn = RunService.Heartbeat:Connect(function()
		local e = math.min(os.clock() - start, duration)
		local u = e / duration
		local want = dist * (2 * u - u * u)
		local step = want - done
		done = want
		if root.Parent then
			root.CFrame += dir * step
		end
		if e >= duration then
			conn:Disconnect()
			if moving == conn then
				moving = nil
			end
			if onDone then
				onDone()
			end
		end
	end)
	moving = conn
end

function Actions.dodge()
	local char, root, hum = character()
	if not char or not root or not hum then
		return
	end
	local t = now()
	local s = Skills.LIST[castId]
	local castLocked = s ~= nil and t - castStart < s.activeEnd
	if
		Actions.stamina() < DODGE.cost
		or castLocked
		or not CombatLogic.canDodge(combo, t)
		or t - dodgeStart < DODGE.duration + DODGE.cooldown
	then
		Actions.dodgeRejectedAt = t
		return
	end
	local move = hum.MoveDirection
	local dir = if move.Magnitude > 0.1 then Vector3.new(move.X, 0, move.Z).Unit else Vector3.new(root.CFrame.LookVector.X, 0, root.CFrame.LookVector.Z).Unit
	local a = angleOf(dir)
	dodgeStart = t
	castStart, castId = -math.huge, ""
	if queued then
		task.cancel(queued)
		queued = nil
	end
	combo = newCombo()
	Actions.predicted = { action = "Dodge", tick = t }
	Remotes.Dodge:FireServer(t, a)
	local pos = root.Position
	root.CFrame = CFrame.lookAt(pos, pos + dir)
	freezeUntil = os.clock() + DODGE.duration
	slide(root, dir, DODGE.distance, DODGE.duration, nil)
end

-- A skill by id. Refused here (as on the server) in the town, while dead, dodging, mid-swing, mid-skill,
-- cooling down or short of mana. Returns true when it was sent.
function Actions.skill(id: string): boolean
	local char, root, hum = character()
	if not char or not root or not hum or Actions.inDodge() then
		return false
	end
	local function refuse(): boolean
		Actions.skillRejectedAt = now()
		Actions.skillRejectedId = id
		return false
	end
	if TownLayout.contains(root.Position.X, root.Position.Z) then
		return false -- the town is safe: E talks to townsfolk there instead
	end
	local s = Skills.LIST[id]
	local t = now()
	if not s or inCast() or not CombatLogic.canDodge(combo, t) then
		return refuse()
	end
	if Actions.cooldownLeft(id) > 0 or Actions.mana() < s.mana then
		return refuse()
	end
	if queued then
		task.cancel(queued)
		queued = nil
	end
	castStart, castId = t, id
	combo = newCombo()
	combo.lockUntil = t + s.duration
	combo.dodgeLockUntil = t + s.activeEnd
	Actions.predicted = { action = s.clip, tick = t }
	Remotes.Skill:FireServer(id, t)
	local dash = s.dash
	if dash then
		local look = root.CFrame.LookVector
		local dir = Vector3.new(look.X, 0, look.Z)
		if dir.Magnitude > 1e-3 then
			freezeUntil = os.clock() + dash.duration
			slide(root, dir.Unit, dash.distance, dash.duration, nil)
		end
	end
	return true
end

-- Sprint: held Shift on a keyboard, or the RUN toggle on a phone.
local toggled = false -- the phone's RUN button: on until tapped again, or until you stop after moving
local wasMoving = false

function Actions.setSprint(on: boolean)
	sprintWanted = on
	toggled = false
end

function Actions.toggleSprint()
	sprintWanted = not sprintWanted
	toggled = sprintWanted
end

function Actions.sprintWanted(): boolean
	return sprintWanted
end

function Actions.sprinting(): boolean
	return sprinting
end

local function setSprinting(on: boolean)
	if on ~= sprinting then
		sprinting = on
		Remotes.Sprint:FireServer(on, now())
	end
end

-- Each frame: start or stop the sprint, and set the walk speed.
RunService.Heartbeat:Connect(function()
	local _, root, hum = character()
	if not root or not hum then
		sprinting = false
		return
	end
	local isMoving = hum.MoveDirection.Magnitude > 0.1
	if toggled and wasMoving and not isMoving then
		sprintWanted, toggled = false, false
	end
	wasMoving = isMoving
	local frozen = os.clock() < freezeUntil
	local want = sprintWanted and isMoving and not frozen
	if want and not sprinting then
		if os.clock() >= sprintBlockedUntil and Actions.stamina() >= SPRINT.minStart then
			setSprinting(true)
		end
	elseif sprinting and (not want or Actions.stamina() <= 0) then
		setSprinting(false)
	end
	hum.WalkSpeed = if frozen then 0 elseif sprinting then SPRINT.speed else SPRINT.walk
end)

Remotes.Knock.OnClientEvent:Connect(function(dx: number, dz: number, dist: number, time: number)
	local _, root = character()
	if root and not Actions.inDodge() and not inCast() then
		slide(root, Vector3.new(dx, 0, dz), dist, time, nil)
	end
end)

Remotes.Rejected.OnClientEvent:Connect(function(what: string)
	if what == "Sprint" then
		sprinting = false -- out of stamina (the server's word); try again a moment later
		sprintBlockedUntil = os.clock() + 0.5
		return
	end
	if what == "Dodge" then
		Actions.dodgeRejectedAt = now()
	elseif what == "Skill" then
		Actions.skillRejectedAt = now()
		Actions.skillRejectedId = castId
		castStart, castId = -math.huge, ""
	end
	Actions.predicted = nil
	combo = newCombo()
end)

-- Asks the server for weapon `id` (refused there unless owned and idle). Returns true when it was sent.
function Actions.equip(id: string): boolean
	local t = now()
	if Actions.inDodge() or inCast() or not CombatLogic.idle(combo, t) or id == Actions.weapon() then
		return false
	end
	Remotes.WeaponEquip:FireServer(id)
	return true
end

-- The owned weapon after the equipped one (the HUD weapon button and T).
function Actions.nextWeapon(): string
	local owned = Weapons.decode(player:GetAttribute("OwnedWeapons"))
	return Weapons.nextOwned({ weapons = owned, equipped = Actions.weapon(), coins = 0 })
end

-- A new weapon starts a fresh combo with its own timing.
player:GetAttributeChangedSignal("EquippedWeapon"):Connect(function()
	if queued then
		task.cancel(queued)
		queued = nil
	end
	combo = newCombo()
end)

-- Taking a hit resets the local combo the way the server does.
player.CharacterAdded:Connect(function(char)
	combo = newCombo()
	dodgeStart = -math.huge
	castStart, castId = -math.huge, ""
	freezeUntil = 0
	sprinting = false
	Actions.predicted = nil
	char:GetAttributeChangedSignal("Action"):Connect(function()
		if char:GetAttribute("Action") == "Hit" and not inCast() then
			CombatLogic.hitReact(combo, now())
		end
	end)
end)

return Actions
