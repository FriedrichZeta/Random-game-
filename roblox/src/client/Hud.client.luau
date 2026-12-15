--!strict
-- The HUD (plan Task 8, look notes 7.1, 7.4, 7.5), in the ScreenGui "HUD" that the
-- touch buttons, crosshair, ammo and job arrow (GunClient, Waypoint) also use.
-- Every position comes from Logic/Layout.hud and follows HUD.AbsoluteSize.
--
-- * Coins, top right: a gold coin and the total with thousands commas (player
--   attributes Coins / CoinsLoaded). "..." until the load finishes; "loading failed"
--   in grey when it failed (the server then never saves over the real total).
-- * A change floats up beside it and fades: "+145" in gold, "-1,234" in red.
-- * Wanted stars under the coins (ReplicatedStorage attribute "Stars", 0..5). Lit
--   stars blink red for 3 s while the level rises.
-- * Messages (Remotes.Toast): a panel top left with a gold title and the text.
-- * WASTED / BUSTED (Remotes.Toast with that title): the full-screen card; the HUD,
--   touch buttons included, hides meanwhile and the picture loses its colour.

local Lighting = game:GetService("Lighting")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Layout = require(Shared:WaitForChild("Logic"):WaitForChild("Layout"))
local Remotes = require(Shared:WaitForChild("Remotes"))
local TouchButtons = require(script.Parent:WaitForChild("TouchButtons"))

local player = Players.LocalPlayer

local CREAM = Color3.fromRGB(255, 240, 200)
local GOLD = Color3.fromRGB(242, 201, 76)
local GOLD_EDGE = Color3.fromRGB(168, 128, 30)
local PANEL = Color3.fromRGB(12, 14, 22)
local GREY_TEXT = Color3.fromRGB(160, 160, 160)
local GREY_COIN = Color3.fromRGB(110, 110, 110)
local LOSS = Color3.fromRGB(255, 90, 80)
local STAR_LIT = Color3.fromRGB(255, 214, 74)
local STAR_HOT = Color3.fromRGB(255, 80, 80)

local hud = TouchButtons.hud()

local function corner(parent: Instance, radius: UDim)
	local c = Instance.new("UICorner")
	c.CornerRadius = radius
	c.Parent = parent
end

local function outline(parent: Instance, thickness: number)
	local s = Instance.new("UIStroke")
	s.ApplyStrokeMode = Enum.ApplyStrokeMode.Contextual
	s.Color = Color3.new(0, 0, 0)
	s.Thickness = thickness
	s.Transparency = 0.3
	s.Parent = parent
end

local function text(name: string, parent: Instance, font: Enum.Font, color: Color3): TextLabel
	local l = Instance.new("TextLabel")
	l.Name = name
	l.BackgroundTransparency = 1
	l.Font = font
	l.TextColor3 = color
	l.TextScaled = true
	l.Parent = parent
	return l
end

type Box = { x: number, y: number, w: number, h: number }

local function at(g: GuiObject, box: Box)
	g.Position = UDim2.fromOffset(math.floor(box.x + 0.5), math.floor(box.y + 0.5))
	g.Size = UDim2.fromOffset(math.floor(box.w + 0.5), math.floor(box.h + 0.5))
end

---------------------------------------------------------------------------
-- Coins

local coinPanel = Instance.new("Frame")
coinPanel.Name = "Coins"
coinPanel.BackgroundColor3 = PANEL
coinPanel.BackgroundTransparency = 0.35
coinPanel.BorderSizePixel = 0
coinPanel.Parent = hud
corner(coinPanel, UDim.new(0, 12))

local coin = Instance.new("Frame")
coin.Name = "Coin"
coin.AnchorPoint = Vector2.new(0, 0.5)
coin.BackgroundColor3 = GOLD
coin.BorderSizePixel = 0
coin.Parent = coinPanel
corner(coin, UDim.new(0.5, 0))
local coinEdge = Instance.new("UIStroke")
coinEdge.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
coinEdge.Color = GOLD_EDGE
coinEdge.Thickness = 2
coinEdge.Parent = coin
-- a small inner ring, so it reads as a coin and not a dot
local coinRing = Instance.new("Frame")
coinRing.Name = "Ring"
coinRing.AnchorPoint = Vector2.new(0.5, 0.5)
coinRing.Position = UDim2.fromScale(0.5, 0.5)
coinRing.Size = UDim2.fromScale(0.56, 0.56)
coinRing.BackgroundTransparency = 1
coinRing.Parent = coin
corner(coinRing, UDim.new(0.5, 0))
local ringStroke = Instance.new("UIStroke")
ringStroke.Color = GOLD_EDGE
ringStroke.Thickness = 1.5
ringStroke.Transparency = 0.2
ringStroke.Parent = coinRing

local coinText = text("Amount", coinPanel, Enum.Font.GothamBlack, CREAM)
coinText.AnchorPoint = Vector2.new(1, 0.5)
coinText.TextXAlignment = Enum.TextXAlignment.Right
coinText.Text = "..."
outline(coinText, 2)
local coinTextMax = Instance.new("UITextSizeConstraint")
coinTextMax.Parent = coinText

local deltaBox: Box = { x = 0, y = 0, w = 0, h = 0 }
local riseBy = 0

local function showCoins()
	local loaded = player:GetAttribute("CoinsLoaded")
	local n = player:GetAttribute("Coins")
	if loaded == false then
		coinText.Text = "loading failed"
		coinText.TextColor3 = GREY_TEXT
		coin.BackgroundColor3 = GREY_COIN
		coinEdge.Color = GREY_COIN
		ringStroke.Color = GREY_TEXT
	elseif loaded == true and type(n) == "number" then
		coinText.Text = Layout.commas(n)
		coinText.TextColor3 = CREAM
		coin.BackgroundColor3 = GOLD
		coinEdge.Color = GOLD_EDGE
		ringStroke.Color = GOLD_EDGE
	else
		coinText.Text = "..."
	end
end

local function floatDelta(d: number)
	local l = text("Change", hud, Enum.Font.GothamBlack, if d > 0 then GOLD else LOSS)
	l.Text = (if d > 0 then "+" else "") .. Layout.commas(d)
	l.TextXAlignment = Enum.TextXAlignment.Right
	l.ZIndex = 3
	outline(l, 2)
	local h = math.floor(deltaBox.h * 0.62 + 0.5)
	local y0 = deltaBox.y + (deltaBox.h - h) / 2
	l.Size = UDim2.fromOffset(math.floor(deltaBox.w), h)
	l.Position = UDim2.fromOffset(math.floor(deltaBox.x), math.floor(y0 + riseBy / 2))
	local info = TweenInfo.new(1.2, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
	TweenService:Create(l, info, {
		Position = UDim2.fromOffset(math.floor(deltaBox.x), math.floor(y0 - riseBy / 2)),
		TextTransparency = 1,
	}):Play()
	local stroke = l:FindFirstChildOfClass("UIStroke")
	if stroke then
		TweenService:Create(stroke, info, { Transparency = 1 }):Play()
	end
	task.delay(1.25, function()
		l:Destroy()
	end)
end

-- the first total after the load is not a change
local lastCoins: number? = nil
local settleUntil = 0

player:GetAttributeChangedSignal("CoinsLoaded"):Connect(function()
	settleUntil = os.clock() + 1
	local n = player:GetAttribute("Coins")
	lastCoins = if type(n) == "number" then n else nil
	showCoins()
end)
player:GetAttributeChangedSignal("Coins"):Connect(function()
	local n = player:GetAttribute("Coins")
	if type(n) ~= "number" then
		return
	end
	local before = lastCoins
	lastCoins = n
	showCoins()
	if before ~= nil and player:GetAttribute("CoinsLoaded") ~= nil and os.clock() > settleUntil and n ~= before then
		floatDelta(n - before)
	end
end)
do
	local n = player:GetAttribute("Coins")
	lastCoins = if type(n) == "number" then n else nil
	showCoins()
end

---------------------------------------------------------------------------
-- Wanted stars

local stars: { TextLabel } = {}
for i = 1, 5 do
	local s = text("Star" .. i, hud, Enum.Font.GothamBlack, STAR_LIT)
	s.Text = "★"
	outline(s, 1.5)
	stars[i] = s
end

local level = 0
local blinkUntil = 0

local function paintStars(now: number)
	local hot = now < blinkUntil and math.floor(now / 0.5) % 2 == 0
	for i, s in stars do
		local lit = i <= level
		s.TextColor3 = if not lit then Color3.new(1, 1, 1) elseif hot then STAR_HOT else STAR_LIT
		s.TextTransparency = if lit then 0 else 0.75
		local stroke = s:FindFirstChildOfClass("UIStroke")
		if stroke then
			stroke.Transparency = if lit then 0.3 else 0.85
		end
	end
end

local function readStars()
	local v = ReplicatedStorage:GetAttribute("Stars")
	local n = if type(v) == "number" then math.clamp(math.floor(v), 0, 5) else 0
	if n > level then
		blinkUntil = os.clock() + 3
	end
	level = n
	paintStars(os.clock())
end
ReplicatedStorage:GetAttributeChangedSignal("Stars"):Connect(readStars)
readStars()

RunService.Heartbeat:Connect(function()
	local now = os.clock()
	if now < blinkUntil + 0.1 then
		paintStars(now)
	end
end)

---------------------------------------------------------------------------
-- Messages

local msg = Instance.new("Frame")
msg.Name = "Message"
msg.BackgroundColor3 = PANEL
msg.BackgroundTransparency = 0.25
msg.BorderSizePixel = 0
msg.Visible = false
msg.ZIndex = 4
msg.Parent = hud
corner(msg, UDim.new(0, 12))

local accent = Instance.new("Frame")
accent.Name = "Accent"
accent.BackgroundColor3 = GOLD
accent.BorderSizePixel = 0
accent.Position = UDim2.new(0, 0, 0, 12)
accent.Size = UDim2.new(0, 4, 1, -24)
accent.ZIndex = 5
accent.Parent = msg

local msgTitle = text("Title", msg, Enum.Font.GothamBlack, GOLD)
msgTitle.TextXAlignment = Enum.TextXAlignment.Left
msgTitle.ZIndex = 5
outline(msgTitle, 1)
local msgBody = text("Body", msg, Enum.Font.GothamBold, CREAM)
msgBody.TextXAlignment = Enum.TextXAlignment.Left
msgBody.TextYAlignment = Enum.TextYAlignment.Top
msgBody.TextWrapped = true
msgBody.ZIndex = 5
local bodyMax = Instance.new("UITextSizeConstraint")
bodyMax.Parent = msgBody
local titleMax = Instance.new("UITextSizeConstraint")
titleMax.Parent = msgTitle

local shown = 0
local function showMessage(title: string, body: string, seconds: number)
	shown += 1
	local mine = shown
	msgTitle.Text = title
	msgBody.Text = body
	msg.Visible = true
	task.delay(seconds, function()
		if shown == mine then
			msg.Visible = false
		end
	end)
end

---------------------------------------------------------------------------
-- Layout

local function layout()
	local size = hud.AbsoluteSize
	if size.X < 1 or size.Y < 1 then
		return
	end
	local W, H = size.X, size.Y
	local L = Layout.hud(W, H, TouchButtons.currentInsets())

	at(coinPanel, L.coins)
	local ch = L.coins.h
	local d = math.floor(ch * 0.65 + 0.5)
	local pad = math.floor((ch - d) / 2 + 0.5)
	coin.Position = UDim2.new(0, pad, 0.5, 0)
	coin.Size = UDim2.fromOffset(d, d)
	local tx = pad + d + 8
	coinText.Position = UDim2.new(1, -pad - 2, 0.5, 0)
	coinText.Size = UDim2.new(1, -tx - pad - 2, 0, math.floor(ch * 0.6 + 0.5))
	coinTextMax.MaxTextSize = math.floor(ch * 0.6 + 0.5)

	deltaBox = L.coinDelta
	riseBy = math.max(10, 0.03 * H)

	for i, s in stars do
		at(s, L.stars[i])
	end

	at(msg, L.message)
	local inset = 16
	local th = math.max(18, math.floor(0.05 * H + 0.5))
	msgTitle.Position = UDim2.fromOffset(inset, 10)
	msgTitle.Size = UDim2.new(1, -inset - 12, 0, th)
	titleMax.MaxTextSize = th
	msgBody.Position = UDim2.fromOffset(inset, 10 + th + 4)
	msgBody.Size = UDim2.new(1, -inset - 12, 1, -(10 + th + 4) - 10)
	bodyMax.MaxTextSize = math.max(15, math.floor(0.04 * H + 0.5))
end
hud:GetPropertyChangedSignal("AbsoluteSize"):Connect(layout)
TouchButtons.changed:Connect(layout) -- safe-area insets changed (rotation)
layout()

---------------------------------------------------------------------------
-- WASTED / BUSTED cards (look notes 7.5): a dark tint over the screen, the big title
-- at 0.42H and the coin line at 0.55H; fade in 0.3 s, hold 2.6 s, fade out 0.6 s.

local CARDS = {
	WASTED = { color = Color3.fromRGB(178, 24, 24), saturation = -0.8, tint = Color3.new(1, 1, 1) },
	BUSTED = { color = Color3.fromRGB(70, 140, 255), saturation = -0.4, tint = Color3.fromRGB(200, 215, 255) },
}

local cardGui = Instance.new("ScreenGui")
cardGui.Name = "Cards"
cardGui.ResetOnSpawn = false
cardGui.IgnoreGuiInset = true
cardGui.ScreenInsets = Enum.ScreenInsets.None
cardGui.DisplayOrder = 20
cardGui.Enabled = false
cardGui.Parent = player:WaitForChild("PlayerGui")

local tint = Instance.new("Frame")
tint.Name = "Tint"
tint.Size = UDim2.fromScale(1, 1)
tint.BackgroundColor3 = Color3.new(0, 0, 0)
tint.BackgroundTransparency = 1
tint.BorderSizePixel = 0
tint.Parent = cardGui

local cardTitle = text("Title", cardGui, Enum.Font.GothamBlack, CREAM)
cardTitle.AnchorPoint = Vector2.new(0.5, 0.5)
cardTitle.Position = UDim2.fromScale(0.5, 0.42)
cardTitle.Size = UDim2.fromScale(0.9, 0.16)
cardTitle.TextTransparency = 1
local titleStroke = Instance.new("UIStroke")
titleStroke.Color = Color3.new(0, 0, 0)
titleStroke.Thickness = 4
titleStroke.Transparency = 1
titleStroke.Parent = cardTitle

local cardLine = text("Line", cardGui, Enum.Font.GothamBlack, CREAM)
cardLine.AnchorPoint = Vector2.new(0.5, 0.5)
cardLine.Position = UDim2.fromScale(0.5, 0.55)
cardLine.Size = UDim2.fromScale(0.9, 0.05)
cardLine.TextTransparency = 1
local lineStroke = Instance.new("UIStroke")
lineStroke.Color = Color3.new(0, 0, 0)
lineStroke.Thickness = 2
lineStroke.Transparency = 1
lineStroke.Parent = cardLine

local cc = Instance.new("ColorCorrectionEffect")
cc.Name = "CardColor"
cc.Enabled = false
cc.Parent = Lighting

local cardCount = 0
local function fade(seconds: number, shownNow: boolean)
	local info = TweenInfo.new(seconds)
	TweenService:Create(tint, info, { BackgroundTransparency = if shownNow then 0.45 else 1 }):Play()
	TweenService:Create(cardTitle, info, { TextTransparency = if shownNow then 0 else 1 }):Play()
	TweenService:Create(titleStroke, info, { Transparency = if shownNow then 0 else 1 }):Play()
	TweenService:Create(cardLine, info, { TextTransparency = if shownNow then 0 else 1 }):Play()
	TweenService:Create(lineStroke, info, { Transparency = if shownNow then 0.3 else 1 }):Play()
end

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
	hud.Enabled = false -- every touch button hides with it
	fade(0.3, true)
	task.delay(0.3 + 2.6, function()
		if cardCount ~= mine then
			return
		end
		fade(0.6, false)
		task.wait(0.6)
		if cardCount ~= mine then
			return
		end
		cardGui.Enabled = false
		cc.Enabled = false
		hud.Enabled = true
	end)
end

-- A failed coin load: say so once, whenever the HUD learns of it (at start or later)
local toldLoadFailed = false
local function checkLoadFailed()
	if not toldLoadFailed and player:GetAttribute("CoinsLoaded") == false then
		toldLoadFailed = true
		showMessage("Coins", "Couldn't load your coins. Progress won't save this session.", 8)
	end
end
player:GetAttributeChangedSignal("CoinsLoaded"):Connect(checkLoadFailed)
checkLoadFailed()

Remotes.Toast.OnClientEvent:Connect(function(t: any, b: any, seconds: any)
	if type(t) == "string" and CARDS[t] then
		showCard(t, tostring(b))
		return
	end
	showMessage(tostring(t), tostring(b), if type(seconds) == "number" and seconds > 0 then seconds else 2.5)
end)
