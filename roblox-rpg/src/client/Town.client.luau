--!strict
-- The town on the client (town hub note): townsfolk look at you and breathe, their prompts open a dialog
-- or a shop panel (Mira's goods, Garrick's weapons), and the server's answers show as a short message. The client only asks; the server
-- decides every trade and every potion.
local Players = game:GetService("Players")
local ProximityPromptService = game:GetService("ProximityPromptService")
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local TownLayout = require(Shared.Logic.TownLayout)
local Shop = require(Shared.Logic.Shop)
local Weapons = require(Shared.Logic.Weapons)
local NpcRig = require(Shared.Logic.NpcRig)
local Quests = require(Shared.Logic.Quests)
local Audio = require(script.Parent:WaitForChild("Audio"))
local Remotes = ReplicatedStorage:WaitForChild("Remotes")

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

---------------------------------------------------------------------------- gui helpers

local gui = Instance.new("ScreenGui")
gui.Name = "TownGui"
gui.ResetOnSpawn = false
gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
gui.DisplayOrder = 5
gui.Parent = playerGui

local function corner(parent: Instance, r: number)
	local c = Instance.new("UICorner")
	c.CornerRadius = UDim.new(0, r)
	c.Parent = parent
end

local function stroke(parent: Instance, color: Color3, t: number)
	local s = Instance.new("UIStroke")
	s.Color = color
	s.Thickness = t
	s.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
	s.Parent = parent
end

local function text(parent: Instance, name: string, s: string, size: number, color: Color3, bold: boolean): TextLabel
	local l = Instance.new("TextLabel")
	l.Name = name
	l.BackgroundTransparency = 1
	l.Text = s
	l.TextSize = size
	l.TextColor3 = color
	l.Font = if bold then Enum.Font.FredokaOne else Enum.Font.GothamMedium
	l.TextWrapped = true
	l.TextXAlignment = Enum.TextXAlignment.Left
	l.TextYAlignment = Enum.TextYAlignment.Top
	l.Parent = parent
	return l
end

-- Buttons are at least 64 px tall (touch targets).
local function button(parent: Instance, name: string, s: string, w: number, color: Color3): TextButton
	local b = Instance.new("TextButton")
	b.Name = name
	b.Size = UDim2.fromOffset(w, 64)
	b.BackgroundColor3 = color
	b.AutoButtonColor = true
	b.Text = s
	b.TextSize = 18
	b.Font = Enum.Font.FredokaOne
	b.TextColor3 = INK
	corner(b, 10)
	stroke(b, INK, 2)
	b.Activated:Connect(function()
		Audio.play("ui_click")
	end)
	b.Parent = parent
	return b
end

local function screen(): (number, number)
	local s = gui.AbsoluteSize
	return s.X, s.Y
end

---------------------------------------------------------------------------- the message toast

local toast = text(gui, "Toast", "", 20, INK, true)
toast.AnchorPoint = Vector2.new(0.5, 0)
toast.Position = UDim2.new(0.5, 0, 0.2, 0)
toast.Size = UDim2.fromOffset(420, 44)
toast.TextXAlignment = Enum.TextXAlignment.Center
toast.TextYAlignment = Enum.TextYAlignment.Center
toast.BackgroundColor3 = PANEL
toast.BackgroundTransparency = 0.2
toast.Visible = false
corner(toast, 10)
local toastUntil = 0

local function showToast(s: string, good: boolean, seconds: number?)
	toast.Text = s
	toast.TextColor3 = if good then pc("GRASS_MID") else pc("EMBER")
	toast.Visible = true
	toastUntil = os.clock() + (seconds or 2.5)
end

---------------------------------------------------------------------------- dialog

local dialog = Instance.new("Frame")
dialog.Name = "Dialog"
dialog.AnchorPoint = Vector2.new(0.5, 1)
dialog.Position = UDim2.new(0.5, 0, 1, -16)
dialog.BackgroundColor3 = PANEL
dialog.BackgroundTransparency = 0.1
dialog.Visible = false
corner(dialog, 14)
stroke(dialog, GOLD, 2)
dialog.Parent = gui
local dName = text(dialog, "Name", "", 20, GOLD, true)
dName.Position = UDim2.fromOffset(18, 12)
dName.Size = UDim2.new(1, -36, 0, 24)
local dText = text(dialog, "Line", "", 18, INK, false)
dText.Position = UDim2.fromOffset(18, 42)
dText.Size = UDim2.new(1, -36, 1, -128)
local dNext = button(dialog, "Next", "Next", 120, pc("SLATE_BLUE"))
dNext.AnchorPoint = Vector2.new(1, 1)
dNext.Position = UDim2.new(1, -14, 1, -14)
-- the quest button (world note, "Quests"): Accept or Hand in, left of Next
local dQuest = button(dialog, "Quest", "Accept", 170, pc("SLATE_BLUE"))
dQuest.AnchorPoint = Vector2.new(1, 1)
dQuest.Position = UDim2.new(1, -148, 1, -14)
dQuest.Visible = false

local talking: any = nil -- { npc, line, quest?, status? }
local nodUntil: { [string]: number } = {}
local openShop: (n: any) -> () -- below

-- My quest log, from the server's attribute (the server decides; this is only for showing it).
local function myLog(): any
	return Quests.decode(player:GetAttribute("Quests"))
end

local function closeDialog()
	talking = nil
	dialog.Visible = false
	dQuest.Visible = false
end

local function showLine()
	local n = talking.npc
	dName.Text = n.name .. "  -  " .. n.title
	local q = talking.quest
	if q then
		-- a quest on offer, or one to hand in
		local r = q.reward
		local pay = string.format("Reward: %d coins, %d EXP", r.coins, r.exp) .. (if r.potions then string.format(", %d potions", r.potions) else "")
		if talking.status == "ready" then
			dText.Text = q.done
			dQuest.Text = "Hand in"
		else
			dText.Text = q.text .. "\n" .. pay
			dQuest.Text = "Accept"
		end
		dQuest.Visible = true
		dNext.Text = if n.shop then "Shop" else "Later"
	else
		local line = n.lines[talking.line]
		if talking.line == 1 and talking.progress then
			line = talking.progress
		end
		dText.Text = line
		dQuest.Visible = false
		dNext.Text = if talking.line < #n.lines then "Next" else "Close"
	end
	nodUntil[n.id] = os.clock() + 0.5
end

local function openDialog(n: any)
	local W = screen()
	dialog.Size = UDim2.fromOffset(math.min(W - 32, 620), 190)
	local q, st = Quests.forGiver(myLog(), n.id)
	talking = { npc = n, line = 1 }
	if q and (st == "available" or st == "ready") then
		talking.quest, talking.status = q, st
	elseif q and st == "active" then
		local e = myLog().quests[q.id]
		talking.progress = string.format("%s: %d of %d done. %s", q.title, if e then e.count else 0, q.goal, q.text)
	end
	dialog.Visible = true
	showLine()
end

dNext.Activated:Connect(function()
	if not talking then
		return
	end
	local n = talking.npc
	if talking.quest then
		if n.shop then
			openShop(n)
		else
			closeDialog()
		end
		return
	end
	if talking.line < #n.lines then
		talking.line += 1
		showLine()
	else
		closeDialog()
	end
end)

dQuest.Activated:Connect(function()
	if not talking or not talking.quest then
		return
	end
	local q = talking.quest
	Remotes:WaitForChild("QuestAction"):FireServer(if talking.status == "ready" then "turnIn" else "accept", q.id)
	closeDialog()
end)

---------------------------------------------------------------------------- shop panels

-- A shop panel: a title, the coins, a close button and a scrolling list of rows.
local function panel(name: string, title: string)
	local frame = Instance.new("Frame")
	frame.Name = name
	frame.AnchorPoint = Vector2.new(0.5, 0.5)
	frame.Position = UDim2.fromScale(0.5, 0.5)
	frame.BackgroundColor3 = PANEL
	frame.BackgroundTransparency = 0.05
	frame.Visible = false
	corner(frame, 14)
	stroke(frame, GOLD, 2)
	frame.Parent = gui
	local t = text(frame, "Title", title, 22, GOLD, true)
	t.Position = UDim2.fromOffset(18, 14)
	t.Size = UDim2.new(1, -110, 0, 26)
	local coins = text(frame, "Coins", "", 18, INK, true)
	coins.Position = UDim2.fromOffset(18, 44)
	coins.Size = UDim2.new(1, -110, 0, 22)
	local close = button(frame, "Close", "X", 64, pc("CLOTH_RED"))
	close.AnchorPoint = Vector2.new(1, 0)
	close.Position = UDim2.new(1, -10, 0, 10)
	local list = Instance.new("ScrollingFrame")
	list.Name = "Items"
	list.Position = UDim2.fromOffset(10, 84)
	list.Size = UDim2.new(1, -20, 1, -94)
	list.BackgroundTransparency = 1
	list.BorderSizePixel = 0
	list.ScrollBarThickness = 6
	list.AutomaticCanvasSize = Enum.AutomaticSize.Y
	list.CanvasSize = UDim2.new()
	list.Parent = frame
	local layout = Instance.new("UIListLayout")
	layout.Padding = UDim.new(0, 8)
	layout.SortOrder = Enum.SortOrder.LayoutOrder
	layout.Parent = list
	return { frame = frame, coins = coins, close = close, list = list }
end

-- One row: name, a line of text, a status line and two 64 px buttons on the right.
local function row(list: Instance, id: string, order: number, name: string, info: string, aText: string, bText: string)
	local r = Instance.new("Frame")
	r.Name = id
	r.LayoutOrder = order
	r.Size = UDim2.new(1, -8, 0, 80)
	r.BackgroundColor3 = pc("WOOD_DARK")
	r.BackgroundTransparency = 0.1
	corner(r, 10)
	r.Parent = list
	local n = text(r, "Name", name, 18, INK, true)
	n.Position = UDim2.fromOffset(12, 8)
	n.Size = UDim2.new(1, -250, 0, 22)
	local i = text(r, "Info", info, 14, pc("STONE_LIGHT"), false)
	i.Position = UDim2.fromOffset(12, 32)
	i.Size = UDim2.new(1, -250, 0, 20)
	local status = text(r, "Owned", "", 14, GOLD, false)
	status.Position = UDim2.fromOffset(12, 54)
	status.Size = UDim2.new(1, -250, 0, 18)
	local a = button(r, "Buy", aText, 110, pc("SLATE_BLUE"))
	a.AnchorPoint = Vector2.new(1, 0.5)
	a.Position = UDim2.new(1, -126, 0.5, 0)
	local b = button(r, "Sell", bText, 110, pc("CLOTH_RED"))
	b.AnchorPoint = Vector2.new(1, 0.5)
	b.Position = UDim2.new(1, -8, 0.5, 0)
	return { owned = status, buy = a, sell = b }
end

-- Mira's goods
local goods = panel("Shop", "MIRA'S GOODS")
local rows: { [string]: any } = {}
for i, id in Shop.ORDER do
	local item = Shop.ITEMS[id]
	local r = row(goods.list, id, i, item.name, item.text, "Buy " .. item.price, "Sell +" .. item.sell)
	r.buy.Activated:Connect(function()
		Remotes:WaitForChild("ShopBuy"):FireServer(id)
	end)
	r.sell.Activated:Connect(function()
		Remotes:WaitForChild("ShopSell"):FireServer(id)
	end)
	rows[id] = r
end

local function refreshShop()
	local coins = (player:GetAttribute("Coins") :: number?) or 0
	goods.coins.Text = "Coins: " .. tostring(coins)
	local prof = {
		potions = (player:GetAttribute("Potions") :: number?) or 0,
		gear = {
			weapon = if player:GetAttribute("Weapon") == "" then nil else player:GetAttribute("Weapon"),
			armour = if player:GetAttribute("Armour") == "" then nil else player:GetAttribute("Armour"),
		},
	}
	for id, r in rows do
		local n = Shop.count(prof, id)
		r.owned.Text = if id == "Potion" then ("Carrying " .. n .. " of " .. Shop.MAX_POTIONS) else (if n > 0 then "Owned" else "")
		local item = Shop.ITEMS[id]
		local full = if id == "Potion" then n >= Shop.MAX_POTIONS else n > 0
		r.buy.BackgroundTransparency = if full or coins < item.price then 0.55 else 0
		r.sell.BackgroundTransparency = if n > 0 then 0 else 0.55
	end
end
for _, a in { "Coins", "Potions", "Weapon", "Armour" } do
	player:GetAttributeChangedSignal(a):Connect(refreshShop)
end

-- Garrick's Forge (weapons note): Buy, then Equip; Sell for anything but the starting sword.
local forge = panel("Forge", "GARRICK'S FORGE")
local wrows: { [string]: any } = {}
-- the numbers behind the feel, for the status line: "hit x0.65, 0.26 s, reach 5.5"
local function stats(w: Weapons.Weapon): string
	local h = w.hits[1]
	return string.format("hit x%.2g, %.2f s, reach %g", h.mult, h.duration, h.range)
end
for i, id in Weapons.ORDER do
	local w = Weapons.LIST[id]
	local r = row(forge.list, id, i, w.name, w.text, "Buy " .. w.price, "Sell +" .. w.sell)
	r.buy.Activated:Connect(function()
		local owned = Weapons.decode(player:GetAttribute("OwnedWeapons"))
		if not owned[id] then
			Remotes:WaitForChild("WeaponBuy"):FireServer(id)
		elseif player:GetAttribute("EquippedWeapon") ~= id then
			Remotes:WaitForChild("WeaponEquip"):FireServer(id)
		end
	end)
	r.sell.Activated:Connect(function()
		Remotes:WaitForChild("WeaponSell"):FireServer(id)
	end)
	r.sell.Visible = id ~= Weapons.DEFAULT
	wrows[id] = r
end

local function refreshForge()
	local coins = (player:GetAttribute("Coins") :: number?) or 0
	forge.coins.Text = "Coins: " .. tostring(coins)
	local owned = Weapons.decode(player:GetAttribute("OwnedWeapons"))
	local equipped = player:GetAttribute("EquippedWeapon") or Weapons.DEFAULT
	for id, r in wrows do
		local w = Weapons.LIST[id]
		local has = owned[id] == true
		if not has then
			r.buy.Text = "Buy " .. w.price
			r.buy.BackgroundColor3 = pc("SLATE_BLUE")
			r.buy.BackgroundTransparency = if coins < w.price then 0.55 else 0
			r.owned.Text = stats(w)
		elseif equipped == id then
			r.buy.Text = "Equipped"
			r.buy.BackgroundColor3 = pc("WOOD_DARK")
			r.buy.BackgroundTransparency = 0.3
			r.owned.Text = "In hand, " .. stats(w)
		else
			r.buy.Text = "Equip"
			r.buy.BackgroundColor3 = pc("SLATE_BLUE")
			r.buy.BackgroundTransparency = 0
			r.owned.Text = "Owned, " .. stats(w)
		end
		r.sell.BackgroundTransparency = if has then 0 else 0.55
	end
end
for _, a in { "Coins", "OwnedWeapons", "EquippedWeapon" } do
	player:GetAttributeChangedSignal(a):Connect(refreshForge)
end

local openKind: string? = nil -- "goods" or "weapons" while a panel is open
local PANELS = { goods = goods, weapons = forge }
local REFRESH = { goods = refreshShop, weapons = refreshForge }

local function closeShop()
	goods.frame.Visible = false
	forge.frame.Visible = false
	openKind = nil
end

function openShop(n: any)
	closeDialog()
	closeShop()
	local p = PANELS[n.shop]
	if not p then
		return
	end
	local W, H = screen()
	p.frame.Size = UDim2.fromOffset(math.min(W - 24, 600), math.min(H - 24, 380))
	REFRESH[n.shop]()
	p.frame.Visible = true
	openKind = n.shop
	showToast(n.lines[1], true)
end
goods.close.Activated:Connect(closeShop)
forge.close.Activated:Connect(closeShop)

Remotes:WaitForChild("ShopResult").OnClientEvent:Connect(function(ok: boolean, message: string, sound: string?)
	showToast(message, ok)
	if ok and type(sound) == "string" then
		Audio.play(sound) -- the server names it: a purchase, a sale or a potion
	end
end)
Remotes:WaitForChild("Notice").OnClientEvent:Connect(function(message: string)
	showToast(message, false, 8) -- e.g. saving is off this session
end)

---------------------------------------------------------------------------- prompts

ProximityPromptService.PromptTriggered:Connect(function(prompt: ProximityPrompt, who: Player)
	if who ~= player then
		return
	end
	local model = prompt:FindFirstAncestorOfClass("Model")
	local id = model and model:GetAttribute("NpcId")
	local n = if type(id) == "string" then TownLayout.npc(id) else nil
	if not n then
		return
	end
	local _, st = Quests.forGiver(myLog(), n.id)
	if n.shop and st ~= "available" and st ~= "ready" then
		openShop(n)
	else
		openDialog(n) -- a shopkeeper with a quest talks first; their Shop button opens the shop
	end
end)

---------------------------------------------------------------------------- townsfolk posing

type Npc = {
	id: string,
	model: Model,
	root: BasePart,
	motors: { [string]: Motor6D },
	idle: string,
	yaw: number,
	pitch: number,
	phase: number,
}
local npcs: { Npc } = {}

-- "!" over someone with a quest for you, "?" over someone to hand one in to (my own log, so it's per player).
local marks: { [string]: TextLabel } = {}
local function refreshMarks()
	local log = myLog()
	for id, label in marks do
		local m = Quests.marker(log, id)
		label.Text = m or ""
		label.TextColor3 = if m == "?" then pc("GRASS_MID") else GOLD
	end
end
player:GetAttributeChangedSignal("Quests"):Connect(refreshMarks)

local function addMark(id: string, head: BasePart, model: Model)
	local tag = head:FindFirstChild("NameTag") :: BillboardGui?
	local bb = Instance.new("BillboardGui")
	bb.Name = "QuestMark"
	bb.Size = UDim2.fromOffset(48, 56)
	bb.StudsOffsetWorldSpace = (if tag then tag.StudsOffsetWorldSpace else Vector3.new(0, 2, 0)) + Vector3.new(0, 2.2, 0)
	bb.MaxDistance = 90
	bb.AlwaysOnTop = true
	bb.Adornee = head
	local l = Instance.new("TextLabel")
	l.BackgroundTransparency = 1
	l.Size = UDim2.fromScale(1, 1)
	l.Font = Enum.Font.FredokaOne
	l.TextSize = 46
	l.TextStrokeTransparency = 0.2
	l.Text = ""
	l.Parent = bb
	bb.Parent = playerGui
	marks[id] = l
	model.Destroying:Connect(function()
		bb:Destroy()
		marks[id] = nil
	end)
	refreshMarks()
end

local function track(model: Instance)
	if not model:IsA("Model") then
		return
	end
	task.spawn(function()
		local root = model:WaitForChild("HumanoidRootPart", 10) :: BasePart?
		local head = model:WaitForChild("Head", 10)
		local neck = head and head:WaitForChild("Neck", 10)
		if not root or not neck then
			return
		end
		local motors: { [string]: Motor6D } = {}
		for _, name in NpcRig.JOINTS do
			local m = model:FindFirstChild(name, true)
			if m and m:IsA("Motor6D") then
				motors[name] = m
			end
		end
		addMark((model:GetAttribute("NpcId") :: string?) or model.Name, head :: BasePart, model)
		table.insert(npcs, {
			id = (model:GetAttribute("NpcId") :: string?) or model.Name,
			model = model,
			root = root,
			motors = motors,
			idle = (model:GetAttribute("Idle") :: string?) or "stand",
			yaw = 0,
			pitch = 0,
			phase = math.random() * 6.28,
		})
	end)
end

task.spawn(function()
	local town = workspace:WaitForChild("Town")
	local folder = town:WaitForChild("Npcs")
	folder.ChildAdded:Connect(track)
	for _, m in folder:GetChildren() do
		track(m)
	end
end)

RunService.RenderStepped:Connect(function(dt)
	local t = os.clock()
	if toast.Visible and t > toastUntil then
		toast.Visible = false
	end
	local char = player.Character
	local me = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
	-- close the panels when you walk away
	if me then
		local p = (me :: BasePart).Position
		if openKind then
			local m: any = nil
			for _, n in TownLayout.NPCS do
				if n.shop == openKind then
					m = n
				end
			end
			if not m or (Vector3.new(p.X - m.x, 0, p.Z - m.z)).Magnitude > TownLayout.SHOP_RANGE + 2 then
				closeShop()
			end
		end
		if talking then
			local n = talking.npc
			if (Vector3.new(p.X - n.x, 0, p.Z - n.z)).Magnitude > 16 then
				closeDialog()
			end
		end
	end
	local k = 1 - math.exp(-8 * dt)
	local cam = workspace.CurrentCamera.CFrame.Position
	for i = #npcs, 1, -1 do
		local n = npcs[i]
		if n.model.Parent == nil then
			table.remove(npcs, i)
			continue
		end
		if (n.root.Position - cam).Magnitude > 140 then
			continue -- too far to see the idle
		end
		local want, wantPitch = 0, 0
		if me then
			local headPos = n.root.Position + Vector3.new(0, 2.6, 0)
			local d = n.root.CFrame:VectorToObjectSpace((me :: BasePart).Position + Vector3.new(0, 1.5, 0) - headPos)
			local flat = math.sqrt(d.X * d.X + d.Z * d.Z)
			if flat < 18 and d.Z < 2 then
				-- the rig faces -Z; positive yaw turns left
				want = math.clamp(math.atan2(-d.X, -d.Z), math.rad(-65), math.rad(65))
				wantPitch = math.clamp(math.atan2(d.Y, flat), math.rad(-20), math.rad(20))
			end
		end
		n.yaw += (want - n.yaw) * k
		n.pitch += (wantPitch - n.pitch) * k
		local nod = 0
		local until_ = nodUntil[n.id]
		if until_ and t < until_ then
			nod = math.sin((until_ - t) / 0.5 * math.pi) * math.rad(8)
		end
		-- the idle, then the head (and a little of the waist) turned to you
		local pose = NpcRig.idlePose(n.idle, t, n.phase)
		for name, m in n.motors do
			local a = pose[name]
			local cf = if a then CFrame.Angles(math.rad(a[1]), math.rad(a[2]), math.rad(a[3])) else CFrame.identity
			if name == "Neck" then
				cf = CFrame.Angles(n.pitch - nod, n.yaw * 0.75, 0) * cf
			elseif name == "Waist" then
				cf = CFrame.Angles(0, n.yaw * 0.25, 0) * cf
			end
			m.Transform = cf
		end
	end
end)
