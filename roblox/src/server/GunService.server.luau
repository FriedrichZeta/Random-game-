--!strict
-- Guns on the server (plan Task 4).
--
-- * Every character spawns with a Pistol and a Rifle Tool, built from Parts here
--   (no assets), in its Backpack.
-- * The server owns ammo (the Tool's "Ammo" attribute mirrors it for the client),
--   fire rate (Combat.canFire per player per gun, plus one floor across guns,
--   Combat.canFireAfter, so swapping guns never fires faster) and reloads (the gun's reload
--   time, server-side).
-- * Remotes.Fire (gunId, origin, aimPoint): checked (alive, on foot, gun equipped,
--   ammo, rate, Combat.shotOrigin and Combat.validShot), then a raycast from the head toward the aim point
--   ignoring the shooter. Player victims are skipped (friendly fire off: no damage,
--   no event). Any other Humanoid takes Combat.damage and ServerHit fires.
-- * ServerStorage.ServerHit (BindableEvent, created here) for Tasks 5 and 7:
--     ServerHit:Fire(attacker: Player, victimModel: Model, dmg: number,
--                    isHead: boolean, pos: Vector3)
--   It fires after the damage is applied.
-- * Models: a pistol and an assault rifle built from Parts (gun polish notes 1).
-- * Effects: the shooter draws its own at once; everyone else gets
--   Remotes.Tracer(gunId, from, to, normal?, hit?) and draws flash, streak, impact
--   and sound (notes 2.0). The server plays no sounds and makes no effect parts.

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
-- each player's last shot from any gun (Combat.canFireAfter): swapping guns between
-- shots must not raise the fire rate
local lastAny: { [Player]: { at: number, rate: number } } = {}

---------------------------------------------------------------------------
-- Building the tools

local rad = math.rad

-- Palette (gun polish notes 1.0): colour, material, reflectance
type Finish = { color: Color3, material: Enum.Material, reflectance: number? }
local PAL: { [string]: Finish } = {
	GUNMETAL = { color = Color3.fromRGB(43, 46, 52), material = Enum.Material.Metal },
	UPPER = { color = Color3.fromRGB(34, 36, 41), material = Enum.Material.Metal },
	POLY = { color = Color3.fromRGB(37, 39, 44), material = Enum.Material.SmoothPlastic },
	BLACK = { color = Color3.fromRGB(20, 21, 24), material = Enum.Material.Metal },
	STEEL = { color = Color3.fromRGB(150, 156, 164), material = Enum.Material.Metal },
	KNURL = { color = Color3.fromRGB(26, 28, 32), material = Enum.Material.DiamondPlate },
	GRIPTEX = { color = Color3.fromRGB(34, 35, 38), material = Enum.Material.Concrete },
	FDE = { color = Color3.fromRGB(118, 100, 76), material = Enum.Material.SmoothPlastic },
	FDE_TEX = { color = Color3.fromRGB(110, 93, 70), material = Enum.Material.Concrete },
	MAG = { color = Color3.fromRGB(28, 29, 33), material = Enum.Material.Metal },
	PAD = { color = Color3.fromRGB(18, 18, 20), material = Enum.Material.Fabric },
	LENS = { color = Color3.fromRGB(26, 58, 96), material = Enum.Material.SmoothPlastic, reflectance = 0.25 },
	DOT = { color = Color3.fromRGB(255, 42, 42), material = Enum.Material.Neon },
	DARKMETAL = { color = Color3.fromRGB(30, 31, 35), material = Enum.Material.Metal },
}

-- class: nil = Part, "Cyl" = cylinder Part (axis along local X), "Wedge" = WedgePart
local function gunPart(name: string, size: Vector3, finish: Finish, class: string?): BasePart
	local p: BasePart
	if class == "Wedge" then
		p = Instance.new("WedgePart")
	else
		local part = Instance.new("Part")
		if class == "Cyl" then
			part.Shape = Enum.PartType.Cylinder
		end
		p = part
	end
	p.Name = name
	p.Size = size
	p.Color = finish.color
	p.Material = finish.material
	p.Reflectance = finish.reflectance or 0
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
local function attach(tool: Tool, handle: BasePart, part: BasePart, offset: CFrame)
	part.CFrame = handle.CFrame * offset
	local weld = Instance.new("WeldConstraint")
	weld.Part0 = handle
	weld.Part1 = part
	weld.Parent = part
	part.Parent = tool
end

-- Turns a cylinder's axis (local +X) to point out of the muzzle (Handle -Z).
local TURN = CFrame.Angles(0, rad(90), 0)

-- { name, class, size, offset, palette key }; row 1 is the Handle (notes 1.1 / 1.2)
type Row = { any }

local PISTOL: { Row } = {
	{ "Handle", nil, Vector3.new(0.20, 0.13, 0.84), CFrame.new(), "POLY" },
	{ "Slide", nil, Vector3.new(0.22, 0.18, 0.98), CFrame.new(0, 0.155, -0.02), "GUNMETAL" },
	{ "Serrations", nil, Vector3.new(0.226, 0.12, 0.16), CFrame.new(0, 0.15, 0.36), "KNURL" },
	{ "EjectionPort", nil, Vector3.new(0.012, 0.07, 0.20), CFrame.new(0.108, 0.19, -0.04), "STEEL" },
	{ "Barrel", "Cyl", Vector3.new(0.10, 0.10, 0.10), CFrame.new(0, 0.17, -0.53) * TURN, "BLACK" },
	{ "Rail", nil, Vector3.new(0.16, 0.04, 0.22), CFrame.new(0, -0.085, -0.28), "BLACK" },
	{ "Grip", nil, Vector3.new(0.19, 0.44, 0.26), CFrame.new(0, -0.26, 0.26) * CFrame.Angles(rad(-15), 0, 0), "GRIPTEX" },
	{ "MagBase", nil, Vector3.new(0.21, 0.05, 0.29), CFrame.new(0, -0.495, 0.32) * CFrame.Angles(rad(-15), 0, 0), "BLACK" },
	{ "GuardBottom", nil, Vector3.new(0.06, 0.035, 0.32), CFrame.new(0, -0.215, -0.04), "POLY" },
	{ "GuardFront", nil, Vector3.new(0.06, 0.17, 0.035), CFrame.new(0, -0.14, -0.20), "POLY" },
	{ "Trigger", nil, Vector3.new(0.04, 0.11, 0.035), CFrame.new(0, -0.12, -0.02) * CFrame.Angles(rad(15), 0, 0), "STEEL" },
	{ "FrontSight", nil, Vector3.new(0.04, 0.05, 0.05), CFrame.new(0, 0.27, -0.46), "BLACK" },
	{ "FrontDot", nil, Vector3.new(0.022, 0.022, 0.01), CFrame.new(0, 0.275, -0.432), "DOT" },
	{ "RearSight", nil, Vector3.new(0.18, 0.05, 0.05), CFrame.new(0, 0.27, 0.42), "BLACK" },
	{ "SlideStop", nil, Vector3.new(0.02, 0.03, 0.14), CFrame.new(-0.112, 0.05, -0.08), "BLACK" },
}

local RIFLE: { Row } = {
	{ "Handle", nil, Vector3.new(0.22, 0.20, 0.90), CFrame.new(), "GUNMETAL" },
	{ "UpperReceiver", nil, Vector3.new(0.24, 0.22, 1.20), CFrame.new(0, 0.21, -0.05), "UPPER" },
	{ "TopRail", nil, Vector3.new(0.14, 0.05, 1.00), CFrame.new(0, 0.345, -0.05), "KNURL" },
	{ "Handguard", nil, Vector3.new(0.26, 0.26, 0.95), CFrame.new(0, 0.21, -1.12), "FDE" },
	{ "HandguardSlots", nil, Vector3.new(0.27, 0.06, 0.70), CFrame.new(0, 0.21, -1.12), "BLACK" },
	{ "Barrel", "Cyl", Vector3.new(0.62, 0.09, 0.09), CFrame.new(0, 0.21, -1.90) * TURN, "BLACK" },
	{ "FrontSight", nil, Vector3.new(0.05, 0.16, 0.05), CFrame.new(0, 0.42, -1.55), "BLACK" },
	{ "FlashHider", "Cyl", Vector3.new(0.20, 0.13, 0.13), CFrame.new(0, 0.21, -2.30) * TURN, "DARKMETAL" },
	{ "Mag1", nil, Vector3.new(0.17, 0.32, 0.30), CFrame.new(0, -0.239, -0.274) * CFrame.Angles(rad(5), 0, 0), "MAG" },
	{ "Mag2", nil, Vector3.new(0.17, 0.30, 0.30), CFrame.new(0, -0.525, -0.322) * CFrame.Angles(rad(15), 0, 0), "MAG" },
	{ "Mag3", nil, Vector3.new(0.17, 0.26, 0.30), CFrame.new(0, -0.770, -0.408) * CFrame.Angles(rad(25), 0, 0), "MAG" },
	{ "MagBase", nil, Vector3.new(0.20, 0.05, 0.32), CFrame.new(0, -0.906, -0.471) * CFrame.Angles(rad(25), 0, 0), "BLACK" },
	{ "Grip", nil, Vector3.new(0.18, 0.46, 0.24), CFrame.new(0, -0.296, 0.359) * CFrame.Angles(rad(-20), 0, 0), "FDE_TEX" },
	{ "GuardBottom", nil, Vector3.new(0.05, 0.035, 0.43), CFrame.new(0, -0.235, 0.015), "BLACK" },
	{ "Trigger", nil, Vector3.new(0.035, 0.10, 0.03), CFrame.new(0, -0.15, 0.10) * CFrame.Angles(rad(15), 0, 0), "STEEL" },
	{ "BufferTube", "Cyl", Vector3.new(0.50, 0.12, 0.12), CFrame.new(0, 0.21, 0.75) * TURN, "DARKMETAL" },
	{ "Stock", nil, Vector3.new(0.20, 0.30, 0.60), CFrame.new(0, 0.17, 1.20), "FDE" },
	-- A WedgePart's full-height face is its +Z (back) and the slope faces -Z/top;
	-- rolled 180 degrees about Z it hangs under the stock, deep at the butt (+Z) and
	-- thin toward the buffer tube.
	{ "StockSlope", "Wedge", Vector3.new(0.20, 0.16, 0.60), CFrame.new(0, -0.06, 1.20) * CFrame.Angles(0, 0, rad(180)), "FDE" },
	{ "ButtPad", nil, Vector3.new(0.22, 0.48, 0.06), CFrame.new(0, 0.09, 1.53), "PAD" },
	{ "OpticMount", nil, Vector3.new(0.12, 0.06, 0.20), CFrame.new(0, 0.40, -0.10), "BLACK" },
	{ "OpticBody", "Cyl", Vector3.new(0.34, 0.18, 0.18), CFrame.new(0, 0.52, -0.10) * TURN, "BLACK" },
	{ "OpticLens", "Cyl", Vector3.new(0.01, 0.14, 0.14), CFrame.new(0, 0.52, -0.275) * TURN, "LENS" },
	{ "ChargingHandle", nil, Vector3.new(0.18, 0.035, 0.08), CFrame.new(0, 0.335, 0.60), "BLACK" },
	{ "EjectionPort", nil, Vector3.new(0.015, 0.09, 0.26), CFrame.new(0.122, 0.21, 0.08), "STEEL" },
}

local MODELS = {
	pistol = { rows = PISTOL, grip = CFrame.new(0, -0.22, 0.25), muzzle = Vector3.new(0.07, 0, 0) },
	rifle = { rows = RIFLE, grip = CFrame.new(0, -0.27, 0.35), muzzle = Vector3.new(0.54, 0, 0) },
}

-- Prints the real muzzle distances once per gun type, the first time anyone holds it
-- (notes 1.0 "Muzzle distance": must be under 5 from the head).
local reported: { [string]: boolean } = {}
local function reportMuzzle(tool: Tool, gunId: string)
	tool.Equipped:Connect(function()
		if reported[gunId] then
			return
		end
		task.wait(0.3) -- let the RightGrip weld settle
		local char = tool.Parent
		local barrel = tool:FindFirstChild("Barrel")
		local muzzle = barrel and barrel:FindFirstChild("Muzzle") :: Attachment?
		if reported[gunId] or not char or not char:IsA("Model") or not muzzle then
			return
		end
		local head = char:FindFirstChild("Head") :: BasePart?
		local hand = (char:FindFirstChild("RightHand") or char:FindFirstChild("Right Arm")) :: BasePart?
		if not head or not hand then
			return
		end
		reported[gunId] = true
		print(
			string.format(
				"[Guns] %s muzzle: %.2f studs from the hand, %.2f from the head (client limit 5.5)",
				gunId,
				(muzzle.WorldPosition - hand.Position).Magnitude,
				(muzzle.WorldPosition - head.Position).Magnitude
			)
		)
	end)
end

local function buildTool(gunId: string): Tool
	local gun = Guns[gunId]
	local model = MODELS[gunId] or MODELS.pistol
	local tool = Instance.new("Tool")
	tool.Name = gun.name
	tool.CanBeDropped = false
	tool.RequiresHandle = true
	tool.ToolTip = gun.name
	tool:SetAttribute("Gun", gunId)
	tool:SetAttribute("Ammo", gun.mag)
	tool:SetAttribute("Mag", gun.mag)
	tool:SetAttribute("Reloading", false)

	-- Handle = the frame / lower receiver, square to the barrel; the hand holds the
	-- raked Grip part through Tool.Grip.
	local first = model.rows[1]
	local handle = gunPart("Handle", first[3], PAL[first[5]], first[2])
	handle.CFrame = CFrame.new()
	handle.Parent = tool
	for i = 2, #model.rows do
		local row = model.rows[i]
		attach(tool, handle, gunPart(row[1], row[3], PAL[row[5]], row[2]), row[4])
	end

	-- where shots, flashes and tracers start (along the turned barrel's local +X)
	local barrel = tool:FindFirstChild("Barrel") :: BasePart
	local muzzle = Instance.new("Attachment")
	muzzle.Name = "Muzzle"
	muzzle.Position = model.muzzle
	muzzle.Parent = barrel

	-- where shell casings leave
	local port = tool:FindFirstChild("EjectionPort") :: BasePart
	local eject = Instance.new("Attachment")
	eject.Name = "Eject"
	eject.Position = Vector3.new(0.02, 0, 0)
	eject.Parent = port

	tool.Grip = model.grip
	reportMuzzle(tool, gunId)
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
	if not Combat.canFire(gs.lastShot, now, gun.rate) or not Combat.canFireAfter(lastAny[player], now) then
		return
	end
	local headPos = head.Position
	-- a moving shooter's muzzle may be further from our (late) view of the head: allow
	-- for that, and past it draw the tracer from the head instead of dropping the shot
	local root = char:FindFirstChild("HumanoidRootPart") :: BasePart?
	local speed = if root then root.AssemblyLinearVelocity.Magnitude else 0
	local shotFrom, replaced, allowance = Combat.shotOrigin(origin, headPos, speed)
	origin = shotFrom :: Vector3
	-- the client limits its aim to `range` from the muzzle; from the head that can be
	-- up to 6 studs more. (The damage ray below still starts at headPos and is capped
	-- at gun.range; the origin only moves the tracer others see.)
	if not Combat.validShot(origin, aimPoint, headPos, gun.range + (if replaced then 6 else 0), allowance) then
		return
	end
	local toAim = aimPoint - headPos
	if toAim.Magnitude < 0.05 then
		return
	end

	gs.lastShot = now
	lastAny[player] = { at = now, rate = gun.rate }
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

	-- others draw the flash, streak, impact and sound (gun polish notes 2.0)
	local normal = if result then result.Normal else nil
	local hitInst = if result then result.Instance else nil
	for _, other in Players:GetPlayers() do
		if other ~= player then
			Remotes.Tracer:FireClient(other, gunId, origin, endPos, normal, hitInst)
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
	lastAny[player] = nil
end)
