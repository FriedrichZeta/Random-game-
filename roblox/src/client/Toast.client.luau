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

---------------------------------------------------------------------------
-- WASTED / BUSTED card (look notes 7.5, simple version; Task 8 polishes the HUD):
-- a dark tint over the screen, the big title at 0.42H and the coin line at 0.55H;
-- fade in 0.3 s, hold, fade out 0.6 s. The HUD (touch buttons) hides meanwhile and
-- the picture loses its colour.

local TweenService = game:GetService("TweenService")
local Lighting = game:GetService("Lighting")

local CARDS = {
	WASTED = { color = Color3.fromRGB(178, 24, 24), saturation = -0.8, tint = Color3.new(1, 1, 1) },
	BUSTED = { color = Color3.fromRGB(70, 140, 255), saturation = -0.4, tint = Color3.fromRGB(200, 215, 255) },
}

local cardGui = Instance.new("ScreenGui")
cardGui.Name = "Cards"
cardGui.ResetOnSpawn = false
cardGui.IgnoreGuiInset = true
cardGui.DisplayOrder = 20
cardGui.Enabled = false
cardGui.Parent = Players.LocalPlayer:WaitForChild("PlayerGui")

local tint = Instance.new("Frame")
tint.Name = "Tint"
tint.Size = UDim2.fromScale(1, 1)
tint.BackgroundColor3 = Color3.new(0, 0, 0)
tint.BackgroundTransparency = 1
tint.BorderSizePixel = 0
tint.Parent = cardGui

local cardTitle = Instance.new("TextLabel")
cardTitle.Name = "Title"
cardTitle.AnchorPoint = Vector2.new(0.5, 0.5)
cardTitle.Position = UDim2.fromScale(0.5, 0.42)
cardTitle.Size = UDim2.fromScale(0.9, 0.16)
cardTitle.BackgroundTransparency = 1
cardTitle.Font = Enum.Font.GothamBlack
cardTitle.TextScaled = true
cardTitle.TextTransparency = 1
cardTitle.Parent = cardGui
local stroke = Instance.new("UIStroke")
stroke.Color = Color3.new(0, 0, 0)
stroke.Thickness = 4
stroke.Transparency = 1
stroke.Parent = cardTitle

local cardLine = Instance.new("TextLabel")
cardLine.Name = "Line"
cardLine.AnchorPoint = Vector2.new(0.5, 0.5)
cardLine.Position = UDim2.fromScale(0.5, 0.55)
cardLine.Size = UDim2.fromScale(0.9, 0.05)
cardLine.BackgroundTransparency = 1
cardLine.Font = Enum.Font.GothamBold
cardLine.TextScaled = true
cardLine.TextColor3 = CREAM
cardLine.TextTransparency = 1
cardLine.Parent = cardGui

local cc = Instance.new("ColorCorrectionEffect")
cc.Name = "CardColor"
cc.Enabled = false
cc.Parent = Lighting

local cardCount = 0
local function showCard(kind: string, line: string)
	local style = CARDS[kind]
	cardCount += 1
	local mine = cardCount
	cardTitle.Text = kind
	cardTitle.TextColor3 = style.color
	cardLine.Text = line
	cc.Saturation = style.saturation
	cc.TintColor = style.tint
	cc.Enabled = true
	cardGui.Enabled = true
	local hud = Players.LocalPlayer.PlayerGui:FindFirstChild("HUD") :: ScreenGui?
	if hud then
		hud.Enabled = false
	end
	local fadeIn = TweenInfo.new(0.3)
	TweenService:Create(tint, fadeIn, { BackgroundTransparency = 0.45 }):Play()
	TweenService:Create(cardTitle, fadeIn, { TextTransparency = 0 }):Play()
	TweenService:Create(stroke, fadeIn, { Transparency = 0 }):Play()
	TweenService:Create(cardLine, fadeIn, { TextTransparency = 0 }):Play()
	task.delay(0.3 + 2.6, function()
		if cardCount ~= mine then
			return
		end
		local fadeOut = TweenInfo.new(0.6)
		TweenService:Create(tint, fadeOut, { BackgroundTransparency = 1 }):Play()
		TweenService:Create(cardTitle, fadeOut, { TextTransparency = 1 }):Play()
		TweenService:Create(stroke, fadeOut, { Transparency = 1 }):Play()
		TweenService:Create(cardLine, fadeOut, { TextTransparency = 1 }):Play()
		task.wait(0.6)
		if cardCount ~= mine then
			return
		end
		cardGui.Enabled = false
		cc.Enabled = false
		local h = Players.LocalPlayer.PlayerGui:FindFirstChild("HUD") :: ScreenGui?
		if h then
			h.Enabled = true
		end
	end)
end

local shown = 0
Remotes.Toast.OnClientEvent:Connect(function(t: string, b: string, seconds: number)
	if CARDS[t] then
		showCard(t, tostring(b))
		return
	end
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
