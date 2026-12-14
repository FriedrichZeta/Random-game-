--!strict
-- Guns on the server (plan Task 4).
--
-- * Every character spawns with a Pistol and a Rifle Tool, built from Parts here
--   (no assets), in its Backpack.
-- * The server owns ammo (the Tool's "Ammo" attribute mirrors it for the client),
--   fire rate (Combat.canFire per player per gun) and reloads (the gun's reload
--   time, server-side).
-- * Remotes.Fire (gunId, origin, aimPoint): checked (alive, on foot, gun equipped,
--   ammo, rate, Combat.validShot), then a raycast from the head toward the aim point
--   ignoring the shooter. Player victims are skipped (friendly fire off: no damage,
--   no event). Any other Humanoid takes Combat.damage and ServerHit fires.
-- * ServerStorage.ServerHit (BindableEvent, created here) for Tasks 5 and 7:
--     ServerHit:Fire(attacker: Player, victimModel: Model, dmg: number,
--                    isHead: boolean, pos: Vector3)
--   It fires after the damage is applied.
-- * Tracers: the shooter draws its own at once; everyone else gets Remotes.Tracer.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerStorage = game:GetService("ServerStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Balance = require(Shared:WaitForChild("Balance"))
local Guns = require(Shared:WaitForChild("Guns"))
local Remotes = require(Shared:WaitForChild("Remotes"))
local Combat = require(Shared:WaitForChild("Logic"):WaitForChild("Combat"))

local HOTBAR = { "pistol", "rifle" }

local serverHit = ServerStorage:FindFirstChild("ServerHit") :: BindableEvent?
if not serverHit then
	local ev = Instance.new("BindableEvent")
	ev.Name = "ServerHit"
	ev.Parent = ServerStorage
	serverHit = ev
end
local ServerHit = serverHit :: BindableEvent

type GunState = {
	tool: Tool,
	ammo: number,
	lastShot: number,
	reloading: boolean,
}

-- state[player][gunId]; replaced on every spawn (a fresh life gets full mags)
local state: { [Player]: { [string]: GunState } } = {}

---------------------------------------------------------------------------
-- Building the tools

local DARK = Color3.fromRGB(28, 30, 36)
local STEEL = Color3.fromRGB(70, 74, 82)
local WOOD = Color3.fromRGB(92, 58, 34)

local function gunPart(name: string, size: Vector3, color: Color3, material: Enum.Material): Part
	local p = Instance.new("Part")
	p.Name = name
	p.Size = size
	p.Color = color
	p.Material = material
	p.Anchored = false
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.CastShadow = false
	p.Massless = true
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	return p
end

-- Adds a part at `offset` from the Handle (Handle space; the barrel points along the
-- Handle's -Z), welded to it.
local function attach(tool: Tool, handle: Part, part: Part, offset: CFrame)
	part.CFrame = handle.CFrame * offset
	local weld = Instance.new("WeldConstraint")
	weld.Part0 = handle
	weld.Part1 = part
	weld.Parent = part
	part.Parent = tool
end

local function buildTool(gunId: string): Tool
	local gun = Guns[gunId]
	local tool = Instance.new("Tool")
	tool.Name = gun.name
	tool.CanBeDropped = false
	tool.RequiresHandle = true
	tool.ToolTip = gun.name
	tool:SetAttribute("Gun", gunId)
	tool:SetAttribute("Ammo", gun.mag)
	tool:SetAttribute("Mag", gun.mag)
	tool:SetAttribute("Reloading", false)

	-- Handle = the grip, held in the hand. The body sits above it and runs forward (-Z).
	local handle = gunPart("Handle", Vector3.new(0.3, 0.8, 0.45), DARK, Enum.Material.SmoothPlastic)
	handle.CFrame = CFrame.new()
	handle.Parent = tool

	local barrelLen: number
	if gunId == "rifle" then
		barrelLen = 1.6
		attach(tool, handle, gunPart("Body", Vector3.new(0.32, 0.45, 2.2), DARK, Enum.Material.Metal), CFrame.new(0, 0.55, -0.6))
		attach(tool, handle, gunPart("Stock", Vector3.new(0.28, 0.5, 1.2), WOOD, Enum.Material.Wood), CFrame.new(0, 0.45, 1.1))
		attach(tool, handle, gunPart("Mag", Vector3.new(0.22, 0.75, 0.35), STEEL, Enum.Material.Metal), CFrame.new(0, 0.05, -0.85))
		attach(
			tool,
			handle,
			gunPart("Barrel", Vector3.new(0.14, 0.14, barrelLen), STEEL, Enum.Material.Metal),
			CFrame.new(0, 0.62, -1.7 - barrelLen / 2)
		)
		attach(tool, handle, gunPart("Sight", Vector3.new(0.1, 0.15, 0.4), DARK, Enum.Material.Metal), CFrame.new(0, 0.85, -0.6))
	else
		barrelLen = 0.5
		attach(tool, handle, gunPart("Slide", Vector3.new(0.3, 0.35, 1.2), STEEL, Enum.Material.Metal), CFrame.new(0, 0.55, -0.3))
		attach(
			tool,
			handle,
			gunPart("Barrel", Vector3.new(0.14, 0.14, barrelLen), DARK, Enum.Material.Metal),
			CFrame.new(0, 0.55, -0.9 - barrelLen / 2)
		)
	end

	-- where shots and tracers start
	local barrel = tool:FindFirstChild("Barrel") :: Part
	local muzzle = Instance.new("Attachment")
	muzzle.Name = "Muzzle"
	muzzle.Position = Vector3.new(0, 0, -barrelLen / 2 - 0.05)
	muzzle.Parent = barrel

	-- hold it upright with the barrel forward, at the hand
	tool.Grip = CFrame.new(0, -0.1, 0)
	return tool
end

local function giveGuns(player: Player)
	local backpack = player:WaitForChild("Backpack", 10)
	if not backpack then
		return
	end
	local guns: { [string]: GunState } = {}
	for _, gunId in HOTBAR do
		local tool = buildTool(gunId)
		tool.Parent = backpack
		guns[gunId] = { tool = tool, ammo = Guns[gunId].mag, lastShot = -math.huge, reloading = false }
	end
	state[player] = guns
end

---------------------------------------------------------------------------
-- Checks

local function aliveHumanoid(player: Player): (Model?, Humanoid?, BasePart?)
	local char = player.Character
	if not char then
		return nil, nil, nil
	end
	local hum = char:FindFirstChildOfClass("Humanoid")
	local head = char:FindFirstChild("Head")
	if not hum or hum.Health <= 0 or not head or not head:IsA("BasePart") then
		return nil, nil, nil
	end
	return char, hum, head
end

-- The gun state for the gun the player is holding, if it is `gunId`.
local function equipped(player: Player, char: Model, gunId: string?): (string?, GunState?)
	local guns = state[player]
	if not guns then
		return nil, nil
	end
	local tool = char:FindFirstChildOfClass("Tool")
	if not tool then
		return nil, nil
	end
	local id = tool:GetAttribute("Gun")
	if type(id) ~= "string" or (gunId ~= nil and id ~= gunId) then
		return nil, nil
	end
	local gs = guns[id]
	if not gs or gs.tool ~= tool then
		return nil, nil
	end
	return id, gs
end

-- The character Model with a Humanoid that `inst` belongs to, if any.
local function victimOf(inst: Instance): (Model?, Humanoid?)
	local node: Instance? = inst.Parent
	while node and node ~= workspace do
		if node:IsA("Model") then
			local hum = node:FindFirstChildOfClass("Humanoid")
			if hum then
				return node, hum
			end
		end
		node = node.Parent
	end
	return nil, nil
end

---------------------------------------------------------------------------
-- Reload

local function startReload(player: Player, gunId: string, gs: GunState)
	local gun = Guns[gunId]
	if gs.reloading or gs.ammo >= gun.mag then
		return
	end
	gs.reloading = true
	gs.tool:SetAttribute("Reloading", true)
	task.delay(gun.reload, function()
		-- the player may have respawned (new state) or left meanwhile
		local guns = state[player]
		if not guns or guns[gunId] ~= gs then
			return
		end
		gs.ammo = gun.mag
		gs.reloading = false
		gs.tool:SetAttribute("Ammo", gs.ammo)
		gs.tool:SetAttribute("Reloading", false)
	end)
end

Remotes.Reload.OnServerEvent:Connect(function(player: Player, gunId: any)
	local char = aliveHumanoid(player)
	if not char then
		return
	end
	local id, gs = equipped(player, char, if type(gunId) == "string" then gunId else nil)
	if id and gs then
		startReload(player, id, gs)
	end
end)

---------------------------------------------------------------------------
-- Fire

Remotes.Fire.OnServerEvent:Connect(function(player: Player, gunId: any, origin: any, aimPoint: any)
	if type(gunId) ~= "string" or typeof(origin) ~= "Vector3" or typeof(aimPoint) ~= "Vector3" then
		return
	end
	local gun = Guns[gunId]
	if not gun then
		return
	end
	local char, hum, head = aliveHumanoid(player)
	if not char or not hum or not head then
		return
	end
	if hum.SeatPart ~= nil then
		return -- on foot only
	end
	local _, gs = equipped(player, char, gunId)
	if not gs or gs.reloading or gs.ammo <= 0 then
		return
	end
	local now = os.clock()
	if not Combat.canFire(gs.lastShot, now, gun.rate) then
		return
	end
	local headPos = head.Position
	if not Combat.validShot(origin, aimPoint, headPos, gun.range) then
		return
	end
	local toAim = aimPoint - headPos
	if toAim.Magnitude < 0.05 then
		return
	end

	gs.lastShot = now
	gs.ammo -= 1
	gs.tool:SetAttribute("Ammo", gs.ammo)

	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = { char }
	params.IgnoreWater = true
	local dir = toAim.Unit * gun.range
	local result = workspace:Raycast(headPos, dir, params)
	local endPos = if result then result.Position else headPos + dir

	if result then
		local victim, vhum = victimOf(result.Instance)
		if victim and vhum and vhum.Health > 0 then
			local victimIsPlayer = Players:GetPlayerFromCharacter(victim) ~= nil
			if not Combat.friendly(true, victimIsPlayer) then
				local isHead = result.Instance.Name == "Head"
				local dmg = Combat.damage(gun.dmg, isHead, Balance)
				vhum:TakeDamage(dmg)
				ServerHit:Fire(player, victim, dmg, isHead, result.Position)
				Remotes.Hit:FireClient(player, isHead)
			end
		end
	end

	for _, other in Players:GetPlayers() do
		if other ~= player then
			Remotes.Tracer:FireClient(other, origin, endPos)
		end
	end
end)

---------------------------------------------------------------------------
-- Spawning

local function onPlayer(player: Player)
	player.CharacterAdded:Connect(function()
		giveGuns(player)
	end)
	if player.Character then
		task.spawn(giveGuns, player)
	end
end

Players.PlayerAdded:Connect(onPlayer)
for _, player in Players:GetPlayers() do
	onPlayer(player)
end
Players.PlayerRemoving:Connect(function(player)
	state[player] = nil
end)
