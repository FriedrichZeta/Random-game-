--!strict
-- Minimal message toast (look notes 7.4 "Messages"): shows Remotes.Toast messages,
-- a title and a body, centred at (0.5W, 0.24H), 0.5W wide, panel style, for the
-- given number of seconds. The full HUD comes in Task 8.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Remotes = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Remotes"))

local CREAM = Color3.fromRGB(255, 240, 200)
local GOLD = Color3.fromRGB(242, 201, 76)

local gui = Instance.new("ScreenGui")
gui.Name = "Toasts"
gui.ResetOnSpawn = false
gui.IgnoreGuiInset = true
gui.DisplayOrder = 10
gui.Parent = Players.LocalPlayer:WaitForChild("PlayerGui")

local panel = Instance.new("Frame")
panel.Name = "Toast"
panel.AnchorPoint = Vector2.new(0.5, 0.5)
panel.Position = UDim2.fromScale(0.5, 0.24)
panel.Size = UDim2.fromScale(0.5, 0.16)
panel.BackgroundColor3 = Color3.fromRGB(12, 14, 22)
panel.BackgroundTransparency = 0.35
panel.Visible = false
panel.Parent = gui

local corner = Instance.new("UICorner")
corner.CornerRadius = UDim.new(0, 12)
corner.Parent = panel

local function label(name: string, y: number, h: number, color: Color3, font: Enum.Font): TextLabel
	local l = Instance.new("TextLabel")
	l.Name = name
	l.BackgroundTransparency = 1
	l.Position = UDim2.fromScale(0.04, y)
	l.Size = UDim2.fromScale(0.92, h)
	l.Font = font
	l.TextColor3 = color
	l.TextScaled = true
	l.TextWrapped = true
	l.Parent = panel
	return l
end

local title = label("Title", 0.08, 0.34, GOLD, Enum.Font.GothamBlack)
local body = label("Body", 0.46, 0.46, CREAM, Enum.Font.GothamBold)

local shown = 0
Remotes.Toast.OnClientEvent:Connect(function(t: string, b: string, seconds: number)
	shown += 1
	local mine = shown
	title.Text = tostring(t)
	body.Text = tostring(b)
	panel.Visible = true
	task.delay(if type(seconds) == "number" and seconds > 0 then seconds else 2.5, function()
		if shown == mine then
			panel.Visible = false
		end
	end)
end)
