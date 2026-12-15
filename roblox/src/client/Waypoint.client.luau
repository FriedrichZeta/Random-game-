--!strict
-- Delivery waypoint and the TAKE button (plan Task 6, look notes 2.4, 7.3, 7.4).
--
-- * Remotes.Job tells this client where to go (also mirrored on player attributes
--   JobState / JobTarget / JobEndsAt, read at start).
-- * "pickup": an orange light column over the depot; "dropoff": the drop marker
--   (a flat 74,240,255 disc) and a tall see-over-roofs beam on the drop point. Both
--   are local parts only this player sees.
-- * The arrow at the top of the screen ("▲", 0.09H, top centre at
--   (0.5W, max(72, 0.11H)); boxes from Logic/Layout.hud) turns toward the target
--   relative to the camera; the distance ("320 m") is under it, with the time left while carrying a parcel.
--   Orange 255,170,40 to the depot, cyan 74,240,255 to the drop.
-- * Interact button (Layout "Interact", gold stroke) "TAKE" shows within 15 studs of the depot
--   when you have no parcel. PC: the button is clickable, or press T.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Balance = require(Shared:WaitForChild("Balance"))
local Remotes = require(Shared:WaitForChild("Remotes"))
local Layout = require(Shared:WaitForChild("Logic"):WaitForChild("Layout"))
local TouchButtons = require(script.Parent:WaitForChild("TouchButtons"))

local player = Players.LocalPlayer

local ORANGE = Color3.fromRGB(255, 170, 40)
local CYAN = Color3.fromRGB(74, 240, 255)
local CREAM = Color3.fromRGB(255, 240, 200)
local GOLD = Color3.fromRGB(242, 201, 76)
local TAKE_REACH = 15

local state = "none"
local target: Vector3? = nil
local endsAt: number? = nil

---------------------------------------------------------------------------
-- World markers (local parts)

local folder = Instance.new("Folder")
folder.Name = "Waypoint"
folder.Parent = workspace

local function neon(name: string, size: Vector3, color: Color3, transparency: number): Part
	local p = Instance.new("Part")
	p.Name = name
	p.Anchored = true
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.CastShadow = false
	p.Shape = Enum.PartType.Cylinder
	p.Material = Enum.Material.Neon
	p.Size = size
	p.Color = color
	p.Transparency = transparency
	p.Parent = nil
	return p
end

local upright = CFrame.Angles(0, 0, math.rad(90)) -- a cylinder's axis (X) pointing up
local disc = neon("DropMarker", Vector3.new(0.2, 10, 10), CYAN, 0.3)
local beam = neon("Beam", Vector3.new(60, 4, 4), CYAN, 0.7)

local function placeMarkers()
	if state == "none" or not target then
		disc.Parent = nil
		beam.Parent = nil
		return
	end
	local t = target :: Vector3
	local color = if state == "dropoff" then CYAN else ORANGE
	beam.Color = color
	beam.CFrame = CFrame.new(t.X, t.Y + 30, t.Z) * upright
	beam.Parent = folder
	if state == "dropoff" then
		-- the depot has its own orange marker in the city
		disc.CFrame = CFrame.new(t.X, t.Y + 0.1, t.Z) * upright
		disc.Parent = folder
	else
		disc.Parent = nil
	end
end

---------------------------------------------------------------------------
-- Arrow

local hud = TouchButtons.hud()

local arrowFrame = Instance.new("Frame")
arrowFrame.Name = "JobArrow"
arrowFrame.AnchorPoint = Vector2.new(0.5, 0)
arrowFrame.BackgroundTransparency = 1
arrowFrame.Visible = false
arrowFrame.Parent = hud

local arrow = Instance.new("TextLabel")
arrow.Name = "Arrow"
arrow.AnchorPoint = Vector2.new(0.5, 0)
arrow.BackgroundTransparency = 1
arrow.Font = Enum.Font.GothamBlack
arrow.Text = "▲"
arrow.TextScaled = true
arrow.Parent = arrowFrame
local arrowStroke = Instance.new("UIStroke")
arrowStroke.Color = Color3.new(0, 0, 0)
arrowStroke.Thickness = 2
arrowStroke.Transparency = 0.3
arrowStroke.Parent = arrow

local dist = Instance.new("TextLabel")
dist.Name = "Distance"
dist.AnchorPoint = Vector2.new(0.5, 0)
dist.BackgroundTransparency = 1
dist.Font = Enum.Font.GothamBlack
dist.TextColor3 = CREAM
dist.TextScaled = true
dist.Parent = arrowFrame
local distStroke = Instance.new("UIStroke")
distStroke.Color = Color3.new(0, 0, 0)
distStroke.Thickness = 2
distStroke.Transparency = 0.3
distStroke.Parent = dist

local function layout()
	local size = hud.AbsoluteSize
	if size.X < 1 or size.Y < 1 then
		return
	end
	-- Logic/Layout.hud: the arrow's box and the distance box under it
	local L = Layout.hud(size.X, size.Y, TouchButtons.currentInsets())
	local a, d = L.arrow, L.distance
	arrowFrame.Position = UDim2.fromOffset(math.floor(a.x + a.w / 2 + 0.5), math.floor(a.y + 0.5))
	arrowFrame.Size = UDim2.fromOffset(math.floor(d.w + 0.5), math.floor(d.y + d.h - a.y + 0.5))
	arrow.Position = UDim2.fromScale(0.5, 0)
	arrow.Size = UDim2.fromOffset(math.floor(a.w + 0.5), math.floor(a.h + 0.5))
	dist.Position = UDim2.new(0.5, 0, 0, math.floor(d.y - a.y + 0.5))
	dist.Size = UDim2.fromOffset(math.floor(d.w + 0.5), math.floor(d.h + 0.5))
end
hud:GetPropertyChangedSignal("AbsoluteSize"):Connect(layout)
TouchButtons.changed:Connect(layout)
layout()

---------------------------------------------------------------------------
-- TAKE button

local function take()
	if state ~= "dropoff" then
		Remotes.TakeParcel:FireServer()
	end
end

local takeButton = TouchButtons.add("Interact", "TAKE", take)
takeButton.Visible = false
local takeStroke = takeButton:FindFirstChildOfClass("UIStroke")
if takeStroke then
	takeStroke.Color = GOLD
	takeStroke.Transparency = 0
end

UserInputService.InputBegan:Connect(function(input, processed)
	if not processed and input.KeyCode == Enum.KeyCode.T then
		take()
	end
end)

---------------------------------------------------------------------------
-- State

local depot: Vector3? = nil
task.spawn(function()
	local data = workspace:WaitForChild("CityData")
	local v = data:GetAttribute("depot")
	while typeof(v) ~= "Vector3" do
		task.wait(0.5)
		v = data:GetAttribute("depot")
	end
	depot = v :: Vector3
end)

local function setJob(s: any, t: any, e: any)
	state = if s == "pickup" or s == "dropoff" then s else "none"
	target = if typeof(t) == "Vector3" then t else nil
	endsAt = if type(e) == "number" then e else nil
	arrow.TextColor3 = if state == "dropoff" then CYAN else ORANGE
	arrowFrame.Visible = state ~= "none" and target ~= nil
	placeMarkers()
end

Remotes.Job.OnClientEvent:Connect(setJob)
setJob(player:GetAttribute("JobState"), player:GetAttribute("JobTarget"), player:GetAttribute("JobEndsAt"))

local acc = 0
RunService.RenderStepped:Connect(function(dt)
	local char = player.Character
	local root = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	local alive = hum ~= nil and hum.Health > 0

	-- TAKE in reach of the depot, without a parcel
	acc += dt
	if acc >= 0.15 then
		acc = 0
		local near = false
		if alive and root and depot and state ~= "dropoff" then
			local p, d = root.Position, depot :: Vector3
			near = Vector2.new(p.X - d.X, p.Z - d.Z).Magnitude <= TAKE_REACH
		end
		takeButton.Visible = near
	end

	if state == "none" or not target or not root then
		arrowFrame.Visible = false
		return
	end
	arrowFrame.Visible = true
	local cam = workspace.CurrentCamera
	local t = target :: Vector3
	local to = Vector3.new(t.X - root.Position.X, 0, t.Z - root.Position.Z)
	local look = cam.CFrame.LookVector
	local fwd = Vector3.new(look.X, 0, look.Z)
	if fwd.Magnitude > 1e-3 and to.Magnitude > 1e-3 then
		fwd = fwd.Unit
		local right = Vector3.new(-fwd.Z, 0, fwd.X) -- fwd turned 90 degrees clockwise seen from above
		local dir = to.Unit
		arrow.Rotation = math.deg(math.atan2(dir:Dot(right), dir:Dot(fwd)))
	end
	local meters = to.Magnitude / Balance.STUDS_PER_M
	local text = string.format("%d m", math.floor(meters + 0.5))
	if state == "dropoff" and endsAt then
		local left = math.max(0, math.floor((endsAt :: number) - workspace:GetServerTimeNow()))
		text ..= string.format("  %d:%02d", left // 60, left % 60)
	end
	dist.Text = text
end)
