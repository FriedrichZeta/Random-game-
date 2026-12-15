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

local function place(e: Entry)
	local size = TouchButtons.hud().AbsoluteSize
	if size.X < 1 or size.Y < 1 then
		return -- not laid out yet; AbsoluteSize changes again in a moment
	end
	local box = Layout.buttons(size.X, size.Y)[e.name]
	if not box then
		return
	end
	local s = box.w
	e.button.Position = UDim2.fromOffset(math.floor(box.x + s / 2 + 0.5), math.floor(box.y + s / 2 + 0.5))
	e.button.Size = UDim2.fromOffset(s, s)
	e.limit.MaxTextSize = math.max(1, math.floor(0.3 * s))
end

local function watchSize()
	if watching then
		return
	end
	watching = true
	TouchButtons.hud():GetPropertyChangedSignal("AbsoluteSize"):Connect(function()
		for _, e in entries do
			place(e)
		end
	end)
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
	place(e)
	watchSize()
	return b
end

return TouchButtons
