--!strict
-- Player cars (plan Task 6).
--
-- * Car points (workspace.CityData "carPoints") get a painted parking bay and a blue
--   "P" sign. Remotes.SpawnCar works within Balance.car.pointReach (20) studs of one:
--   a car in the player's join-slot colour (look notes 6) parks in the bay, facing
--   the traffic direction of that lane. One car per player: a new spawn removes the
--   old one (unless friends are still sitting in it; then it is left behind).
-- * Remotes.EnterCar sits the player in the nearest car within 14 studs (driver seat
--   first). Each seat also has a ProximityPrompt (Drive / Ride), so friends get in
--   with one tap.
-- * While someone drives, the car's physics belongs to the driver's client (it
--   drives the motors, CarClient.client); when the driver seat empties it goes back
--   to the server, whose motor settings hold the car still.
-- * A car hitting a walker (not a player: co-op) faster than crime.carKill m/s kills
--   them: the damage is applied here, then ServerHit fires with the driver as the
--   attacker, so Townsfolk records the killer, drops the loot and fires Crime once.
-- * When the owner dies or leaves, the car is abandoned; an abandoned car with
--   nobody in it is removed after Balance.car.abandonS (60) s. Seats free on death.
-- * Headlights glow (and the beam lights) at night while someone drives.
-- * A car on its roof or side for 3 s is set back on its wheels.

local HttpService = game:GetService("HttpService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local ServerScriptService = game:GetService("ServerScriptService")
local ServerStorage = game:GetService("ServerStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Balance = require(Shared:WaitForChild("Balance"))
local Delivery = require(Shared:WaitForChild("Logic"):WaitForChild("Delivery"))
local Remotes = require(Shared:WaitForChild("Remotes"))
local CarBuilder = require(ServerScriptService:WaitForChild("Server"):WaitForChild("CarBuilder"))

local ServerHit = ServerStorage:WaitForChild("ServerHit") :: BindableEvent

local CAR = Balance.car
local ENTER_REACH = 14
local SPAWN_COOLDOWN = 2
local KILL_TICK = 0.1
local FLIP_S = 3
local NPC_FOLDERS = { "Townsfolk", "Cops" } -- workspace folders holding walkers a car can hit

-- Player car colours by join slot 1 to 6 (look notes 6).
local SLOT_COLORS = {
	Color3.fromRGB(179, 38, 30),
	Color3.fromRGB(32, 120, 200),
	Color3.fromRGB(240, 180, 30),
	Color3.fromRGB(40, 150, 90),
	Color3.fromRGB(150, 70, 190),
	Color3.fromRGB(230, 230, 225),
}

local carsFolder = Instance.new("Folder")
carsFolder.Name = "Cars"
carsFolder.Parent = workspace

---------------------------------------------------------------------------
-- Car points

local cityData = workspace:WaitForChild("CityData")

local function readPoints(): { Vector3 }
	local raw = cityData:GetAttribute("carPoints")
	while type(raw) ~= "string" do
		task.wait(0.5)
		raw = cityData:GetAttribute("carPoints")
	end
	local out: { Vector3 } = {}
	local ok, decoded = pcall(function()
		return HttpService:JSONDecode(raw :: string)
	end)
	if ok and type(decoded) == "table" then
		for _, p in decoded do
			table.insert(out, Vector3.new(p.x, p.y, p.z))
		end
	end
	return out
end

-- Road centre lines (CityLayout): roadC(k) = -half + road/2 + k * pitch.
local cityCfg = Balance.city
local pitch = cityCfg.slab + cityCfg.road
local half = (cityCfg.blocks * pitch + cityCfg.road) / 2

-- Signed offset from the nearest road centre line along one axis.
local function roadOffset(c: number): number
	local k = math.floor((c + half - cityCfg.road / 2) / pitch + 0.5)
	return c - (-half + cityCfg.road / 2 + k * pitch)
end

-- The parked car's frame at a car point: kerbside, facing the lane's traffic
-- direction (right-hand traffic). Local -Z is forward, +X toward the kerb.
local function bayFrame(p: Vector3): CFrame
	local ox, oz = roadOffset(p.X), roadOffset(p.Z)
	local yaw
	if math.abs(ox) <= cityCfg.road / 2 and math.abs(ox) >= math.abs(oz) then
		-- road runs along Z
		yaw = if ox >= 0 then 0 else math.pi
	else
		-- road runs along X
		yaw = if oz >= 0 then -math.pi / 2 else math.pi / 2
	end
	return CFrame.new(p.X, 0, p.Z) * CFrame.Angles(0, yaw, 0)
end

type Point = { pos: Vector3, frame: CFrame }
local points: { Point } = {}

local markers = Instance.new("Folder")
markers.Name = "CarPoints"

local function deco(name: string, size: Vector3, cf: CFrame, color: Color3, mat: Enum.Material): Part
	local p = Instance.new("Part")
	p.Name = name
	p.Anchored = true
	p.Size = size
	p.CFrame = cf
	p.Color = color
	p.Material = mat
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.CastShadow = false
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Parent = markers
	return p
end

for _, pos in readPoints() do
	local frame = bayFrame(pos)
	table.insert(points, { pos = pos, frame = frame })
	-- painted bay, open to the kerb: lines at y 0.045 like the lane lines (look notes 1.3)
	local white = Color3.fromRGB(220, 220, 214)
	local mat = Enum.Material.SmoothPlastic
	deco("BayLine", Vector3.new(0.5, 0.05, 20), frame * CFrame.new(-5, 0.045, 0), white, mat)
	deco("BayLine", Vector3.new(5, 0.05, 0.5), frame * CFrame.new(-2.25, 0.045, -10), white, mat)
	deco("BayLine", Vector3.new(5, 0.05, 0.5), frame * CFrame.new(-2.25, 0.045, 10), white, mat)
	-- sign on the sidewalk: blue board with a white P over CAR, facing the road
	local post = deco("SignPost", Vector3.new(0.35, 7, 0.35), frame * CFrame.new(7, 0.8 + 3.5, -8), Color3.fromRGB(44, 47, 51), Enum.Material.Metal)
	post.CanCollide = true
	post.CanQuery = true
	local board =
		deco("SignBoard", Vector3.new(0.25, 3, 2.6), frame * CFrame.new(7, 0.8 + 7.6, -8), Color3.fromRGB(32, 90, 180), mat)
	for _, face in { Enum.NormalId.Left, Enum.NormalId.Right } do
		local sg = Instance.new("SurfaceGui")
		sg.Face = face
		sg.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
		sg.PixelsPerStud = 20
		sg.Parent = board
		local big = Instance.new("TextLabel")
		big.BackgroundTransparency = 1
		big.Size = UDim2.fromScale(1, 0.7)
		big.Font = Enum.Font.GothamBlack
		big.TextScaled = true
		big.TextColor3 = Color3.new(1, 1, 1)
		big.Text = "P"
		big.Parent = sg
		local small = big:Clone()
		small.Position = UDim2.fromScale(0, 0.68)
		small.Size = UDim2.fromScale(1, 0.26)
		small.Text = "CAR"
		small.Parent = sg
	end
end
markers.Parent = workspace

local function nearestPoint(pos: Vector3): (Point?, number)
	local best, bestD = nil, math.huge
	for _, pt in points do
		local d = Vector2.new(pos.X - pt.pos.X, pos.Z - pt.pos.Z).Magnitude
		if d < bestD then
			best, bestD = pt, d
		end
	end
	return best, bestD
end

---------------------------------------------------------------------------
-- Join slots (car colour)

local slotOf: { [Player]: number } = {}

local function takeSlot(player: Player)
	local used = {}
	for _, s in slotOf do
		used[s] = true
	end
	for s = 1, #SLOT_COLORS do
		if not used[s] then
			slotOf[player] = s
			return
		end
	end
	slotOf[player] = (player.UserId % #SLOT_COLORS) + 1
end

---------------------------------------------------------------------------
-- Cars

type Car = {
	model: Model,
	base: BasePart,
	driver: VehicleSeat,
	passenger: Seat,
	owner: Player?, -- nil once the owner died or left (abandoned)
	ownerId: number,
	emptySince: number?,
	flippedSince: number?,
	driverPlayer: Player?,
}

local cars: { [Model]: Car } = {}
local carOf: { [Player]: Car } = {}
local lastSpawn: { [Player]: number } = {}

local function occupied(car: Car): boolean
	return car.driver.Occupant ~= nil or car.passenger.Occupant ~= nil
end

local function setOwner(car: Car, player: Player?)
	for _, d in car.model:GetDescendants() do
		if d:IsA("BasePart") and not d.Anchored then
			pcall(function()
				if d:CanSetNetworkOwnership() then
					d:SetNetworkOwner(player)
				end
			end)
		end
	end
end

local function updateLights(car: Car)
	local on = ReplicatedStorage:GetAttribute("Night") == true and car.driver.Occupant ~= nil
	for _, name in { "Headlight_L", "Headlight_R" } do
		local p = car.model:FindFirstChild(name) :: BasePart?
		if p then
			p.Material = if on then Enum.Material.Neon else Enum.Material.SmoothPlastic
			local c = p:GetAttribute(if on then "OnColor" else "OffColor")
			if typeof(c) == "Color3" then
				p.Color = c
			end
		end
	end
	local chassis = car.model:FindFirstChild("Chassis")
	local beam = chassis and chassis:FindFirstChild("HeadBeam") :: SpotLight?
	if beam then
		beam.Enabled = on
	end
end

local function removeCar(car: Car)
	if cars[car.model] ~= car then
		return
	end
	cars[car.model] = nil
	if car.owner and carOf[car.owner] == car then
		carOf[car.owner] = nil
	end
	car.model:Destroy()
end

local function abandon(car: Car)
	if car.owner and carOf[car.owner] == car then
		carOf[car.owner] = nil
	end
	car.owner = nil
end

local function seatPrompt(seat: BasePart, action: string): ProximityPrompt
	local prompt = Instance.new("ProximityPrompt")
	prompt.ActionText = action
	prompt.ObjectText = "Car"
	prompt.HoldDuration = 0
	prompt.MaxActivationDistance = 10
	prompt.RequiresLineOfSight = false
	prompt.KeyboardKeyCode = if action == "Drive" then Enum.KeyCode.E else Enum.KeyCode.Q
	prompt.Parent = seat
	return prompt
end

local function aliveHumanoid(player: Player): (Humanoid?, BasePart?)
	local char = player.Character
	if not char then
		return nil, nil
	end
	local hum = char:FindFirstChildOfClass("Humanoid")
	local root = char:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not hum or hum.Health <= 0 or not root then
		return nil, nil
	end
	return hum, root
end

local function trySit(player: Player, seat: Seat | VehicleSeat)
	local hum = aliveHumanoid(player)
	if not hum or hum.SeatPart ~= nil or seat.Occupant ~= nil then
		return
	end
	seat:Sit(hum)
end

local function register(model: Model, owner: Player): Car
	local car: Car = {
		model = model,
		base = model.PrimaryPart :: BasePart,
		driver = model:FindFirstChild("DriverSeat") :: VehicleSeat,
		passenger = model:FindFirstChild("PassengerSeat") :: Seat,
		owner = owner,
		ownerId = owner.UserId,
		emptySince = nil,
		flippedSince = nil,
		driverPlayer = nil,
	}
	cars[model] = car

	local drivePrompt = seatPrompt(car.driver, "Drive")
	local ridePrompt = seatPrompt(car.passenger, "Ride")
	drivePrompt.Triggered:Connect(function(player)
		trySit(player, car.driver)
	end)
	ridePrompt.Triggered:Connect(function(player)
		trySit(player, car.passenger)
	end)

	car.driver:GetPropertyChangedSignal("Occupant"):Connect(function()
		local hum = car.driver.Occupant
		drivePrompt.Enabled = hum == nil
		local player = if hum then Players:GetPlayerFromCharacter(hum.Parent) else nil
		car.driverPlayer = player
		-- the driver's client simulates the car; nobody driving: the server holds it
		setOwner(car, player)
		updateLights(car)
	end)
	car.passenger:GetPropertyChangedSignal("Occupant"):Connect(function()
		ridePrompt.Enabled = car.passenger.Occupant == nil
	end)
	model.Destroying:Connect(function()
		if cars[model] == car then
			cars[model] = nil
		end
		if car.owner and carOf[car.owner] == car then
			carOf[car.owner] = nil
		end
	end)
	return car
end

-- True when a car parked at `cf` would land on another car, a player (the one asking
-- usually stands in the bay) or a walker or officer. The box is the car plus 1 stud
-- all round, so nobody is pushed out by the physics solver (or flung).
local function spawnBlocked(cf: CFrame, ignore: Model?): boolean
	local params = OverlapParams.new()
	params.FilterType = Enum.RaycastFilterType.Include
	local include: { Instance } = { carsFolder }
	for _, name in { "PoliceCars", "Townsfolk", "Cops" } do
		local f = workspace:FindFirstChild(name)
		if f then
			table.insert(include, f)
		end
	end
	for _, p in Players:GetPlayers() do
		if p.Character then
			table.insert(include, p.Character)
		end
	end
	params.FilterDescendantsInstances = include
	for _, part in workspace:GetPartBoundsInBox(cf * CFrame.new(0, 3.5, 0), Vector3.new(10, 6, 19), params) do
		local m = part:FindFirstAncestorOfClass("Model")
		if m and m ~= ignore then
			return true
		end
	end
	return false
end

Remotes.SpawnCar.OnServerEvent:Connect(function(player: Player)
	local now = os.clock()
	if now - (lastSpawn[player] or -math.huge) < SPAWN_COOLDOWN then
		return
	end
	local hum, root = aliveHumanoid(player)
	if not hum or not root or hum.SeatPart ~= nil then
		return
	end
	local pt, dist = nearestPoint(root.Position)
	if not pt or dist > CAR.pointReach then
		return
	end
	lastSpawn[player] = now

	-- the old car goes, unless friends are still in it (then it is just left behind)
	local old = carOf[player]
	if old then
		if occupied(old) then
			abandon(old)
		else
			removeCar(old)
		end
	end

	-- the bay, or a little along the road if a car or someone (often the player
	-- asking) is in it
	local frame: CFrame? = nil
	for _, shift in { 0, -15, 15, -30, 30, -40, 40 } do
		local cf = pt.frame * CFrame.new(0, 0, shift)
		if not spawnBlocked(cf, nil) then
			frame = cf
			break
		end
	end
	if not frame then
		Remotes.Toast:FireClient(player, "Car", "The car point is full. Try another one.", 3)
		return
	end

	local model = CarBuilder.build(SLOT_COLORS[slotOf[player] or 1], false)
	model.Name = player.Name .. "Car"
	model:SetAttribute("Owner", player.UserId)
	model:PivotTo((frame :: CFrame) * CFrame.new(0, 0.3, 0))
	model.Parent = carsFolder
	carOf[player] = register(model, player)
	setOwner(carOf[player], nil)
end)

Remotes.EnterCar.OnServerEvent:Connect(function(player: Player)
	local hum, root = aliveHumanoid(player)
	if not hum or not root or hum.SeatPart ~= nil then
		return
	end
	-- your own car (even one abandoned when you died) wins when it is in reach, as the
	-- client's CAR button promises; otherwise the nearest car with a free seat
	local list: { Car } = {}
	local cands = {}
	for _, car in cars do
		table.insert(list, car)
		table.insert(cands, {
			d = (car.base.Position - root.Position).Magnitude,
			own = car.ownerId == player.UserId,
			free = car.driver.Occupant == nil or car.passenger.Occupant == nil,
		})
	end
	local idx = Delivery.pickCar(cands, ENTER_REACH)
	local best = if idx then list[idx] else nil
	if best then
		trySit(player, if best.driver.Occupant == nil then best.driver else best.passenger)
	end
end)

---------------------------------------------------------------------------
-- Death and leaving

local function onCharacter(player: Player, char: Model)
	local hum = char:WaitForChild("Humanoid", 10) :: Humanoid?
	if not hum then
		return
	end
	hum.Died:Connect(function()
		-- free the seat: the dead body doesn't keep a friend's car (or the driver's)
		local seat = hum.SeatPart
		if seat then
			local w = seat:FindFirstChild("SeatWeld")
			if w then
				w:Destroy()
			end
		end
		local car = carOf[player]
		if car then
			abandon(car)
		end
	end)
end

local function onPlayer(player: Player)
	takeSlot(player)
	player.CharacterAdded:Connect(function(char)
		onCharacter(player, char)
	end)
	if player.Character then
		task.spawn(onCharacter, player, player.Character)
	end
end

Players.PlayerAdded:Connect(onPlayer)
for _, p in Players:GetPlayers() do
	task.spawn(onPlayer, p)
end

Players.PlayerRemoving:Connect(function(player)
	local car = carOf[player]
	if car then
		abandon(car)
	end
	for _, c in cars do
		if c.driverPlayer == player then
			c.driverPlayer = nil
		end
	end
	slotOf[player] = nil
	lastSpawn[player] = nil
end)

ReplicatedStorage:GetAttributeChangedSignal("Night"):Connect(function()
	for _, car in cars do
		updateLights(car)
	end
end)

---------------------------------------------------------------------------
-- Upkeep: abandoned cars, flipped cars, fallen cars (1 Hz)

task.spawn(function()
	while true do
		task.wait(1)
		local now = os.clock()
		for _, car in cars do
			if not car.model.Parent or not car.base.Parent then
				removeCar(car)
				continue
			end
			if car.base.Position.Y < workspace.FallenPartsDestroyHeight + 50 then
				removeCar(car)
				continue
			end
			-- removal after abandonS once abandoned and empty
			if car.owner == nil and not occupied(car) then
				car.emptySince = car.emptySince or now
				if now - (car.emptySince :: number) >= CAR.abandonS then
					removeCar(car)
					continue
				end
			else
				car.emptySince = nil
			end
			-- back on its wheels after FLIP_S on its side or roof
			if car.base.CFrame.UpVector.Y < 0.3 then
				car.flippedSince = car.flippedSince or now
				if now - (car.flippedSince :: number) >= FLIP_S then
					car.flippedSince = nil
					local look = car.base.CFrame.LookVector
					local flat = Vector3.new(look.X, 0, look.Z)
					if flat.Magnitude < 0.1 then
						flat = Vector3.new(0, 0, -1)
					end
					local pos = car.base.Position
					car.model:PivotTo(CFrame.lookAt(Vector3.new(pos.X, 0.6, pos.Z), Vector3.new(pos.X, 0.6, pos.Z) + flat))
					for _, d in car.model:GetDescendants() do
						if d:IsA("BasePart") then
							d.AssemblyLinearVelocity = Vector3.zero
							d.AssemblyAngularVelocity = Vector3.zero
						end
					end
				end
			else
				car.flippedSince = nil
			end
		end
	end
end)

---------------------------------------------------------------------------
-- Car hits on walkers

local function npcModel(part: BasePart): (Model?, Humanoid?)
	local node: Instance? = part.Parent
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

local killAcc = 0
RunService.Heartbeat:Connect(function(dt)
	killAcc += dt
	if killAcc < KILL_TICK then
		return
	end
	killAcc = 0

	local include = {}
	for _, name in NPC_FOLDERS do
		local f = workspace:FindFirstChild(name)
		if f then
			table.insert(include, f)
		end
	end
	if #include == 0 then
		return
	end
	local params = OverlapParams.new()
	params.FilterType = Enum.RaycastFilterType.Include
	params.FilterDescendantsInstances = include

	for _, car in cars do
		local driver = car.driverPlayer
		if not driver or driver.Parent ~= Players then
			continue
		end
		local vel = car.base.AssemblyLinearVelocity
		local speed = Vector3.new(vel.X, 0, vel.Z).Magnitude
		if not Delivery.carKill(speed, Balance) then
			continue
		end
		-- the body's box, a little bigger, pushed forward along the motion
		local cf = car.base.CFrame * CFrame.new(0, 2, 0) + vel.Unit * 1.5
		local hit: { [Model]: Humanoid } = {}
		for _, part in workspace:GetPartBoundsInBox(cf, Vector3.new(8.5, 6, 17.5), params) do
			local model, hum = npcModel(part)
			if model and hum and hum.Health > 0 and not Players:GetPlayerFromCharacter(model) then
				hit[model] = hum
			end
		end
		for model, hum in hit do
			local dmg = hum.Health
			local root = model:FindFirstChild("HumanoidRootPart") :: BasePart?
			local pos = if root then root.Position else car.base.Position
			hum.Health = 0
			-- after the damage, as GunService does: Townsfolk records the attacker
			ServerHit:Fire(driver, model, dmg, false, pos)
			if root then
				-- thrown forward and up a little
				root.AssemblyLinearVelocity = vel * 0.6 + Vector3.new(0, 25, 0)
			end
		end
	end
end)
