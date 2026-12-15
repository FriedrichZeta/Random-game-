--!strict
-- The world on the client (world note): the place name as you walk into it, the quest tracker, and the boss's
-- health bar while the Warden is near. Everything here only shows what the server decided.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local GuiService = game:GetService("GuiService")

local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Shared")
local WorldLayout = require(Shared.Logic.WorldLayout)
local TownLayout = require(Shared.Logic.TownLayout)
local Quests = require(Shared.Logic.Quests)

local player = Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui") :: PlayerGui

-- Palette colours (low-poly style guide 2.16): INK panels, CLOTH_CREAM text, GOLD headings and coins
local Palette = require(Shared.Logic.Palette)
local function pc(name: string): Color3
	local c = Palette.C[name]
	return Color3.fromRGB(c[1], c[2], c[3])
end
local INK = pc("CLOTH_CREAM") -- the text colour
local GOLD = pc("GOLD")
local PANEL = pc("INK")

local gui = Instance.new("ScreenGui")
gui.Name = "WorldGui"
gui.ResetOnSpawn = false
gui.IgnoreGuiInset = true
gui.DisplayOrder = 3
gui.Parent = playerGui

local function label(parent: Instance, size: number, color: Color3, bold: boolean): TextLabel
	local l = Instance.new("TextLabel")
	l.BackgroundTransparency = 1
	l.TextSize = size
	l.TextColor3 = color
	l.Font = if bold then Enum.Font.FredokaOne else Enum.Font.GothamMedium
	l.TextStrokeTransparency = 0.5
	l.Parent = parent
	return l
end
local function corner(parent: Instance, r: number)
	local c = Instance.new("UICorner")
	c.CornerRadius = UDim.new(0, r)
	c.Parent = parent
end

---------------------------------------------------------------------------- the place name

local placeName = label(gui, 40, GOLD, true)
placeName.Font = Enum.Font.FredokaOne
placeName.AnchorPoint = Vector2.new(0.5, 0.5)
placeName.Position = UDim2.fromScale(0.5, 0.24)
placeName.Size = UDim2.fromOffset(600, 50)
placeName.TextTransparency = 1
placeName.TextStrokeTransparency = 1
local placeSub = label(gui, 18, INK, false)
placeSub.AnchorPoint = Vector2.new(0.5, 0.5)
placeSub.Position = UDim2.new(0.5, 0, 0.24, 36)
placeSub.Size = UDim2.fromOffset(600, 24)
placeSub.TextTransparency = 1
placeSub.TextStrokeTransparency = 1

local function where(x: number, z: number): (string, string)
	local W = WorldLayout
	if TownLayout.contains(x, z) then
		return "Emberford", "A safe town. Shops, an inn and work for a sword arm."
	elseif W.inRect(x, z, W.ARENA) then
		return "The Training Yard", "Bandits dig in its pits. The north gate leads to Thornwood."
	end
	local F = W.FORT
	if math.sqrt((x - F.x) ^ 2 + (z - F.z) ^ 2) < F.r + 12 then
		return F.name, "The Warden waits here."
	end
	for _, c in W.CAMPS do
		if math.sqrt((x - c.x) ^ 2 + (z - c.z) ^ 2) < c.r + 10 then
			return c.name, "A bandit camp."
		end
	end
	if W.inRect(x, z, W.ZONE) then
		return "Thornwood", "Bandits hold the road to the ruins."
	end
	return "The Ember Vale", ""
end

local current: string? = nil
local function showPlace(name: string, sub: string)
	placeName.Text = name
	placeSub.Text = sub
	local fadeIn = TweenInfo.new(0.6)
	TweenService:Create(placeName, fadeIn, { TextTransparency = 0, TextStrokeTransparency = 0.5 }):Play()
	TweenService:Create(placeSub, fadeIn, { TextTransparency = 0, TextStrokeTransparency = 0.6 }):Play()
	task.delay(3, function()
		if placeName.Text == name then
			local fadeOut = TweenInfo.new(1.2)
			TweenService:Create(placeName, fadeOut, { TextTransparency = 1, TextStrokeTransparency = 1 }):Play()
			TweenService:Create(placeSub, fadeOut, { TextTransparency = 1, TextStrokeTransparency = 1 }):Play()
		end
	end)
end

---------------------------------------------------------------------------- the quest tracker (top right)

local tracker = Instance.new("Frame")
tracker.Name = "Quests"
tracker.AnchorPoint = Vector2.new(1, 0)
tracker.BackgroundColor3 = PANEL
tracker.BackgroundTransparency = 0.35
tracker.Size = UDim2.fromOffset(250, 40)
tracker.Visible = false
corner(tracker, 10)
tracker.Parent = gui
local trackTitle = label(tracker, 15, GOLD, true)
trackTitle.Text = "QUESTS"
trackTitle.TextXAlignment = Enum.TextXAlignment.Left
trackTitle.Position = UDim2.fromOffset(12, 6)
trackTitle.Size = UDim2.new(1, -24, 0, 18)
local trackBody = label(tracker, 14, INK, false)
trackBody.TextXAlignment = Enum.TextXAlignment.Left
trackBody.TextYAlignment = Enum.TextYAlignment.Top
trackBody.TextWrapped = true
trackBody.RichText = true
trackBody.Position = UDim2.fromOffset(12, 26)
trackBody.Size = UDim2.new(1, -24, 1, -30)

local function refreshTracker()
	local log = Quests.decode(player:GetAttribute("Quests"))
	local lines = {}
	for _, q in Quests.LIST do
		local e = log.quests[q.id]
		if e and e.state == "active" then
			if e.count >= q.goal then
				table.insert(lines, string.format('<font color="#96E678">%s: back to %s</font>', q.title, q.giver))
			else
				table.insert(lines, string.format("%s: %d/%d", q.title, e.count, q.goal))
			end
		end
	end
	tracker.Visible = #lines > 0
	trackBody.Text = table.concat(lines, "\n")
	tracker.Size = UDim2.fromOffset(250, 34 + 18 * #lines)
end
player:GetAttributeChangedSignal("Quests"):Connect(refreshTracker)
refreshTracker()

---------------------------------------------------------------------------- the boss bar (top centre)

local boss = Instance.new("Frame")
boss.Name = "BossBar"
boss.AnchorPoint = Vector2.new(0.5, 0)
boss.BackgroundTransparency = 1
boss.Size = UDim2.fromOffset(440, 44)
boss.Visible = false
boss.Parent = gui
local bossName = label(boss, 18, GOLD, true)
bossName.Size = UDim2.new(1, 0, 0, 20)
local bossBack = Instance.new("Frame")
bossBack.BackgroundColor3 = PANEL
bossBack.BorderSizePixel = 0
bossBack.Position = UDim2.fromOffset(0, 22)
bossBack.Size = UDim2.new(1, 0, 0, 16)
corner(bossBack, 6)
bossBack.Parent = boss
local bossFill = Instance.new("Frame")
bossFill.BackgroundColor3 = pc("CLOTH_RED")
bossFill.BorderSizePixel = 0
bossFill.Size = UDim2.fromScale(1, 1)
corner(bossFill, 6)
bossFill.Parent = bossBack

local function layout()
	local W = gui.AbsoluteSize.X
	local inset = GuiService:GetGuiInset().Y
	tracker.Position = UDim2.fromOffset(W - 16, inset + 8)
	boss.Size = UDim2.fromOffset(math.min(W - 40, 440), 44)
	-- below the player's bars on the left (they end about 80 px under the inset)
	boss.Position = UDim2.new(0.5, 0, 0, inset + 96)
end
gui:GetPropertyChangedSignal("AbsoluteSize"):Connect(layout)
layout()

local function updateBoss(me: Vector3)
	local enemies = workspace:FindFirstChild("Enemies")
	local found: Model? = nil
	if enemies then
		for _, m in enemies:GetChildren() do
			if m:IsA("Model") and m:GetAttribute("Boss") and m.PrimaryPart and m:GetAttribute("Action") ~= "Dead" then
				if ((m.PrimaryPart :: BasePart).Position - me).Magnitude < 90 then
					found = m
				end
			end
		end
	end
	if not found then
		boss.Visible = false
		return
	end
	local m = found :: Model
	local hp, max = (m:GetAttribute("Health") :: number?) or 0, (m:GetAttribute("MaxHealth") :: number?) or 1
	boss.Visible = true
	local enraged = m:GetAttribute("Enraged") == true
	bossName.Text = tostring(m:GetAttribute("Boss")) .. (if enraged then "  (enraged)" else "")
	bossFill.Size = UDim2.fromScale(math.clamp(hp / max, 0, 1), 1)
	bossFill.BackgroundColor3 = if enraged then pc("EMBER") else pc("CLOTH_RED")
end

---------------------------------------------------------------------------- the boss's eyes burn brighter when enraged

local function watchBoss(m: Instance)
	if m:IsA("Model") and m:GetAttribute("Kind") == "Warden" then
		m:GetAttributeChangedSignal("Enraged"):Connect(function()
			local visor = m:FindFirstChild("Visor", true) :: BasePart?
			if visor then
				visor.Color = if m:GetAttribute("Enraged") then pc("FIRE") else pc("EMBER")
			end
		end)
	end
end
task.spawn(function()
	local enemies = workspace:WaitForChild("Enemies")
	enemies.ChildAdded:Connect(watchBoss)
	for _, m in enemies:GetChildren() do
		watchBoss(m)
	end
end)

---------------------------------------------------------------------------- loop

local acc = 0
RunService.Heartbeat:Connect(function(dt)
	acc += dt
	if acc < 0.25 then
		return
	end
	acc = 0
	local char = player.Character
	local root = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not root then
		return
	end
	local p = (root :: BasePart).Position
	local name, sub = where(p.X, p.Z)
	if name ~= current then
		current = name
		showPlace(name, sub)
	end
	updateBoss(p)
end)
