--!strict
-- Builds a drivable car Model (look notes 6 and 6.1, plan Task 6).
--
--   CarBuilder.build(color: Color3, police: boolean) -> Model
--
-- The model is built at the origin, wheels on the ground (y = 0), front toward -Z.
-- Its WorldPivot is that ground point, so `model:PivotTo(cf)` puts it on the road.
-- Parent it yourself (workspace.Cars).
--
-- Physics rig (standard Roblox constraint car):
-- * Base: an invisible, heavy part low in the body (density 15). Every body part is
--   welded to it and Massless, so the car's mass and centre of mass sit near axle
--   height: it doesn't flip on kerbs. An AlignOrientation (pitch and roll only, yaw
--   free) adds a soft upright pull on top.
-- * Each wheel hangs on a CylindricalConstraint: it slides up and down (suspension,
--   with a SpringConstraint) and spins about the axle (InclinationAngle 90, motor).
--   Rear wheels hang from Base; front wheels from a Steer part that turns on a
--   HingeConstraint servo.
-- * Wheels don't collide with the body (collision groups CarWheel / CarBody).
--
-- Names the driving code (CarClient.client) and Cars.server use, under model.Rig:
--   Motor_FL, Motor_FR, Motor_RL, Motor_RR  CylindricalConstraint (AngularVelocity)
--   Steer_FL, Steer_FR                       HingeConstraint (TargetAngle, degrees)
-- Model attributes: Car = true, Police, WheelRadius, TopSpeed.
-- Parts: Base, Chassis, DriverSeat (VehicleSeat), PassengerSeat (Seat), Headlight_L/R
-- (with Day attributes for switching), Chassis.HeadBeam (SpotLight). Police cars also
-- have BarRed, BarBlue and BarBase.BarLight (PointLight) for Task 7.

local PhysicsService = game:GetService("PhysicsService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Balance = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Balance"))

local CarBuilder = {}

local WHEEL_R = 1.5
local WHEEL_X, WHEEL_Y, WHEEL_Z = 3.3, 1.5, 4.8
local SPRING_TOP = 2.2 -- spring top attachment this far above the wheel centre
local SAG = 0.5 -- static spring compression, studs
local TRAVEL_UP, TRAVEL_DOWN = 0.6, 0.6 -- suspension travel from the built position

CarBuilder.WHEEL_R = WHEEL_R

-- Collision groups: a car's wheels never touch its own (or any) car body.
local groupsReady = false
local function ensureGroups()
	if groupsReady then
		return
	end
	groupsReady = true
	pcall(function()
		if not PhysicsService:IsCollisionGroupRegistered("CarBody") then
			PhysicsService:RegisterCollisionGroup("CarBody")
		end
		if not PhysicsService:IsCollisionGroupRegistered("CarWheel") then
			PhysicsService:RegisterCollisionGroup("CarWheel")
		end
		PhysicsService:CollisionGroupSetCollidable("CarBody", "CarWheel", false)
	end)
end

local function rgb(r: number, g: number, b: number): Color3
	return Color3.fromRGB(r, g, b)
end

type PartOpts = {
	shape: Enum.PartType?,
	collide: boolean?,
	transparency: number?,
	reflectance: number?,
	cframe: CFrame?,
}

local function makePart(
	model: Model,
	name: string,
	size: Vector3,
	pos: Vector3,
	color: Color3,
	mat: Enum.Material,
	opts: PartOpts?
): Part
	local o: PartOpts = opts or {}
	local p = Instance.new("Part")
	p.Name = name
	p.Size = size
	p.CFrame = o.cframe or CFrame.new(pos)
	p.Color = color
	p.Material = mat
	p.Shape = o.shape or Enum.PartType.Block
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Transparency = o.transparency or 0
	p.Reflectance = o.reflectance or 0
	p.CanCollide = o.collide == true
	p.CanTouch = o.collide == true
	p.CanQuery = o.collide == true
	p.CastShadow = o.collide == true
	p.Anchored = false
	p.CollisionGroup = "CarBody"
	p.Parent = model
	return p
end

local function weld(base: BasePart, p: BasePart)
	local w = Instance.new("WeldConstraint")
	w.Part0 = base
	w.Part1 = p
	w.Parent = p
	if p ~= base then
		p.Massless = true
	end
end

-- An attachment on `parent` at the world CFrame `cf`.
local function attach(parent: BasePart, name: string, cf: CFrame): Attachment
	local a = Instance.new("Attachment")
	a.Name = name
	a.Parent = parent
	a.WorldCFrame = cf
	return a
end

-- Axis frame used by the suspension and steering joints: X up (the slide / steer
-- axis), Y toward the car's right (+X, the axle).
local function axleFrame(pos: Vector3): CFrame
	return CFrame.fromMatrix(pos, Vector3.yAxis, Vector3.xAxis)
end

local function label(part: BasePart, face: Enum.NormalId, text: string, fg: Color3, bg: Color3)
	local sg = Instance.new("SurfaceGui")
	sg.Face = face
	sg.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
	sg.PixelsPerStud = 20
	sg.Parent = part
	local t = Instance.new("TextLabel")
	t.Size = UDim2.fromScale(1, 1)
	t.BackgroundColor3 = bg
	t.BackgroundTransparency = 0
	t.BorderSizePixel = 0
	t.Font = Enum.Font.GothamBlack
	t.TextScaled = true
	t.TextColor3 = fg
	t.Text = text
	t.Parent = sg
end

function CarBuilder.build(color: Color3, police: boolean): Model
	ensureGroups()

	local model = Instance.new("Model")
	model.Name = if police then "PoliceCar" else "Car"
	model.ModelStreamingMode = Enum.ModelStreamingMode.Atomic
	model:SetAttribute("Car", true)
	model:SetAttribute("Police", police)
	model:SetAttribute("WheelRadius", WHEEL_R)
	model:SetAttribute("TopSpeed", Balance.car.topSpeed)

	local bodyColor = if police then rgb(233, 236, 242) else color
	local plastic = Enum.Material.SmoothPlastic

	-- The heavy, invisible base: the car's mass, low down.
	local base = makePart(model, "Base", Vector3.new(5, 0.6, 12.6), Vector3.new(0, 1.6, 0), rgb(0, 0, 0), plastic, {
		transparency = 1,
	})
	base.CustomPhysicalProperties = PhysicalProperties.new(15, 0.3, 0, 1, 1)
	base.RootPriority = 127
	model.PrimaryPart = base

	-- Body (look notes 6).
	local chassis = makePart(model, "Chassis", Vector3.new(7, 2.2, 15), Vector3.new(0, 2.4, 0), bodyColor, plastic, {
		collide = true,
	})
	local cabin = makePart(
		model,
		"Cabin",
		Vector3.new(6.2, 2.8, 7.4),
		Vector3.new(0, 4.9, 0.8),
		if police then rgb(29, 42, 58) else rgb(25, 32, 42),
		Enum.Material.Glass,
		{ collide = true, reflectance = 0.15 }
	)
	local roof = makePart(model, "Roof", Vector3.new(6.4, 0.35, 6.6), Vector3.new(0, 6.475, 1.0), bodyColor, plastic, {
		collide = true,
	})
	local dark = rgb(28, 29, 32)
	local bumperF = makePart(model, "BumperFront", Vector3.new(7.2, 0.9, 0.6), Vector3.new(0, 1.8, -7.6), dark, plastic)
	local bumperR = makePart(model, "BumperRear", Vector3.new(7.2, 0.9, 0.6), Vector3.new(0, 1.8, 7.6), dark, plastic)
	local body: { BasePart } = { chassis, cabin, roof, bumperF, bumperR }

	for _, side in { -1, 1 } do
		local tag = if side < 0 then "L" else "R"
		local head = makePart(
			model,
			"Headlight_" .. tag,
			Vector3.new(1.4, 0.7, 0.2),
			Vector3.new(side * 2.3, 2.9, -7.55),
			rgb(138, 138, 128),
			plastic
		)
		head:SetAttribute("OffColor", head.Color)
		head:SetAttribute("OnColor", rgb(255, 240, 200))
		local tail = makePart(
			model,
			"Taillight_" .. tag,
			Vector3.new(1.4, 0.6, 0.2),
			Vector3.new(side * 2.3, 2.9, 7.55),
			rgb(255, 32, 16),
			Enum.Material.Neon
		)
		table.insert(body, head)
		table.insert(body, tail)
	end

	local beam = Instance.new("SpotLight")
	beam.Name = "HeadBeam"
	beam.Face = Enum.NormalId.Front
	beam.Angle = 60
	beam.Range = 40
	beam.Brightness = 3
	beam.Color = rgb(255, 230, 176)
	beam.Enabled = false
	beam.Parent = chassis

	if police then
		local band = makePart(model, "DoorBand", Vector3.new(7.1, 1.0, 7), Vector3.new(0, 2.6, 0.5), rgb(20, 23, 28), plastic)
		label(band, Enum.NormalId.Left, "POLICE", rgb(255, 255, 255), rgb(16, 22, 31))
		label(band, Enum.NormalId.Right, "POLICE", rgb(255, 255, 255), rgb(16, 22, 31))
		local barBase = makePart(model, "BarBase", Vector3.new(5, 0.4, 1.4), Vector3.new(0, 6.85, 1.0), rgb(20, 23, 28), plastic)
		local red = makePart(model, "BarRed", Vector3.new(2.3, 0.6, 1.2), Vector3.new(-1.25, 7.35, 1.0), rgb(120, 20, 20), plastic)
		red:SetAttribute("OffColor", red.Color)
		red:SetAttribute("OnColor", rgb(255, 42, 42))
		local blue = makePart(model, "BarBlue", Vector3.new(2.3, 0.6, 1.2), Vector3.new(1.25, 7.35, 1.0), rgb(20, 40, 110), plastic)
		blue:SetAttribute("OffColor", blue.Color)
		blue:SetAttribute("OnColor", rgb(42, 106, 255))
		local barLight = Instance.new("PointLight")
		barLight.Name = "BarLight"
		barLight.Range = 16
		barLight.Brightness = 3
		barLight.Enabled = false
		barLight.Parent = barBase
		table.insert(body, band)
		table.insert(body, barBase)
		table.insert(body, red)
		table.insert(body, blue)
	end

	-- Seats: tops at y 2.7, inside the chassis (look notes 6, head room).
	local driver = Instance.new("VehicleSeat")
	driver.Name = "DriverSeat"
	driver.Size = Vector3.new(2, 1, 2)
	driver.CFrame = CFrame.new(-1.4, 2.2, 1.0)
	driver.Transparency = 1
	driver.CanCollide = false
	driver.CanQuery = false
	driver.Anchored = false
	driver.HeadsUpDisplay = false
	driver.MaxSpeed = 0 -- the constraints drive the car, not the legacy seat
	driver.Torque = 0
	driver.CollisionGroup = "CarBody"
	driver.Parent = model
	local passenger = Instance.new("Seat")
	passenger.Name = "PassengerSeat"
	passenger.Size = Vector3.new(2, 1, 2)
	passenger.CFrame = CFrame.new(1.4, 2.2, 1.0)
	passenger.Transparency = 1
	passenger.CanCollide = false
	passenger.CanQuery = false
	passenger.Anchored = false
	passenger.CollisionGroup = "CarBody"
	passenger.Parent = model
	table.insert(body, driver)
	table.insert(body, passenger)

	for _, p in body do
		weld(base, p)
	end

	-- Upright pull: pitch and roll only, soft, so kerbs and crashes don't flip it.
	local upAtt = attach(base, "Upright", axleFrame(base.Position))
	local upright = Instance.new("AlignOrientation")
	upright.Name = "Upright"
	upright.Mode = Enum.OrientationAlignmentMode.OneAttachment
	upright.AlignType = Enum.AlignType.PrimaryAxisParallel
	upright.PrimaryAxis = Vector3.yAxis
	upright.Attachment0 = upAtt
	upright.MaxTorque = 250000
	upright.Responsiveness = 12
	upright.Parent = base

	-- Wheels and the rig.
	local rig = Instance.new("Folder")
	rig.Name = "Rig"
	rig.Parent = model

	local wheelProps = PhysicalProperties.new(2, 1.5, 0, 100, 1)
	-- per-wheel load, for the spring rate: the whole car on four springs
	local mass = base.Size.X * base.Size.Y * base.Size.Z * 15
	local load = mass * workspace.Gravity / 4
	local stiffness = load / SAG
	local damping = 0.4 * 2 * math.sqrt(stiffness * mass / 4)

	for _, spec in { { "FL", -1, -1 }, { "FR", 1, -1 }, { "RL", -1, 1 }, { "RR", 1, 1 } } do
		local key, sx, sz = spec[1] :: string, spec[2] :: number, spec[3] :: number
		local front = sz < 0
		local centre = Vector3.new(sx * WHEEL_X, WHEEL_Y, sz * WHEEL_Z)

		local wheel = Instance.new("Part")
		wheel.Name = "Wheel_" .. key
		wheel.Shape = Enum.PartType.Cylinder
		wheel.Size = Vector3.new(1.2, WHEEL_R * 2, WHEEL_R * 2)
		wheel.CFrame = CFrame.new(centre)
		wheel.Color = rgb(20, 20, 20)
		wheel.Material = plastic
		wheel.CustomPhysicalProperties = wheelProps
		wheel.CollisionGroup = "CarWheel"
		wheel.CanCollide = true
		wheel.CanTouch = false
		wheel.CanQuery = true
		wheel.Anchored = false
		wheel.TopSurface = Enum.SurfaceType.Smooth
		wheel.BottomSurface = Enum.SurfaceType.Smooth
		wheel.Parent = model

		-- hub cap on the outer face (spins with the wheel)
		local hub = Instance.new("Part")
		hub.Name = "Hub_" .. key
		hub.Shape = Enum.PartType.Cylinder
		hub.Size = Vector3.new(0.1, 1.7, 1.7)
		hub.CFrame = CFrame.new(centre + Vector3.new(sx * 0.62, 0, 0))
		hub.Color = rgb(150, 152, 158)
		hub.Material = Enum.Material.Metal
		hub.CanCollide = false
		hub.CanTouch = false
		hub.CanQuery = false
		hub.CastShadow = false
		hub.Massless = true
		hub.CollisionGroup = "CarWheel"
		hub.Anchored = false
		hub.Parent = model
		local hw = Instance.new("WeldConstraint")
		hw.Part0 = wheel
		hw.Part1 = hub
		hw.Parent = hub

		-- what the wheel hangs from: Base (rear) or a steering knuckle (front)
		local mount: BasePart = base
		if front then
			local knuckle = Instance.new("Part")
			knuckle.Name = "Knuckle_" .. key
			knuckle.Size = Vector3.new(1, 1, 1)
			knuckle.CFrame = CFrame.new(centre)
			-- not too light next to the heavy base, so the solver stays steady
			knuckle.CustomPhysicalProperties = PhysicalProperties.new(8, 0.3, 0, 1, 1)
			knuckle.Transparency = 1
			knuckle.CanCollide = false
			knuckle.CanTouch = false
			knuckle.CanQuery = false
			knuckle.CastShadow = false
			knuckle.CollisionGroup = "CarBody"
			knuckle.Anchored = false
			knuckle.Parent = model
			local steer = Instance.new("HingeConstraint")
			steer.Name = "Steer_" .. key
			steer.ActuatorType = Enum.ActuatorType.Servo
			steer.Attachment0 = attach(base, "SteerA_" .. key, axleFrame(centre))
			steer.Attachment1 = attach(knuckle, "SteerB", axleFrame(centre))
			steer.ServoMaxTorque = 400000
			steer.AngularSpeed = 3
			steer.TargetAngle = 0
			steer.LimitsEnabled = true
			steer.LowerAngle = -40
			steer.UpperAngle = 40
			steer.Parent = rig
			mount = knuckle
		end

		local axle = Instance.new("CylindricalConstraint")
		axle.Name = "Motor_" .. key
		axle.Attachment0 = attach(mount, "AxleA_" .. key, axleFrame(centre))
		local wheelAtt = attach(wheel, "Axle", axleFrame(centre))
		axle.Attachment1 = wheelAtt
		axle.InclinationAngle = 90 -- spin about the attachment's Y (the axle), slide along X (up)
		axle.LimitsEnabled = true
		axle.LowerLimit = -TRAVEL_DOWN -- the wheel drops (slide axis is up)
		axle.UpperLimit = TRAVEL_UP -- the wheel rises into the arch
		axle.Restitution = 0
		axle.ActuatorType = Enum.ActuatorType.None
		axle.AngularActuatorType = Enum.ActuatorType.Motor
		axle.AngularVelocity = 0 -- parked: hold still (the driver's client drives)
		axle.MotorMaxTorque = 6000
		axle.MotorMaxAngularAcceleration = 40
		axle.Parent = rig

		local spring = Instance.new("SpringConstraint")
		spring.Name = "Spring_" .. key
		spring.Attachment0 = attach(base, "SpringTop_" .. key, CFrame.new(centre + Vector3.new(0, SPRING_TOP, 0)))
		spring.Attachment1 = wheelAtt
		spring.FreeLength = SPRING_TOP + SAG
		spring.Stiffness = stiffness
		spring.Damping = damping
		spring.Parent = rig
	end

	model.WorldPivot = CFrame.new()
	return model
end

return CarBuilder
