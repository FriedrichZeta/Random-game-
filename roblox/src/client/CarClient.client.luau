--!strict
-- Driving and the Car button (plan Task 6, look notes 7.3).
--
-- * While the local player sits in a car's DriverSeat, this drives it: every frame
--   it reads the seat's ThrottleFloat / SteerFloat (Roblox fills them from the
--   phone thumbstick, WASD or a gamepad) and sets the wheel motors and the steering
--   servos. The driver's client owns the car's physics (Cars.server), so this is
--   immediate.
--   Throttle: forward up to the top speed (90 studs/s), proportional to the stick;
--   pulling back while moving brakes, then reverses (30 studs/s). Off the stick the
--   car rolls to a stop. Steering turns less at speed (34 degrees parked, 10 at top
--   speed), so it stays stable.
-- * Car button (slot 3): EXIT while in a car; otherwise CAR near your own car (get
--   in), at a car point (Remotes.SpawnCar) or near a car with a free seat
--   (Remotes.EnterCar). Hidden when none applies. PC: the same with F.
-- * Getting out puts you beside your door, not on the roof.

local HttpService = game:GetService("HttpService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Balance = require(Shared:WaitForChild("Balance"))
local Remotes = require(Shared:WaitForChild("Remotes"))
local TouchLayout = require(Shared:WaitForChild("Logic"):WaitForChild("TouchLayout"))
local TouchButtons = require(script.Parent:WaitForChild("TouchButtons"))

local player = Players.LocalPlayer

local REVERSE_SPEED = 30
local DRIVE_TORQUE, DRIVE_ACCEL = 5000, 12 -- rad/s^2 at the wheel: about 18 studs/s^2
local BRAKE_TORQUE, BRAKE_ACCEL = 9000, 22
local COAST_TORQUE, COAST_ACCEL = 1500, 2.5
local STEER_PARKED, STEER_FAST = 34, 10 -- degrees
local ENTER_REACH = 13 -- a little under the server's 14
local WHEELS = { "FL", "FR", "RL", "RR" }

-- Rolling forward (-Z) spins a wheel about -X: the axle axis is +X, so a forward
-- speed needs a negative motor velocity. If a car ever does the opposite (the
-- wheels push the wrong way), the sign is flipped once and a warning printed.
local wheelSign = -1
local steerSign = -1 -- SteerFloat +1 is right; a positive servo angle turns left

---------------------------------------------------------------------------
-- Driving

local wrongDrive, wrongSteer = 0, 0

local function carOfSeat(seat: Instance?): Model?
	if not seat or not (seat:IsA("Seat") or seat:IsA("VehicleSeat")) then
		return nil
	end
	local model = seat.Parent
	if model and model:IsA("Model") and model:GetAttribute("Car") == true then
		return model
	end
	return nil
end

local function drive(seat: VehicleSeat, car: Model, dt: number)
	local base = car.PrimaryPart
	local rig = car:FindFirstChild("Rig")
	if not base or not rig then
		return
	end
	local radius = (car:GetAttribute("WheelRadius") or 1.5) :: number
	local top = (car:GetAttribute("TopSpeed") or Balance.car.topSpeed) :: number

	local fwd = base.CFrame.LookVector
	local speed = base.AssemblyLinearVelocity:Dot(fwd)
	local throttle = seat.ThrottleFloat
	local steer = seat.SteerFloat

	local target, torque, accel
	if throttle > 0.05 then
		if speed < -3 then
			target, torque, accel = 0, BRAKE_TORQUE, BRAKE_ACCEL
		else
			target, torque, accel = top * math.min(1, throttle), DRIVE_TORQUE, DRIVE_ACCEL
		end
	elseif throttle < -0.05 then
		if speed > 3 then
			target, torque, accel = 0, BRAKE_TORQUE, BRAKE_ACCEL
		else
			target, torque, accel = -REVERSE_SPEED * math.min(1, -throttle), DRIVE_TORQUE, DRIVE_ACCEL
		end
	else
		target, torque, accel = 0, COAST_TORQUE, COAST_ACCEL
	end

	-- safety net for the motor direction: with the stick forward the car never
	-- creeps backward for long (braking out of a reverse passes -8..-1 in about
	-- 0.2 s); with a wrong sign it hovers there, driving back and braking
	if throttle > 0.5 and speed < -1 and speed > -8 then
		wrongDrive += dt
		if wrongDrive > 1 then
			wheelSign = -wheelSign
			wrongDrive = 0
			warn("[Cars] wheel motor direction flipped")
		end
	elseif throttle > 0.5 and speed > 1 then
		wrongDrive = 0
	end

	for _, key in WHEELS do
		local motor = rig:FindFirstChild("Motor_" .. key) :: CylindricalConstraint?
		if motor then
			motor.AngularVelocity = wheelSign * target / radius
			motor.MotorMaxTorque = torque
			motor.MotorMaxAngularAcceleration = accel
		end
	end

	-- steering: less lock at speed
	local k = math.clamp(math.abs(speed) / top, 0, 1)
	local lock = STEER_PARKED + (STEER_FAST - STEER_PARKED) * k
	local angle = steerSign * steer * lock
	for _, key in { "FL", "FR" } do
		local servo = rig:FindFirstChild("Steer_" .. key) :: HingeConstraint?
		if servo then
			servo.TargetAngle = angle
		end
	end

	-- the same safety net for steering: steering right (+1) at speed must turn
	-- clockwise seen from above (negative yaw rate)
	local yaw = base.AssemblyAngularVelocity.Y
	if math.abs(steer) > 0.5 and speed > 15 and yaw * steer > 0.25 then
		wrongSteer += dt
		if wrongSteer > 0.5 then
			steerSign = -steerSign
			wrongSteer = 0
			warn("[Cars] steering direction flipped")
		end
	else
		wrongSteer = math.max(0, wrongSteer - dt)
	end
end

RunService.Heartbeat:Connect(function(dt)
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	if not hum or hum.Health <= 0 then
		return
	end
	local seat = hum.SeatPart
	if seat and seat:IsA("VehicleSeat") then
		local car = carOfSeat(seat)
		if car then
			drive(seat, car, dt)
		end
	end
end)

---------------------------------------------------------------------------
-- Getting out beside the door

local function watchHumanoid(char: Model)
	local hum = char:WaitForChild("Humanoid", 10) :: Humanoid?
	if not hum then
		return
	end
	local lastSeat: BasePart? = nil
	hum:GetPropertyChangedSignal("SeatPart"):Connect(function()
		local seat = hum.SeatPart
		if seat then
			lastSeat = seat
			return
		end
		local old = lastSeat
		lastSeat = nil
		if not old or hum.Health <= 0 or not carOfSeat(old) then
			return
		end
		local root = char:FindFirstChild("HumanoidRootPart") :: BasePart?
		if not root then
			return
		end
		local side = if old.Name == "DriverSeat" then -1 else 1
		task.defer(function()
			if old.Parent and root.Parent then
				root.CFrame = old.CFrame * CFrame.new(side * 5.5, 1.5, 0)
			end
		end)
	end)
end

player.CharacterAdded:Connect(watchHumanoid)
if player.Character then
	task.spawn(watchHumanoid, player.Character)
end

---------------------------------------------------------------------------
-- Car button

local carPoints: { Vector3 } = {}
task.spawn(function()
	local data = workspace:WaitForChild("CityData")
	local raw = data:GetAttribute("carPoints")
	while type(raw) ~= "string" do
		task.wait(0.5)
		raw = data:GetAttribute("carPoints")
	end
	local ok, decoded = pcall(function()
		return HttpService:JSONDecode(raw :: string)
	end)
	if ok and type(decoded) == "table" then
		for _, p in decoded do
			table.insert(carPoints, Vector3.new(p.x, p.y, p.z))
		end
	end
end)

type Action = "exit" | "own" | "spawn" | "enter" | nil

local function freeSeat(car: Model): boolean
	local d = car:FindFirstChild("DriverSeat") :: VehicleSeat?
	local p = car:FindFirstChild("PassengerSeat") :: Seat?
	return (d ~= nil and d.Occupant == nil) or (p ~= nil and p.Occupant == nil)
end

local function currentAction(): Action
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	local root = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not hum or not root or hum.Health <= 0 then
		return nil
	end
	if hum.SeatPart then
		return if carOfSeat(hum.SeatPart) then "exit" else nil
	end
	local pos = root.Position
	local own, any = false, false
	local folder = workspace:FindFirstChild("Cars")
	if folder then
		for _, car in folder:GetChildren() do
			if car:IsA("Model") and car.PrimaryPart and freeSeat(car) then
				if (car.PrimaryPart.Position - pos).Magnitude <= ENTER_REACH then
					any = true
					if car:GetAttribute("Owner") == player.UserId then
						own = true
					end
				end
			end
		end
	end
	if own then
		return "own"
	end
	for _, p in carPoints do
		if Vector2.new(pos.X - p.X, pos.Z - p.Z).Magnitude <= Balance.car.pointReach - 1 then
			return "spawn"
		end
	end
	if any then
		return "enter"
	end
	return nil
end

local function act()
	local action = currentAction()
	if action == "exit" then
		local char = player.Character
		local hum = char and char:FindFirstChildOfClass("Humanoid")
		if hum then
			hum.Jump = true
		end
	elseif action == "spawn" then
		Remotes.SpawnCar:FireServer()
	elseif action == "own" or action == "enter" then
		Remotes.EnterCar:FireServer()
	end
end

local button = TouchButtons.add("Car", "CAR", TouchLayout.CAR, act)
button.Visible = false
local label = button:FindFirstChild("Label") :: TextLabel?

UserInputService.InputBegan:Connect(function(input, processed)
	if not processed and input.KeyCode == Enum.KeyCode.F then
		act()
	end
end)

task.spawn(function()
	while true do
		local action = currentAction()
		button.Visible = action ~= nil
		if label then
			label.Text = if action == "exit" then "EXIT" else "CAR"
		end
		task.wait(0.2)
	end
end)
