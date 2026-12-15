--!strict
-- Round phone buttons (look notes 7.1-7.3), in the ScreenGui "HUD".
--
--   TouchButtons.add(name, label, onPress, onRelease?) -> TextButton
--
-- `name` is one of Logic/Layout.buttons: Shoot, Reload, Car, Interact, Gun. Positions
-- and sizes follow HUD.AbsoluteSize. onPress runs when a finger (or the mouse) goes
-- down on the button, onRelease when that same finger lifts, wherever it is by then. Buttons are
-- only shown on touch screens; `TouchButtons.isTouch` says whether that is the case.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")

local Layout = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Logic"):WaitForChild("Layout"))

local CREAM = Color3.fromRGB(255, 240, 200)

-- the same shapes as Logic/Layout's Box and Insets
type Box = { x: number, y: number, w: number, h: number }
type Insets = { left: number, right: number }

local TouchButtons = {}

TouchButtons.isTouch = UserInputService.TouchEnabled

-- The shared HUD ScreenGui (look notes 7.1); made here if no one has made it yet.
-- Cached, so two scripts asking at once can't make two.
local hudGui: ScreenGui? = nil
function TouchButtons.hud(): ScreenGui
	if hudGui then
		return hudGui
	end
	local playerGui = Players.LocalPlayer:WaitForChild("PlayerGui")
	if hudGui then
		return hudGui -- made while we waited
	end
	local gui = playerGui:FindFirstChild("HUD") :: ScreenGui?
	if not gui then
		local g = Instance.new("ScreenGui")
		g.Name = "HUD"
		g.ResetOnSpawn = false
		g.IgnoreGuiInset = true
		g.ScreenInsets = Enum.ScreenInsets.None
		g.Parent = playerGui
		gui = g
	end
	hudGui = gui
	return gui :: ScreenGui
end

type Entry = { button: TextButton, name: string, limit: UITextSizeConstraint }
local entries: { Entry } = {}
local watching = false

---------------------------------------------------------------------------
-- Safe area (notch / punch-hole). Roblox's thumbstick and jump button sit inside the
-- device safe area, so on a phone with a cutout on the right the jump button moves
-- in. We measure the side insets with a probe ScreenGui (ScreenInsets
-- DeviceSafeInsets) and, when Roblox's own JumpButton exists, keep clear of where it
-- really is (Layout.fit). `TouchButtons.changed` fires whenever the result changes
-- (rotation, resize, the touch controls appearing).

local changedEvent = Instance.new("BindableEvent")
TouchButtons.changed = changedEvent.Event

local probe: Frame? = nil
local function probeFrame(): Frame
	if probe then
		return probe
	end
	local gui = Instance.new("ScreenGui")
	gui.Name = "SafeAreaProbe"
	gui.ResetOnSpawn = false
	gui.IgnoreGuiInset = true
	gui.ScreenInsets = Enum.ScreenInsets.DeviceSafeInsets
	local f = Instance.new("Frame")
	f.Name = "Safe"
	f.BackgroundTransparency = 1
	f.Size = UDim2.fromScale(1, 1)
	f.Parent = gui
	gui.Parent = Players.LocalPlayer:WaitForChild("PlayerGui")
	probe = f
	return f
end

-- Roblox's jump button in HUD pixels, when it is on screen.
local function jumpBox(hud: ScreenGui): Box?
	local pg = Players.LocalPlayer:FindFirstChild("PlayerGui")
	local touchGui = pg and pg:FindFirstChild("TouchGui") :: ScreenGui?
	if not touchGui or not touchGui.Enabled then
		return nil
	end
	local frame = touchGui:FindFirstChild("TouchControlFrame")
	local jump = frame and frame:FindFirstChild("JumpButton") :: GuiObject?
	if not jump or not jump.Visible or jump.AbsoluteSize.X < 1 then
		return nil
	end
	local p = jump.AbsolutePosition - hud.AbsolutePosition
	return { x = p.X, y = p.Y, w = jump.AbsoluteSize.X, h = jump.AbsoluteSize.Y }
end

-- The side insets to lay out with (Insets), in HUD pixels.
function TouchButtons.insets(): Insets
	local hud = TouchButtons.hud()
	local W = hud.AbsoluteSize.X
	local f = probeFrame()
	local left, right = 0, 0
	if f.AbsoluteSize.X > 1 and W > 1 then
		local cap = 0.15 * W
		left = math.clamp(f.AbsolutePosition.X - hud.AbsolutePosition.X, 0, cap)
		right = math.clamp(
			(hud.AbsolutePosition.X + W) - (f.AbsolutePosition.X + f.AbsoluteSize.X),
			0,
			cap
		)
	end
	local ins = { left = math.floor(left + 0.5), right = math.floor(right + 0.5) }
	if not TouchButtons.isTouch then
		return ins
	end
	return Layout.fit(W, hud.AbsoluteSize.Y, ins, jumpBox(hud))
end

local current: Insets = { left = 0, right = 0 }

local function place(e: Entry)
	local size = TouchButtons.hud().AbsoluteSize
	if size.X < 1 or size.Y < 1 then
		return -- not laid out yet; AbsoluteSize changes again in a moment
	end
	local box = Layout.buttons(size.X, size.Y, current)[e.name]
	if not box then
		return
	end
	local s = box.w
	e.button.Position = UDim2.fromOffset(math.floor(box.x + s / 2 + 0.5), math.floor(box.y + s / 2 + 0.5))
	e.button.Size = UDim2.fromOffset(s, s)
	e.limit.MaxTextSize = math.max(1, math.floor(0.3 * s))
end

local function relayout()
	current = TouchButtons.insets()
	for _, e in entries do
		place(e)
	end
	changedEvent:Fire()
end

local function watchSize()
	if watching then
		return
	end
	watching = true
	local hud = TouchButtons.hud()
	hud:GetPropertyChangedSignal("AbsoluteSize"):Connect(relayout)
	local f = probeFrame()
	f:GetPropertyChangedSignal("AbsoluteSize"):Connect(relayout)
	f:GetPropertyChangedSignal("AbsolutePosition"):Connect(relayout)
	-- the touch controls appear (and move on rotation) on their own schedule: check
	-- twice a second and lay out again only when the answer changes
	task.spawn(function()
		while true do
			task.wait(0.5)
			local ins = TouchButtons.insets()
			if ins.left ~= current.left or ins.right ~= current.right then
				relayout()
			end
		end
	end)
	current = TouchButtons.insets()
end

-- The insets the buttons are laid out with now (for the HUD, so the coins and
-- messages move with them). Listen to TouchButtons.changed for updates.
function TouchButtons.currentInsets(): Insets
	watchSize()
	return current
end

function TouchButtons.add(name: string, label: string, onPress: () -> (), onRelease: (() -> ())?): TextButton
	local hud = TouchButtons.hud()

	local b = Instance.new("TextButton")
	b.Name = name
	b.AnchorPoint = Vector2.new(0.5, 0.5)
	b.AutoButtonColor = false
	b.BackgroundColor3 = Color3.fromRGB(15, 18, 28)
	b.BackgroundTransparency = 0.35
	b.Text = ""
	b.Visible = TouchButtons.isTouch
	b.ZIndex = 5

	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0.5, 0)
	corner.Parent = b

	local stroke = Instance.new("UIStroke")
	stroke.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
	stroke.Color = Color3.new(1, 1, 1)
	stroke.Thickness = 2
	stroke.Transparency = 0.5
	stroke.Parent = b

	local scale = Instance.new("UIScale")
	scale.Parent = b

	local text = Instance.new("TextLabel")
	text.Name = "Label"
	text.BackgroundTransparency = 1
	text.AnchorPoint = Vector2.new(0.5, 0.5)
	text.Position = UDim2.fromScale(0.5, 0.5)
	text.Size = UDim2.fromScale(0.8, 0.4)
	text.Font = Enum.Font.GothamBlack
	text.Text = label
	text.TextColor3 = CREAM
	text.TextScaled = true
	text.ZIndex = 6
	text.Parent = b

	local limit = Instance.new("UITextSizeConstraint")
	limit.Parent = text

	local restTransparency = 0.35
	local held: InputObject? = nil

	local function release()
		if not held then
			return
		end
		held = nil
		b.BackgroundTransparency = restTransparency
		scale.Scale = 1
		if onRelease then
			onRelease()
		end
	end

	b.InputBegan:Connect(function(input: InputObject)
		local kind = input.UserInputType
		if kind ~= Enum.UserInputType.Touch and kind ~= Enum.UserInputType.MouseButton1 then
			return
		end
		if held then
			return
		end
		held = input
		restTransparency = b.BackgroundTransparency
		b.BackgroundTransparency = 0.05
		scale.Scale = 0.92
		-- the finger may slide off the button before lifting: watch the input itself
		local conn: RBXScriptConnection
		conn = input:GetPropertyChangedSignal("UserInputState"):Connect(function()
			if input.UserInputState == Enum.UserInputState.End or input.UserInputState == Enum.UserInputState.Cancel then
				conn:Disconnect()
				if held == input then
					release()
				end
			end
		end)
		onPress()
	end)
	b.InputEnded:Connect(function(input: InputObject)
		if held == input then
			release()
		end
	end)
	-- a hidden button must not stay held
	b:GetPropertyChangedSignal("Visible"):Connect(function()
		if not b.Visible then
			release()
		end
	end)

	b.Parent = hud
	local e: Entry = { button = b, name = name, limit = limit }
	table.insert(entries, e)
	watchSize()
	place(e)
	return b
end

return TouchButtons
