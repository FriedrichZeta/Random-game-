--!strict
-- The local player's attack and dodge requests, with prediction (look notes 4.1, 4.2, 5.7).
-- Used by Controls (keys and touch buttons) and read by the Animator and the HUD.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local CombatLogic = require(Shared.Logic.CombatLogic)
local TownLayout = require(Shared.Logic.TownLayout)
local Remotes = ReplicatedStorage:WaitForChild("Remotes")

local player = Players.LocalPlayer
local DODGE = CombatLogic.DODGE

local Actions = {}

-- The predicted action: { action, tick } in server time, or nil.
Actions.predicted = nil :: { action: string, tick: number }?
Actions.dodgeRejectedAt = -math.huge

local combo = CombatLogic.newCombo()
local dodgeStart = -math.huge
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
	if v == nil then
		return CombatLogic.STAMINA_MAX
	end
	if spend == nil or spend == 0 then
		return v
	end
	return CombatLogic.staminaAt({ value = v, lastSpend = spend }, now())
end

function Actions.inDodge(): boolean
	return now() - dodgeStart < DODGE.duration
end

local function fire()
	local t = now()
	local hit = CombatLogic.nextSwing(combo, t, 0)
	if not hit then
		return
	end
	CombatLogic.startSwing(combo, hit, t)
	Actions.predicted = { action = "Attack" .. hit, tick = t }
	Remotes.Attack:FireServer(t)
end

function Actions.attack()
	local char, root = character()
	if not char or Actions.inDodge() then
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
			if character() and not Actions.inDodge() then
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
	if Actions.stamina() < DODGE.cost or not CombatLogic.canDodge(combo, t) or t - dodgeStart < DODGE.duration + DODGE.cooldown then
		Actions.dodgeRejectedAt = t
		return
	end
	local move = hum.MoveDirection
	local dir = if move.Magnitude > 0.1 then Vector3.new(move.X, 0, move.Z).Unit else Vector3.new(root.CFrame.LookVector.X, 0, root.CFrame.LookVector.Z).Unit
	local a = angleOf(dir)
	dodgeStart = t
	if queued then
		task.cancel(queued)
		queued = nil
	end
	combo = CombatLogic.newCombo()
	Actions.predicted = { action = "Dodge", tick = t }
	Remotes.Dodge:FireServer(t, a)
	local pos = root.Position
	root.CFrame = CFrame.lookAt(pos, pos + dir)
	local speed = hum.WalkSpeed
	hum.WalkSpeed = 0
	slide(root, dir, DODGE.distance, DODGE.duration, function()
		if hum.Parent then
			hum.WalkSpeed = speed
		end
	end)
end

Remotes.Knock.OnClientEvent:Connect(function(dx: number, dz: number, dist: number, time: number)
	local _, root = character()
	if root and not Actions.inDodge() then
		slide(root, Vector3.new(dx, 0, dz), dist, time, nil)
	end
end)

Remotes.Rejected.OnClientEvent:Connect(function(what: string)
	if what == "Dodge" then
		Actions.dodgeRejectedAt = now()
	end
	Actions.predicted = nil
	combo = CombatLogic.newCombo()
end)

-- Taking a hit resets the local combo the way the server does.
player.CharacterAdded:Connect(function(char)
	combo = CombatLogic.newCombo()
	dodgeStart = -math.huge
	Actions.predicted = nil
	char:GetAttributeChangedSignal("Action"):Connect(function()
		if char:GetAttribute("Action") == "Hit" then
			CombatLogic.hitReact(combo, now())
		end
	end)
end)

return Actions
