--!strict
-- Police AI (plan Task 7): police cars that drive the road grid, and officers on
-- foot. Police.server owns the wanted level and decides how many cars there are;
-- this module moves them.
--
--   CopAI.init(ctx)                      once, see Ctx below
--   CopAI.spawnCar(cf: CFrame) -> Car    a police car with its crew aboard
--   CopAI.cars, CopAI.cops               live lists (arrays)
--   CopAI.leave(car)                     recall its officers, then drive away
--   CopAI.footCount() -> number          officers on foot (alive)
--   CopAI.lineClear(a, b) -> boolean     no building between two points
--   CopAI.clear()                        everything goes (server empty)
--
-- Police cars (CarBuilder.build(_, true), in workspace.PoliceCars) are physics cars
-- owned by the server, moved by two movers on the Base: a LinearVelocity in the
-- ground plane (speed along the car's heading) and an AlignOrientation (heading).
-- The wheels roll freely and the front wheels steer for the look. Routes follow
-- the road grid in the right-hand lane (Logic/RoadRoute). Stuck for 1.2 s: back up.
-- Wedged (WEDGE_TRIES back-ups within WEDGE_R studs of one spot): a chasing car
-- gives up and leaves; a leaving car that is still wedged is removed.
--
-- Officers (NpcRig.cop, in workspace.Cops, registered with Townsfolk through
-- RegisterNpc so their death, loot and "copKill" are handled there) get out of the
-- parked car beside its doors. They run at the target with simple look-ahead
-- avoidance around buildings. From footStars they stop within shootR with a clear
-- line of sight, face the target, raise the pistol and fire bursts; below that the
-- one officer out runs up to arrest. They walk back and get in when recalled.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local ServerScriptService = game:GetService("ServerScriptService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Balance = require(Shared:WaitForChild("Balance"))
local Remotes = require(Shared:WaitForChild("Remotes"))
local Logic = Shared:WaitForChild("Logic")
local Wanted = require(Logic:WaitForChild("Wanted"))
local RoadRoute = require(Logic:WaitForChild("RoadRoute"))
local Server = ServerScriptService:WaitForChild("Server")
local NpcRig = require(Server:WaitForChild("NpcRig"))
local CarBuilder = require(Server:WaitForChild("CarBuilder"))

local C = Balance.crime
local S = Balance.studs
local M = Balance.STUDS_PER_M

local LANE = 7 -- right-hand lane, studs from the road centre line
local WP_REACH = 14
local RUN_SPEED = 17 -- officers run a touch faster than a player walks (16)
local WALK_SPEED = 9
local COP_STEP = 0.06 -- fast enough for the 0.12 s shot gap in a burst
local DOOR_X = 5.6
local ARREST_R = 3
local RECALL_FAR = 2.2 -- officers go back once the target is this many stopR away
local BOARD_TIMEOUT = 25
local LEAVE_TIMEOUT = 45
local WEDGE_TRIES = 4 -- back-ups near one spot before a car gives up
local WEDGE_R = 25 -- studs: moving further than this from that spot clears the count
local RUN_ANIM = "rbxassetid://913376220" -- Roblox's default R15 run
local IDLE_ANIM = "rbxassetid://507766388" -- Roblox's default R15 idle

export type Ctx = {
	stars: () -> number,
	-- the player an officer or car at `pos` goes after: (player, character, root)
	target: (pos: Vector3) -> (Player?, Model?, BasePart?),
}

export type Car = {
	model: Model,
	base: BasePart,
	rig: Instance,
	lv: LinearVelocity,
	align: AlignOrientation,
	yaw: number,
	v: number,
	state: string, -- "chase", "parked", "leave"
	route: { RoadRoute.P },
	wp: number,
	routeAt: number,
	goal: Vector3?,
	crew: number, -- officers this car brought
	lost: number, -- of them killed
	out: { Cop }, -- deployed and alive
	stuckT: number,
	revT: number,
	seatedT: number, -- parked while the target sits in a stopped car
	wedgeAt: Vector3?, -- where the current series of back-ups started
	wedgeN: number, -- back-ups in that series
	since: number, -- when the state began
	dead: boolean,
}

export type Cop = {
	model: Model,
	hum: Humanoid,
	root: BasePart,
	head: BasePart,
	muzzle: Attachment?,
	shoulder: Motor6D?,
	shoulderC0: CFrame,
	car: Car?,
	state: string, -- "chase", "return"
	side: number, -- flank offset, -1 or 1
	burstLeft: number,
	nextShot: number,
	aiming: boolean,
	lastPos: Vector3,
	stuckT: number,
	detour: Vector3?,
	detourT: number,
	returnSince: number,
	run: AnimationTrack?,
	idle: AnimationTrack?,
	dead: boolean,
}

local CopAI = {}
CopAI.cars = {} :: { Car }
CopAI.cops = {} :: { Cop }

local ctx: Ctx
local rng = Random.new()
local lines = RoadRoute.lines(Balance.city)

local carsFolder = Instance.new("Folder")
carsFolder.Name = "PoliceCars"
carsFolder.Parent = workspace
local copsFolder = Instance.new("Folder")
copsFolder.Name = "Cops" -- Cars.server looks here for run-overs
copsFolder.Parent = workspace

local ServerStorage = game:GetService("ServerStorage")
local RegisterNpc = ServerStorage:WaitForChild("RegisterNpc") :: BindableEvent

---------------------------------------------------------------------------
-- Raycasts

local cityParams = RaycastParams.new()
cityParams.FilterType = Enum.RaycastFilterType.Include
cityParams.IgnoreWater = true
local function refreshCity()
	local city = workspace:FindFirstChild("City")
	cityParams.FilterDescendantsInstances = if city then { city } else {}
end
refreshCity()

-- A clear line between two points (only buildings and other city parts block it).
function CopAI.lineClear(a: Vector3, b: Vector3): boolean
	return workspace:Raycast(a, b - a, cityParams) == nil
end
local clearLine = CopAI.lineClear

local function flat(v: Vector3): Vector3
	return Vector3.new(v.X, 0, v.Z)
end

local function wrap(a: number): number
	return (a + math.pi) % (2 * math.pi) - math.pi
end

local function yawTo(dx: number, dz: number): number
	return math.atan2(-dx, -dz) -- the model's front is -Z
end

---------------------------------------------------------------------------
-- Officers

-- A plain pistol in the right hand (dark slide and grip), muzzle forward.
local function giveGun(model: Model): Attachment?
	local hand = (model:FindFirstChild("RightHand") or model:FindFirstChild("Right Arm")) :: BasePart?
	if not hand then
		return nil
	end
	local function part(name: string, size: Vector3, color: Color3, mat: Enum.Material): Part
		local p = Instance.new("Part")
		p.Name = name
		p.Size = size
		p.Color = color
		p.Material = mat
		p.CanCollide = false
		p.CanTouch = false
		p.CanQuery = false
		p.CastShadow = false
		p.Massless = true
		p.TopSurface = Enum.SurfaceType.Smooth
		p.BottomSurface = Enum.SurfaceType.Smooth
		return p
	end
	local handle = part("GunHandle", Vector3.new(0.2, 0.13, 0.84), Color3.fromRGB(37, 39, 44), Enum.Material.SmoothPlastic)
	-- held like a Tool: the grip at the hand's grip point (R15 RightGripAttachment)
	local gripAtt = hand:FindFirstChild("RightGripAttachment") :: Attachment?
	local c0 = if gripAtt then gripAtt.CFrame else CFrame.new(0, -1, 0) * CFrame.Angles(-math.pi / 2, 0, 0)
	local grip = CFrame.new(0, -0.22, 0.25)
	handle.CFrame = hand.CFrame * c0 * grip:Inverse()
	local w = Instance.new("Weld")
	w.Part0 = hand
	w.Part1 = handle
	w.C0 = c0
	w.C1 = grip
	w.Parent = handle
	handle.Parent = model
	local function add(p: BasePart, off: CFrame)
		p.CFrame = handle.CFrame * off
		local wc = Instance.new("WeldConstraint")
		wc.Part0 = handle
		wc.Part1 = p
		wc.Parent = p
		p.Parent = model
	end
	local slide = part("GunSlide", Vector3.new(0.22, 0.18, 0.98), Color3.fromRGB(43, 46, 52), Enum.Material.Metal)
	add(slide, CFrame.new(0, 0.155, -0.02))
	add(
		part("GunGrip", Vector3.new(0.19, 0.44, 0.26), Color3.fromRGB(34, 35, 38), Enum.Material.Concrete),
		CFrame.new(0, -0.26, 0.26) * CFrame.Angles(math.rad(-15), 0, 0)
	)
	local muzzle = Instance.new("Attachment")
	muzzle.Name = "Muzzle"
	muzzle.Position = Vector3.new(0, 0.02, -0.52)
	muzzle.Parent = slide
	return muzzle
end

local function loadAnim(hum: Humanoid, id: string, looped: boolean): AnimationTrack?
	if hum.RigType ~= Enum.HumanoidRigType.R15 then
		return nil
	end
	local ok, track = pcall(function()
		local animator = hum:FindFirstChildOfClass("Animator")
		if not animator then
			animator = Instance.new("Animator")
			animator.Parent = hum
		end
		local anim = Instance.new("Animation")
		anim.AnimationId = id
		local t = (animator :: Animator):LoadAnimation(anim)
		t.Looped = looped
		return t
	end)
	return if ok then track else nil
end

local function groundAt(pos: Vector3): Vector3
	local hit = workspace:Raycast(pos + Vector3.new(0, 8, 0), Vector3.new(0, -30, 0), cityParams)
	return if hit then hit.Position else Vector3.new(pos.X, 0, pos.Z)
end

local function spawnCop(car: Car, side: number): Cop?
	local ok, model = pcall(NpcRig.cop, rng)
	if not ok or not model then
		warn("[Police] could not build a cop: " .. tostring(model))
		return nil
	end
	local hum = model:FindFirstChildOfClass("Humanoid") :: Humanoid
	local root = (model.PrimaryPart or model:FindFirstChild("HumanoidRootPart")) :: BasePart?
	local head = model:FindFirstChild("Head") :: BasePart?
	if not root or not head then
		model:Destroy()
		return nil
	end
	hum.MaxHealth = C.copHp
	hum.Health = C.copHp
	hum.WalkSpeed = RUN_SPEED
	hum.JumpPower = 36 -- can hop a kerb or a low obstacle when stuck

	local muzzle = giveGun(model)
	local shoulder = nil :: Motor6D?
	local upper = model:FindFirstChild("RightUpperArm")
	if upper then
		shoulder = upper:FindFirstChild("RightShoulder") :: Motor6D?
	else
		local torso = model:FindFirstChild("Torso")
		shoulder = torso and torso:FindFirstChild("Right Shoulder") :: Motor6D?
	end

	-- beside its door, facing the way the car faces
	local door = car.base.CFrame * CFrame.new(side * DOOR_X, 0, 1)
	local ground = groundAt(door.Position)
	local pivot = model:GetPivot()
	local bbCf, bbSize = model:GetBoundingBox()
	local above = pivot.Position.Y - (bbCf.Position.Y - bbSize.Y / 2)
	local at = Vector3.new(ground.X, ground.Y + above + 0.05, ground.Z)
	local look = flat(car.base.CFrame.LookVector)
	model:PivotTo(CFrame.lookAt(at, at + (if look.Magnitude > 0.1 then look else Vector3.new(0, 0, -1))))
	model.ModelStreamingMode = Enum.ModelStreamingMode.Atomic
	model.Parent = copsFolder
	pcall(function()
		root:SetNetworkOwner(nil)
	end)
	RegisterNpc:Fire(model, { kind = "cop" })

	local cop: Cop = {
		model = model,
		hum = hum,
		root = root,
		head = head,
		muzzle = muzzle,
		shoulder = shoulder,
		shoulderC0 = if shoulder then shoulder.C0 else CFrame.new(),
		car = car,
		state = "chase",
		side = side,
		burstLeft = 0,
		nextShot = os.clock() + rng:NextNumber(0.4, 0.9), -- a beat to draw and aim
		aiming = false,
		lastPos = root.Position,
		stuckT = 0,
		detour = nil,
		detourT = 0,
		returnSince = 0,
		run = loadAnim(hum, RUN_ANIM, true),
		idle = loadAnim(hum, IDLE_ANIM, true),
		dead = false,
	}
	if cop.idle then
		cop.idle:Play(0.2)
	end
	if shoulder then
		shoulder.C0 = cop.shoulderC0 * CFrame.Angles(math.rad(25), 0, 0) -- low ready
	end
	hum.Running:Connect(function(speed: number)
		if cop.dead then
			return
		end
		local run = cop.run
		if run then
			if speed > 1 then
				if not run.IsPlaying then
					run:Play(0.15)
				end
				run:AdjustSpeed(speed / 16)
			elseif run.IsPlaying then
				run:Stop(0.2)
			end
		end
	end)
	hum.Died:Connect(function()
		cop.dead = true
		if cop.run then
			cop.run:Stop(0)
		end
		if cop.idle then
			cop.idle:Stop(0)
		end
		local c = cop.car
		if c then
			c.lost += 1
		end
	end)
	table.insert(CopAI.cops, cop)
	table.insert(car.out, cop)
	return cop
end

-- Arm raised toward the target (pitch from the height difference), or lowered.
local function aim(cop: Cop, at: Vector3?)
	local sh = cop.shoulder
	if not sh then
		return
	end
	if at then
		local d = at - cop.head.Position
		local pitch = math.clamp(math.atan2(d.Y, flat(d).Magnitude), -0.5, 0.5)
		sh.C0 = cop.shoulderC0 * CFrame.Angles(math.pi / 2 + pitch, 0, 0)
		cop.aiming = true
	elseif cop.aiming then
		-- low ready: arm a little forward, the muzzle toward the ground ahead
		sh.C0 = cop.shoulderC0 * CFrame.Angles(math.rad(25), 0, 0)
		cop.aiming = false
	end
end

local function face(cop: Cop, at: Vector3)
	local pos = cop.root.Position
	local look = Vector3.new(at.X, pos.Y, at.Z)
	if (look - pos).Magnitude > 0.5 then
		cop.root.CFrame = CFrame.lookAt(pos, look)
	end
end

local function removeFrom<T>(list: { T }, item: T)
	local i = table.find(list, item)
	if i then
		table.remove(list, i)
	end
end

local function board(cop: Cop)
	cop.dead = true
	removeFrom(CopAI.cops, cop)
	local car = cop.car
	if car then
		removeFrom(car.out, cop)
	end
	cop.model:Destroy() -- Townsfolk forgets it (Destroying), no loot
end

-- Walks toward goal, around buildings: a ray ahead at waist height; if blocked, the
-- first clear heading of +-45, +-90 and +-135 degrees for a short detour.
local function moveTo(cop: Cop, goal: Vector3, now: number)
	local pos = cop.root.Position
	if cop.detour and now < cop.detourT and (flat(cop.detour - pos)).Magnitude > 2 then
		cop.hum:MoveTo(cop.detour)
		return
	end
	cop.detour = nil
	local dir = flat(goal - pos)
	if dir.Magnitude < 0.5 then
		cop.hum:MoveTo(pos)
		return
	end
	dir = dir.Unit
	local probe = math.min(8, (flat(goal - pos)).Magnitude)
	if workspace:Raycast(pos, dir * probe, cityParams) == nil then
		cop.hum:MoveTo(goal)
		return
	end
	for _, deg in { 45, -45, 90, -90, 135, -135 } do
		local a = math.rad(deg * cop.side)
		local d = CFrame.Angles(0, a, 0):VectorToWorldSpace(dir)
		if workspace:Raycast(pos, d * 10, cityParams) == nil then
			cop.detour = pos + d * 10
			cop.detourT = now + 1.2
			cop.hum:MoveTo(cop.detour)
			return
		end
	end
	cop.hum:MoveTo(goal) -- boxed in: let the humanoid try
end

local function shoot(cop: Cop, char: Model, stars: number)
	local hum = char:FindFirstChildOfClass("Humanoid")
	local tRoot = char:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not hum or not tRoot or hum.Health <= 0 then
		return
	end
	local from = if cop.muzzle then cop.muzzle.WorldPosition else cop.head.Position
	local hitRoll = rng:NextNumber() < Wanted.acc(stars, Balance)
	local aimAt: Vector3
	if hitRoll then
		local torso = (char:FindFirstChild("UpperTorso") or char:FindFirstChild("Torso") or tRoot) :: BasePart
		aimAt = torso.Position + Vector3.new(rng:NextNumber(-0.4, 0.4), rng:NextNumber(-0.5, 0.6), rng:NextNumber(-0.4, 0.4))
	else
		-- a near miss: past the shoulder, at the feet, or over the head
		local side = flat(tRoot.Position - from)
		local right = if side.Magnitude > 0.1 then Vector3.new(-side.Unit.Z, 0, side.Unit.X) else Vector3.xAxis
		local s = if rng:NextNumber() < 0.5 then -1 else 1
		aimAt = tRoot.Position + right * s * rng:NextNumber(1.8, 4) + Vector3.new(0, rng:NextNumber(-3, 2.5), 0)
	end
	local dir = aimAt - from
	if dir.Magnitude < 0.1 then
		return
	end
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.IgnoreWater = true
	if hitRoll then
		params.FilterDescendantsInstances = { copsFolder, carsFolder }
	else
		-- a miss never hits a player: it flies past into the street
		local ignore: { Instance } = { copsFolder, carsFolder }
		for _, p in Players:GetPlayers() do
			if p.Character then
				table.insert(ignore, p.Character)
			end
		end
		params.FilterDescendantsInstances = ignore
	end
	local range = math.max(dir.Magnitude * 1.6, S.shootR * 1.5)
	local result = workspace:Raycast(from, dir.Unit * range, params)
	local endPos = if result then result.Position else from + dir.Unit * range

	if hitRoll and result then
		-- the target, or the car they sit in (shots go through the windows)
		local inst = result.Instance
		local seat = hum.SeatPart
		local carModel = seat and seat.Parent
		if inst:IsDescendantOf(char) or (carModel and inst:IsDescendantOf(carModel)) then
			hum:TakeDamage(Wanted.dmg(stars, Balance))
		end
	end
	Remotes.Tracer:FireAllClients("pistol", from, endPos, if result then result.Normal else nil, if result then result.Instance else nil)
end

local function stepCop(cop: Cop, now: number)
	if cop.dead then
		return
	end
	if not cop.model.Parent or cop.hum.Health <= 0 then
		cop.dead = true
		return
	end
	local pos = cop.root.Position
	local car = cop.car
	local stars = ctx.stars()

	-- stuck: hop and try another way round
	local moved = (flat(pos - cop.lastPos)).Magnitude
	if cop.hum.MoveDirection.Magnitude > 0.1 and moved < 0.25 then
		cop.stuckT += COP_STEP
		if cop.stuckT > 0.8 then
			cop.hum.Jump = true
			cop.side = -cop.side
			cop.detour = nil
			cop.stuckT = 0
		end
	else
		cop.stuckT = 0
	end
	cop.lastPos = pos

	if cop.state == "return" then
		aim(cop, nil)
		cop.hum.AutoRotate = true
		if not car or car.dead or not car.model.Parent then
			if now - cop.returnSince > 3 then
				board(cop) -- its car is gone: picked up elsewhere
			end
			return
		end
		local door = (car.base.CFrame * CFrame.new(cop.side * DOOR_X, 0, 1)).Position
		cop.hum.WalkSpeed = if (flat(door - pos)).Magnitude > 40 then RUN_SPEED else WALK_SPEED + 3
		if (flat(door - pos)).Magnitude < 4 or now - cop.returnSince > BOARD_TIMEOUT then
			board(cop)
			return
		end
		moveTo(cop, door, now)
		return
	end

	local player, char, tRoot = ctx.target(pos)
	if not player or not char or not tRoot or stars <= 0 then
		cop.state = "return"
		cop.returnSince = now
		return
	end
	local tPos = tRoot.Position
	local d = (tPos - pos).Magnitude
	local shoots = Wanted.shoots(stars, Balance)
	local eye = cop.head.Position
	local tHead = char:FindFirstChild("Head") :: BasePart?
	local seesIt = d <= S.shootR and clearLine(eye, if tHead then tHead.Position else tPos)

	if shoots and seesIt then
		-- plant, face, aim, fire in bursts
		cop.hum:MoveTo(pos)
		cop.hum.AutoRotate = false
		face(cop, tPos)
		aim(cop, tPos)
		if now >= cop.nextShot then
			if cop.burstLeft <= 0 then
				cop.burstLeft = rng:NextInteger(C.burst[1], C.burst[2])
			end
			shoot(cop, char, stars)
			cop.burstLeft -= 1
			cop.nextShot = now
				+ (if cop.burstLeft > 0 then C.shotGap else rng:NextNumber(C.burstGap[1], C.burstGap[2]))
		end
		return
	end

	cop.hum.AutoRotate = true
	cop.burstLeft = 0
	if shoots then
		-- closing in, gun at low ready; partners spread to either side. Out of range:
		-- to a spot well inside it; in range but no clear line: straight at them.
		aim(cop, nil)
		cop.hum.WalkSpeed = RUN_SPEED
		local toCop = flat(pos - tPos)
		local goal = tPos
		if toCop.Magnitude > 1 then
			local right = Vector3.new(-toCop.Unit.Z, 0, toCop.Unit.X)
			if d > S.shootR then
				goal = tPos + toCop.Unit * S.shootR * 0.6 + right * cop.side * 8
			else
				goal = tPos + right * cop.side * 3
			end
		end
		moveTo(cop, goal, now)
		cop.nextShot = math.max(cop.nextShot, now + 0.35) -- raise and aim before the first shot
	else
		-- arrest: run up to them, then stand right there
		aim(cop, nil)
		cop.hum.WalkSpeed = RUN_SPEED
		if d > ARREST_R then
			moveTo(cop, tPos, now)
		else
			cop.hum:MoveTo(pos)
			face(cop, tPos)
		end
	end
end

---------------------------------------------------------------------------
-- Police cars

local function setHeadlights(car: Car)
	local on = ReplicatedStorage:GetAttribute("Night") == true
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

ReplicatedStorage:GetAttributeChangedSignal("Night"):Connect(function()
	for _, car in CopAI.cars do
		setHeadlights(car)
	end
end)

function CopAI.spawnCar(cf: CFrame): Car?
	refreshCity()
	local ok, model = pcall(CarBuilder.build, Color3.new(1, 1, 1), true)
	if not ok or not model then
		warn("[Police] could not build a police car: " .. tostring(model))
		return nil
	end
	local base = model.PrimaryPart :: BasePart
	local rig = model:FindFirstChild("Rig") :: Instance
	-- nobody gets in a police car
	for _, name in { "DriverSeat", "PassengerSeat" } do
		local seat = model:FindFirstChild(name) :: Seat?
		if seat then
			seat.Disabled = true
		end
	end
	-- wheels roll freely: the movers below drive the car
	for _, c in rig:GetChildren() do
		if c:IsA("CylindricalConstraint") then
			c.AngularActuatorType = Enum.ActuatorType.None
		end
	end

	local att = Instance.new("Attachment")
	att.Name = "Drive"
	att.Parent = base
	local lv = Instance.new("LinearVelocity")
	lv.Name = "DriveVelocity"
	lv.Attachment0 = att
	lv.RelativeTo = Enum.ActuatorRelativeTo.World
	lv.VelocityConstraintMode = Enum.VelocityConstraintMode.Plane
	lv.PrimaryTangentAxis = Vector3.xAxis
	lv.SecondaryTangentAxis = Vector3.zAxis
	lv.PlaneVelocity = Vector2.zero
	lv.Parent = base
	local align = Instance.new("AlignOrientation")
	align.Name = "Heading"
	align.Mode = Enum.OrientationAlignmentMode.OneAttachment
	align.Attachment0 = att
	align.Responsiveness = 18
	align.MaxTorque = 5e7
	align.Parent = base

	local _, yaw, _ = cf:ToOrientation()
	model:PivotTo(CFrame.new(cf.Position.X, 0.3, cf.Position.Z) * CFrame.Angles(0, yaw, 0))
	align.CFrame = CFrame.Angles(0, yaw, 0)
	model.Parent = carsFolder
	pcall(function()
		base:SetNetworkOwner(nil)
	end)
	lv.MaxForce = math.max(20000, base.AssemblyMass * 140)

	local car: Car = {
		model = model,
		base = base,
		rig = rig,
		lv = lv,
		align = align,
		yaw = yaw,
		v = 0,
		state = "chase",
		route = {},
		wp = 1,
		routeAt = -math.huge,
		goal = nil,
		crew = C.perCar,
		lost = 0,
		out = {},
		stuckT = 0,
		revT = 0,
		seatedT = 0,
		wedgeAt = nil,
		wedgeN = 0,
		since = os.clock(),
		dead = false,
	}
	model:SetAttribute("Flashing", true) -- PoliceLights.client flashes the bar
	setHeadlights(car)
	table.insert(CopAI.cars, car)
	return car
end

local function destroyCar(car: Car)
	if car.dead then
		return
	end
	car.dead = true
	removeFrom(CopAI.cars, car)
	for _, cop in car.out do
		cop.car = nil
	end
	car.model:Destroy()
end

local function recall(car: Car)
	local now = os.clock()
	for _, cop in car.out do
		if cop.state ~= "return" then
			cop.state = "return"
			cop.returnSince = now
		end
	end
end

function CopAI.leave(car: Car)
	if car.state == "leave" then
		return
	end
	recall(car)
	car.state = "leave"
	car.since = os.clock()
	car.routeAt = -math.huge
	car.model:SetAttribute("Flashing", false)
end

function CopAI.footCount(): number
	local n = 0
	for _, cop in CopAI.cops do
		if not cop.dead then
			n += 1
		end
	end
	return n
end

function CopAI.clear()
	for _, cop in table.clone(CopAI.cops) do
		board(cop)
	end
	for _, car in table.clone(CopAI.cars) do
		destroyCar(car)
	end
end

local function playerRoots(): { BasePart }
	local out = {}
	for _, p in Players:GetPlayers() do
		local char = p.Character
		local root = char and char:FindFirstChild("HumanoidRootPart")
		if root and root:IsA("BasePart") then
			table.insert(out, root)
		end
	end
	return out
end

-- The intersection farthest from every player: where a leaving car heads.
local function awayPoint(): Vector3
	local roots = playerRoots()
	local best, bestD = Vector3.new(lines[1], 0, lines[1]), -1
	for _, x in { lines[1], lines[#lines] } do
		for _, z in { lines[1], lines[#lines] } do
			local p = Vector3.new(x, 0, z)
			local dmin = math.huge
			for _, r in roots do
				dmin = math.min(dmin, (flat(r.Position) - p).Magnitude)
			end
			if dmin > bestD then
				best, bestD = p, dmin
			end
		end
	end
	return best
end

local function aboard(car: Car): number
	return math.max(0, car.crew - car.lost - #car.out)
end

-- Up to `out` officers of this car on foot (driver's side first), within footMax.
local function deploy(car: Car, out: number)
	local can = math.min(out - #car.out, aboard(car), C.footMax - CopAI.footCount())
	for _ = 1, can do
		local left = 0
		for _, cop in car.out do
			if cop.side < 0 then
				left += 1
			end
		end
		spawnCop(car, if left <= #car.out - left then -1 else 1)
	end
end

local function replan(car: Car, goal: Vector3)
	local pos = car.base.Position
	local snapped = RoadRoute.snap(lines, goal.X, goal.Z)
	local look = car.base.CFrame.LookVector
	local preferX = math.abs(look.X) >= math.abs(look.Z)
	local nodes = RoadRoute.path(lines, { x = pos.X, z = pos.Z }, snapped, preferX)
	table.insert(nodes, 1, { x = pos.X, z = pos.Z })
	local laned = RoadRoute.lane(nodes, LANE)
	table.remove(laned, 1)
	car.route = laned
	car.wp = 1
	car.goal = Vector3.new(snapped.x, 0, snapped.z)
end

local function driveStep(car: Car, dt: number, now: number)
	if car.dead then
		return
	end
	local base = car.base
	if not car.model.Parent or not base.Parent or base.Position.Y < workspace.FallenPartsDestroyHeight + 50 then
		destroyCar(car)
		return
	end
	local stars = ctx.stars()
	local pos = base.Position
	local fwd = flat(base.CFrame.LookVector)
	local actualYaw = if fwd.Magnitude > 0.1 then yawTo(fwd.X, fwd.Z) else car.yaw
	if math.abs(wrap(actualYaw - car.yaw)) > 0.6 then
		car.yaw = actualYaw -- knocked round in a crash: carry on from here
	end
	local speed = base.AssemblyLinearVelocity:Dot(base.CFrame.LookVector)

	-- where to go
	local target: Vector3? = nil
	local tRoot: BasePart? = nil
	local tChar: Model? = nil
	if car.state == "leave" then
		if #car.out > 0 then
			target = nil -- wait for the crew
		else
			target = awayPoint()
		end
		-- gone once nobody is near or it took too long
		local near = false
		for _, r in playerRoots() do
			if (r.Position - pos).Magnitude < 350 then
				near = true
				break
			end
		end
		if (not near and #car.out == 0) or now - car.since > LEAVE_TIMEOUT then
			for _, cop in table.clone(car.out) do
				board(cop)
			end
			destroyCar(car)
			return
		end
	else
		local _, char, root = ctx.target(pos)
		tChar, tRoot = char, root
		target = if root then root.Position else nil
		if not target then
			CopAI.leave(car)
			return
		end
	end

	local _, out = Wanted.force(stars, Balance)
	if car.state == "chase" and car.lost >= car.crew and #car.out == 0 then
		car.state = "parked" -- nobody left to drive it
		car.since = now
	end
	if car.state == "parked" then
		-- crew out; back in the chase once the target got away and the crew is aboard
		local far = target and (flat(target - pos)).Magnitude > S.stopR * RECALL_FAR
		local tHum = tChar and tChar:FindFirstChildOfClass("Humanoid")
		local driving = tHum and tHum.SeatPart ~= nil and tRoot and tRoot.AssemblyLinearVelocity.Magnitude > 20
		-- a target sitting in a stopped car can't be arrested: after a while the
		-- officer gets back in and the car follows them instead of waiting forever
		local seated = tHum ~= nil and tHum.SeatPart ~= nil and not Wanted.shoots(stars, Balance)
		car.seatedT = if seated then car.seatedT + dt else 0
		local giveUp = car.seatedT > 8
		if far or driving or giveUp then
			recall(car)
		end
		if #car.out == 0 and aboard(car) > 0 and (far or driving or giveUp or now - car.since > 6) then
			car.seatedT = 0
			car.state = "chase"
			car.since = now
			car.routeAt = -math.huge
		elseif not far and not driving and #car.out < out then
			deploy(car, out) -- the level went up: the partner gets out too
		end
		car.v = 0
	end

	-- plan
	if car.state ~= "parked" and target and now - car.routeAt > 1 then
		car.routeAt = now
		replan(car, target)
	end

	local vt = 0
	local err = 0
	if car.state ~= "parked" and target and car.route[car.wp] then
		-- next waypoint
		local wp = car.route[car.wp]
		local wpPos = Vector3.new(wp.x, 0, wp.z)
		while car.wp < #car.route and (flat(wpPos - pos)).Magnitude < WP_REACH do
			car.wp += 1
			wp = car.route[car.wp]
			wpPos = Vector3.new(wp.x, 0, wp.z)
		end
		local toWp = flat(wpPos - pos)
		err = wrap(yawTo(toWp.X, toWp.Z) - car.yaw)
		local vmax = math.min(95, (19 + stars * 1.3) * M + (if (flat(target - pos)).Magnitude > 245 then 20 else 0))
		if car.state == "leave" then
			vmax = 45
		end
		vt = vmax * math.max(0.3, 1 - math.abs(err) / 1.9)
		-- slow for a corner ahead
		local nxt = car.route[car.wp + 1]
		if nxt then
			local a = yawTo(nxt.x - wp.x, nxt.z - wp.z)
			local b = yawTo(wp.x - pos.X, wp.z - pos.Z)
			if math.abs(wrap(a - b)) > 0.7 then
				vt = math.min(vt, 22 + toWp.Magnitude * 0.9)
			end
		else
			-- last waypoint: brake to a stop there
			vt = math.min(vt, math.max(0, toWp.Magnitude - 4) * 1.3)
		end

		-- close to the target: stop and let the crew out
		if car.state == "chase" then
			local dT = (flat(target - pos)).Magnitude
			local tHum = tChar and tChar:FindFirstChildOfClass("Humanoid")
			local onFoot = tHum ~= nil and tHum.SeatPart == nil
			local slowTarget = tRoot ~= nil and tRoot.AssemblyLinearVelocity.Magnitude < 20
			local deployR = if Wanted.shoots(stars, Balance) then S.stopR else 45
			if dT < deployR and slowTarget and (onFoot or Wanted.shoots(stars, Balance)) and aboard(car) > 0 then
				vt = 0
				if math.abs(speed) < 4 then
					deploy(car, out)
					car.state = "parked"
					car.since = now
				end
			elseif dT < 12 then
				vt = 0 -- right on top of them (a car with no crew left): don't run them over
			end
		end
	end

	-- driven clear of the last wedge spot: start counting afresh next time
	local wedgeAt = car.wedgeAt
	if wedgeAt and (flat(pos - wedgeAt)).Magnitude > WEDGE_R then
		car.wedgeAt = nil
		car.wedgeN = 0
	end

	-- stuck against something: back up a little, wheels the other way
	if car.revT > 0 then
		car.revT -= dt
		vt = -16
		err = -err
	elseif vt > 10 and math.abs(speed) < 3 then
		car.stuckT += dt
		if car.stuckT > 1.2 then
			car.stuckT = 0
			car.revT = 1
			-- the same spot again and again: wedged behind something
			local at = car.wedgeAt
			if at and (flat(pos - at)).Magnitude <= WEDGE_R then
				car.wedgeN += 1
			else
				car.wedgeAt = pos
				car.wedgeN = 1
			end
			if car.wedgeN >= WEDGE_TRIES then
				car.wedgeAt = nil
				car.wedgeN = 0
				if car.state == "leave" then
					for _, cop in table.clone(car.out) do
						board(cop)
					end
					destroyCar(car)
					return
				end
				CopAI.leave(car) -- give up the chase; the next car comes another way
			end
		end
	else
		car.stuckT = 0
	end

	-- speed and heading (turn rate falls with speed, like the web game's cars)
	local accel = if math.abs(vt) < math.abs(car.v) or vt * car.v < 0 then 84 else 46
	car.v += math.clamp(vt - car.v, -accel * dt, accel * dt)
	local sp = math.abs(car.v)
	local tr = 2.2 * math.min(1, sp / 14) / (1 + sp / 56)
	local dir = if car.v < 0 then -1 else 1
	car.yaw = wrap(car.yaw + math.clamp(err * 3.2, -tr, tr) * dt * dir)
	car.align.CFrame = CFrame.Angles(0, car.yaw, 0)
	local f = Vector3.new(-math.sin(car.yaw), 0, -math.cos(car.yaw))
	car.lv.PlaneVelocity = Vector2.new(f.X * car.v, f.Z * car.v)
	-- the front wheels show the steering (a positive servo angle turns left)
	local steerDeg = math.clamp(math.deg(err) * dir, -30, 30)
	for _, key in { "FL", "FR" } do
		local servo = car.rig:FindFirstChild("Steer_" .. key) :: HingeConstraint?
		if servo then
			servo.TargetAngle = steerDeg
		end
	end
end

---------------------------------------------------------------------------
-- Loops

function CopAI.init(c: Ctx)
	ctx = c
	refreshCity()
	RunService.Heartbeat:Connect(function(dt)
		local now = os.clock()
		for _, car in table.clone(CopAI.cars) do
			local ok, e = pcall(driveStep, car, dt, now)
			if not ok then
				warn("[Police] car: " .. tostring(e))
			end
		end
	end)
	task.spawn(function()
		while true do
			task.wait(COP_STEP)
			local now = os.clock()
			for _, cop in table.clone(CopAI.cops) do
				local ok, e = pcall(stepCop, cop, now)
				if not ok then
					warn("[Police] cop: " .. tostring(e))
				end
				if cop.dead then
					-- killed: Townsfolk keeps the body; we just stop steering it
					removeFrom(CopAI.cops, cop)
					local car = cop.car
					if car then
						removeFrom(car.out, cop)
					end
				end
			end
			-- a car whose crew are all dead stays where it is and goes once nobody is near
			for _, car in table.clone(CopAI.cars) do
				if not car.dead and car.lost >= car.crew and #car.out == 0 then
					local near = false
					for _, r in playerRoots() do
						if (r.Position - car.base.Position).Magnitude < 150 then
							near = true
							break
						end
					end
					car.model:SetAttribute("Flashing", near)
					if not near or now - car.since > 90 then
						destroyCar(car)
					end
				end
			end
		end
	end)
end

-- An empty car (crew killed) no longer counts as police on the street.
function CopAI.manned(car: Car): boolean
	return car.lost < car.crew
end

return CopAI
