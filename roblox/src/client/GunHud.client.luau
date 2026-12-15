-- The gun HUD: crosshair, hit marker, ammo panel with the weapon name, reload bar and the
-- low-ammo state. Phone buttons are made by GunClient.client.luau; this script only shows
-- numbers and feedback. Notes: docs/superpowers/specs/2026-12-15-zombie-ruins-guns-look.md,
-- section 6 (layout numbers come from the pure src/shared/Logic/GunHud.luau).

local GuiService = game:GetService("GuiService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Guns = require(Shared:WaitForChild("Guns"))
local GunLogic = require(Shared.Logic:WaitForChild("GunLogic"))
local GunHud = require(Shared.Logic:WaitForChild("GunHud"))
local GunCommon = require(script.Parent:WaitForChild("GunCommon"))
local GunSound = require(script.Parent:WaitForChild("GunSound"))

local remotes = ReplicatedStorage:WaitForChild("GunRemotes")
local HitMarkerRemote = remotes:WaitForChild("HitMarker") :: RemoteEvent
local AmmoSyncRemote = remotes:WaitForChild("AmmoSync") :: RemoteEvent

local player = Players.LocalPlayer
local isTouch = UserInputService.TouchEnabled

local CREAM = Color3.fromRGB(240, 232, 214)
local GREY = Color3.fromRGB(170, 164, 154)
local AMBER = Color3.fromRGB(255, 176, 60)
local NOAMMO = Color3.fromRGB(150, 146, 140)
local PANEL_STROKE = Color3.fromRGB(255, 214, 150)

local ACCENT = {
	pistol = Color3.fromRGB(200, 200, 200),
	revolver = Color3.fromRGB(210, 214, 220),
	smg = Color3.fromRGB(230, 150, 60),
	shotgun = Color3.fromRGB(200, 150, 100),
	ar = Color3.fromRGB(190, 170, 130),
	sniper = Color3.fromRGB(130, 150, 100),
	plasma = Color3.fromRGB(90, 255, 200),
	rocket = Color3.fromRGB(230, 170, 50),
}

local gui = Instance.new("ScreenGui")
gui.Name = "GunHud"
gui.ResetOnSpawn = false
gui.IgnoreGuiInset = true
gui.DisplayOrder = 5
gui.Parent = player:WaitForChild("PlayerGui")

local root = Instance.new("Frame")
root.Name = "Root"
root.BackgroundTransparency = 1
root.Size = UDim2.fromScale(1, 1)
root.Parent = gui

local function label(parent: Instance, name: string, font: Enum.Font, size: number, color: Color3): TextLabel
	local l = Instance.new("TextLabel")
	l.Name = name
	l.BackgroundTransparency = 1
	l.Font = font
	l.TextSize = size
	l.TextColor3 = color
	l.TextXAlignment = Enum.TextXAlignment.Right
	l.TextYAlignment = Enum.TextYAlignment.Center
	l.Text = ""
	l.Parent = parent
	return l
end

---------------------------------------------------------------------------- ammo panel

local panel = Instance.new("Frame")
panel.Name = "Panel"
panel.Size = UDim2.fromOffset(GunHud.PANEL_W, GunHud.PANEL_H)
panel.BackgroundColor3 = Color3.fromRGB(16, 14, 14)
panel.BackgroundTransparency = 0.55
panel.Visible = false
panel.Parent = root
do
	local c = Instance.new("UICorner")
	c.CornerRadius = UDim.new(0, 10)
	c.Parent = panel
end
local panelStroke = Instance.new("UIStroke")
panelStroke.Color = PANEL_STROKE
panelStroke.Thickness = 1
panelStroke.Transparency = 0.75
panelStroke.Parent = panel

local nameLabel = label(panel, "Name", Enum.Font.Gotham, 13, CREAM)
nameLabel.Position = UDim2.fromOffset(0, 4)
nameLabel.Size = UDim2.new(1, -8, 0, 16)
local nameScale = Instance.new("UIScale")
nameScale.Parent = nameLabel

-- magazine and reserve sit on one baseline, right aligned
local reserveLabel = label(panel, "Reserve", Enum.Font.GothamBold, 18, GREY)
reserveLabel.Position = UDim2.fromOffset(0, 20)
reserveLabel.Size = UDim2.new(1, -8, 0, 32)
local magLabel = label(panel, "Mag", Enum.Font.GothamBold, 30, CREAM)
magLabel.Position = UDim2.fromOffset(0, 20)
magLabel.Size = UDim2.new(1, -8, 0, 32)

local barTrack = Instance.new("Frame")
barTrack.Name = "BarTrack"
barTrack.Position = UDim2.fromOffset(8, 56)
barTrack.Size = UDim2.fromOffset(132, 4)
barTrack.BackgroundColor3 = Color3.new(1, 1, 1)
barTrack.BackgroundTransparency = 0.85
barTrack.BorderSizePixel = 0
barTrack.Parent = panel
local barFill = Instance.new("Frame")
barFill.Name = "Fill"
barFill.Size = UDim2.fromScale(0, 1)
barFill.BackgroundColor3 = Color3.fromRGB(255, 226, 150)
barFill.BorderSizePixel = 0
barFill.Parent = barTrack

---------------------------------------------------------------------------- crosshair

local CROSS = Color3.fromRGB(255, 244, 220)
local CROSS_PLASMA = Color3.fromRGB(140, 255, 215)
local ticks: { Frame } = {}
local crossHolder = Instance.new("Frame")
crossHolder.Name = "Crosshair"
crossHolder.BackgroundTransparency = 1
crossHolder.AnchorPoint = Vector2.new(0.5, 0.5)
crossHolder.Position = UDim2.fromScale(0.5, 0.5)
crossHolder.Size = UDim2.fromOffset(80, 80)
crossHolder.Visible = false
crossHolder.Parent = root

local function tick(horizontal: boolean): Frame
	local f = Instance.new("Frame")
	f.BackgroundColor3 = CROSS
	f.BackgroundTransparency = 0.15
	f.BorderSizePixel = 0
	f.AnchorPoint = Vector2.new(0.5, 0.5)
	f.Size = if horizontal then UDim2.fromOffset(8, 2) else UDim2.fromOffset(2, 8)
	f.Parent = crossHolder
	local s = Instance.new("UIStroke")
	s.Color = Color3.new(0, 0, 0)
	s.Transparency = 0.6
	s.Thickness = 1
	s.Parent = f
	return f
end
-- left, right, up, down
for _, h in { true, true, false, false } do
	table.insert(ticks, tick(h))
end
local centerDot = tick(true)
centerDot.Size = UDim2.fromOffset(2, 2)
centerDot.Position = UDim2.fromScale(0.5, 0.5)

local gapNow = 5

local function setGap(gap: number)
	gapNow = gap
	-- the holder is 80 px square: centre at (40, 40)
	ticks[1].Position = UDim2.fromOffset(40 - gap - 4, 40)
	ticks[2].Position = UDim2.fromOffset(40 + gap + 4, 40)
	ticks[3].Position = UDim2.fromOffset(40, 40 - gap - 4)
	ticks[4].Position = UDim2.fromOffset(40, 40 + gap + 4)
end
setGap(5)

---------------------------------------------------------------------------- hit marker

local marker = Instance.new("Frame")
marker.Name = "HitMarker"
marker.BackgroundTransparency = 1
marker.AnchorPoint = Vector2.new(0.5, 0.5)
marker.Position = UDim2.fromScale(0.5, 0.5)
marker.Size = UDim2.fromOffset(60, 60)
marker.Visible = false
marker.Parent = root
local arms: { Frame } = {}
for i = 1, 4 do
	local a = Instance.new("Frame")
	a.Name = "Arm" .. i
	a.BorderSizePixel = 0
	a.AnchorPoint = Vector2.new(0.5, 0.5)
	a.BackgroundColor3 = Color3.new(1, 1, 1)
	a.Parent = marker
	table.insert(arms, a)
end
local markerStart, markerTime = 0, 0

local HIT_COLOR = {
	body = Color3.fromRGB(255, 255, 255),
	head = Color3.fromRGB(255, 196, 72),
	kill = Color3.fromRGB(255, 140, 50),
}

-- Four diagonal ticks around the centre with a 7 px hole in the middle.
local function showMarker(kind: string)
	local spec = GunHud.HIT[kind]
	if not spec then
		return
	end
	local len = spec.length
	local inner = 3.5 -- a 7 px hole: the ticks start 3.5 px out on each diagonal axis
	local mid = inner + len / 2
	local d = mid / math.sqrt(2)
	for i, a in arms do
		local sx = if i == 1 or i == 4 then -1 else 1
		local sy = if i <= 2 then -1 else 1
		a.Size = UDim2.fromOffset(len, 2)
		a.Position = UDim2.fromOffset(30 + sx * d, 30 + sy * d)
		a.Rotation = if sx * sy > 0 then 45 else -45
		a.BackgroundColor3 = HIT_COLOR[kind]
		a.BackgroundTransparency = 0
	end
	markerStart, markerTime = os.clock(), spec.time
	marker.Visible = true
end

HitMarkerRemote.OnClientEvent:Connect(function(kind: string)
	if type(kind) ~= "string" then
		return
	end
	showMarker(kind)
	if kind == "body" then
		GunSound.play2D("hit_tick", 0.5, 0.97, 1.03, 2)
	elseif kind == "head" then
		GunSound.play2D("hit_head", 0.5, 0.97, 1.03, 2)
	elseif kind == "kill" then
		GunSound.play2D("hit_head", 0.5, 0.85, 0.85, 2)
	end
end)

---------------------------------------------------------------------------- state from the server

local tool: Tool? = nil
local gun: any = nil
local mag, reserve, reloading = 0, 0, false
local reloadStart, reloadTime = 0, 0
local lastGunId = ""

AmmoSyncRemote.OnClientEvent:Connect(function(gunId: string, m: number, r: number, isReloading: boolean, seconds: number)
	if gun and gun.id == gunId then
		mag, reserve = m, r
		if isReloading and not reloading then
			reloadStart, reloadTime = os.clock(), seconds
		end
		reloading = isReloading
	end
end)

local function equipFlash()
	nameScale.Scale = 1.1
	panelStroke.Transparency = 0.4
end

local lastLayoutKey = ""
local function layoutPanel()
	local size = root.AbsoluteSize
	if size.X < 100 then
		return
	end
	local rect
	if isTouch then
		rect = GunCommon.layout(size.X, size.Y, root.AbsolutePosition).PANEL
	else
		rect = GunHud.pcPanel(size.X, size.Y)
	end
	local key = string.format("%d,%d,%d,%d", size.X, size.Y, rect.x, rect.y)
	if key ~= lastLayoutKey then
		lastLayoutKey = key
		panel.Position = UDim2.fromOffset(rect.x, rect.y)
	end
end
root:GetPropertyChangedSignal("AbsoluteSize"):Connect(layoutPanel)
task.spawn(function()
	while true do
		layoutPanel()
		task.wait(1)
	end
end)

local crossClock = 0

RunService.RenderStepped:Connect(function(dt)
	local t, g = GunCommon.held()
	if t ~= tool then
		tool, gun = t, g
		if t and g then
			mag = t:GetAttribute("Mag") or 0
			reserve = t:GetAttribute("Reserve") or 0
			reloading = t:GetAttribute("Reloading") == true
			reloadStart, reloadTime = os.clock(), g.reload
			equipFlash()
			if g.id ~= lastGunId then
				lastGunId = g.id
			end
		end
	end
	panel.Visible = tool ~= nil
	crossHolder.Visible = tool ~= nil
	if not tool or not gun then
		marker.Visible = false
		return
	end

	-- the attributes are authoritative too (the chest refills the reserve)
	local am, ar = tool:GetAttribute("Mag"), tool:GetAttribute("Reserve")
	if am then
		mag = am
	end
	if ar then
		reserve = ar
	end
	reloading = tool:GetAttribute("Reloading") == true

	local state = GunHud.ammoState(gun, mag, reserve, reloading)
	nameLabel.Text = string.upper(gun.name)
	nameLabel.TextColor3 = ACCENT[gun.id] or CREAM
	nameScale.Scale += (1 - nameScale.Scale) * math.min(1, dt / 0.08)
	panelStroke.Transparency += (0.75 - panelStroke.Transparency) * math.min(1, dt / 0.06)

	-- magazine text and colour by state
	local pulse = 0.5 + 0.5 * math.sin(os.clock() * 2 * math.pi / 0.8)
	magLabel.Text = GunHud.magText(state, mag)
	magLabel.TextSize = if state == "empty" or state == "noammo" then 18 else 30
	if state == "low" or state == "empty" then
		magLabel.TextColor3 = AMBER
		magLabel.TextTransparency = 0.45 * pulse
	elseif state == "noammo" then
		magLabel.TextColor3 = NOAMMO
		magLabel.TextTransparency = 0
	elseif state == "reloading" then
		magLabel.TextColor3 = GREY
		magLabel.TextTransparency = 0
	else
		magLabel.TextColor3 = CREAM
		magLabel.TextTransparency = 0
	end
	-- "24" then "/ 120": both right aligned, the reserve at the far right on the same baseline
	local showReserve = state ~= "noammo"
	local reserveText = if showReserve then "/ " .. tostring(reserve) else ""
	local reserveWidth = if showReserve then #reserveText * 10.5 + 6 else 0
	reserveLabel.Text = reserveText
	reserveLabel.TextYAlignment = Enum.TextYAlignment.Bottom
	reserveLabel.Position = UDim2.fromOffset(0, 20 - 3)
	reserveLabel.Size = UDim2.new(1, -8, 0, 32)
	magLabel.Size = UDim2.new(1, -8 - reserveWidth, 0, 32)

	-- reload bar over the gun's reload time (the server refills at the end)
	if reloading then
		local u = math.clamp((os.clock() - reloadStart) / math.max(0.1, reloadTime), 0, 1)
		barFill.Size = UDim2.fromScale(u, 1)
		barTrack.Visible = true
	else
		barFill.Size = UDim2.fromScale(0, 1)
		barTrack.Visible = false
	end

	-- crosshair gap from the same spread the shot uses (updated 30 times a second, eased)
	crossClock += dt
	if crossClock >= 1 / 30 then
		crossClock = 0
		local c = player.Character
		local root3 = c and c:FindFirstChild("HumanoidRootPart") :: BasePart?
		local hum = c and c:FindFirstChildOfClass("Humanoid")
		local speed, air = 0, false
		if root3 and hum then
			local v = root3.AssemblyLinearVelocity
			speed = Vector3.new(v.X, 0, v.Z).Magnitude
			air = hum.FloorMaterial == Enum.Material.Air
		end
		local target = GunHud.crosshairGap(GunLogic.currentSpread(gun, speed, air, Guns.WALK_SPEED))
		setGap(gapNow + (target - gapNow) * math.min(1, 0.033 / 0.08))
	end
	local col = if gun.id == "plasma" then CROSS_PLASMA else CROSS
	for _, f in ticks do
		f.BackgroundColor3 = col
	end
	centerDot.BackgroundColor3 = col
	centerDot.Visible = gun.id == "sniper" or gun.id == "rocket"

	-- hit marker fades over its shown time
	if marker.Visible then
		local u = (os.clock() - markerStart) / markerTime
		if u >= 1 then
			marker.Visible = false
		else
			for _, a in arms do
				a.BackgroundTransparency = u
			end
		end
	end
end)

-- touch phones: the default hotbar is hidden by GunClient; keep GuiService referenced for
-- the safe zone changes that move the panel
GuiService:GetPropertyChangedSignal("MenuIsOpen"):Connect(layoutPanel)

print("[ZombieRuins] gun hud ready")
