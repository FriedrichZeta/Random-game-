-- Sprint: hold LeftShift (PC) or tap the RUN toggle (phone) to run at 1.6x speed.
-- Sprinting only counts while moving; the phone toggle switches off when you stop.
-- The camera FOV eases +8 while sprinting. Only FieldOfView is written; the camera
-- CFrame is never touched.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local StarterPlayer = game:GetService("StarterPlayer")
local UserInputService = game:GetService("UserInputService")

local SprintLogic = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Logic"):WaitForChild("SprintLogic"))

local player = Players.LocalPlayer
local BASE_SPEED = StarterPlayer.CharacterWalkSpeed

local shiftHeld = false
local toggled = false
local wasMoving = false
local humanoid: Humanoid? = nil
local baseFov = (workspace.CurrentCamera and workspace.CurrentCamera.FieldOfView) or 70
local fovNow = baseFov
local fovWritten = nil

---------------------------------------------------------------- phone RUN button

local gui = Instance.new("ScreenGui")
gui.Name = "SprintGui"
gui.ResetOnSpawn = false
gui.DisplayOrder = 5
gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets -- same safe area as the touch controls

local root = Instance.new("Frame")
root.Name = "Root"
root.BackgroundTransparency = 1
root.Size = UDim2.fromScale(1, 1)
root.Parent = gui

local button = Instance.new("TextButton")
button.Name = "Run"
button.AutoButtonColor = false
button.BackgroundColor3 = Color3.fromRGB(16, 16, 18)
button.BackgroundTransparency = 0.45
button.Text = "RUN"
button.TextColor3 = Color3.fromRGB(235, 235, 235)
button.Font = Enum.Font.GothamBold
button.TextScaled = true
button.Visible = false
button.Parent = root
local corner = Instance.new("UICorner")
corner.CornerRadius = UDim.new(1, 0)
corner.Parent = button
local stroke = Instance.new("UIStroke")
stroke.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
stroke.Color = Color3.fromRGB(235, 235, 235)
stroke.Transparency = 0.6
stroke.Thickness = 2
stroke.Parent = button
local pad = Instance.new("UIPadding")
for _, side in { "PaddingTop", "PaddingBottom", "PaddingLeft", "PaddingRight" } do
	(pad :: any)[side] = UDim.new(0.24, 0)
end
pad.Parent = button

local function paintButton()
	button.BackgroundColor3 = if toggled then Color3.fromRGB(196, 120, 40) else Color3.fromRGB(16, 16, 18)
	button.BackgroundTransparency = if toggled then 0.2 else 0.45
	stroke.Transparency = if toggled then 0.2 else 0.6
end

local jumpButton: GuiObject? = nil

-- Jump button rectangle in root's coordinates: the real one when Roblox's touch GUI is
-- there (it already sits inside the safe-area inset), otherwise Roblox's default layout.
local function jumpRect(): (number, number, number)
	local origin = root.AbsolutePosition
	if jumpButton and jumpButton.AbsoluteSize.X > 0 then
		local p, s = jumpButton.AbsolutePosition, jumpButton.AbsoluteSize
		return p.X - origin.X, p.Y - origin.Y, math.max(s.X, s.Y)
	end
	local size = root.AbsoluteSize
	if math.min(size.X, size.Y) <= 500 then
		return size.X - 95, size.Y - 90, 70
	end
	return size.X - 170, size.Y - 210, 120
end

local function layout()
	local jx, jy, js = jumpRect()
	local x, y, s = SprintLogic.runButtonRect(jx, jy, js)
	button.Position = UDim2.fromOffset(x, y)
	button.Size = UDim2.fromOffset(s, s)
	local touchVisible = UserInputService.TouchEnabled
	if jumpButton then
		touchVisible = touchVisible and jumpButton.Visible
	end
	button.Visible = touchVisible
end

local function watch(obj: Instance, props: { string })
	for _, prop in props do
		obj:GetPropertyChangedSignal(prop):Connect(layout)
	end
end

watch(root, { "AbsoluteSize", "AbsolutePosition" })
gui.Parent = player:WaitForChild("PlayerGui")
layout()

button.Activated:Connect(function()
	toggled = not toggled
	paintButton()
end)

-- Roblox builds the touch controls (TouchGui > TouchControlFrame > JumpButton) only on
-- touch devices, and rebuilds them sometimes: follow the current jump button.
task.spawn(function()
	local playerGui = player:WaitForChild("PlayerGui")
	while true do
		local touchGui = playerGui:FindFirstChild("TouchGui")
		local frame = touchGui and touchGui:FindFirstChild("TouchControlFrame")
		local jb = frame and frame:FindFirstChild("JumpButton")
		if jb and jb ~= jumpButton and jb:IsA("GuiObject") then
			jumpButton = jb
			watch(jb, { "AbsolutePosition", "AbsoluteSize", "Visible" })
			layout()
		end
		task.wait(2)
	end
end)

---------------------------------------------------------------- PC LeftShift

-- Not gated on gameProcessed: with Shift Lock on, Roblox also binds LeftShift and marks it
-- processed. Typing in chat (a focused text box) doesn't sprint.
UserInputService.InputBegan:Connect(function(input)
	if input.KeyCode == Enum.KeyCode.LeftShift and UserInputService:GetFocusedTextBox() == nil then
		shiftHeld = true
	end
end)
UserInputService.InputEnded:Connect(function(input)
	if input.KeyCode == Enum.KeyCode.LeftShift then
		shiftHeld = false
	end
end)

---------------------------------------------------------------- character and frame loop

local function onCharacter(character: Model)
	humanoid = character:WaitForChild("Humanoid") :: Humanoid
	toggled = false
	wasMoving = false
	paintButton()
end
player.CharacterAdded:Connect(onCharacter)
if player.Character then
	task.spawn(onCharacter, player.Character)
end

RunService.RenderStepped:Connect(function(dt)
	local h = humanoid
	local moving = false
	if h and h.Parent and h.Health > 0 then
		moving = h.MoveDirection.Magnitude > 0
		local nextToggle = SprintLogic.updateToggle(toggled, wasMoving, moving)
		if nextToggle ~= toggled then
			toggled = nextToggle
			paintButton()
		end
		local sprinting = SprintLogic.isSprinting(shiftHeld or toggled, h.MoveDirection.Magnitude)
		local speed = SprintLogic.speed(sprinting, BASE_SPEED)
		if h.WalkSpeed ~= speed then
			h.WalkSpeed = speed
		end
	end
	wasMoving = moving

	local camera = workspace.CurrentCamera
	if camera then
		local sprinting = h ~= nil and SprintLogic.isSprinting(shiftHeld or toggled, if moving then 1 else 0)
		fovNow = SprintLogic.approach(fovNow, SprintLogic.fov(sprinting, baseFov), dt)
		if fovNow ~= fovWritten then
			camera.FieldOfView = fovNow
			fovWritten = fovNow
		end
	end
end)
