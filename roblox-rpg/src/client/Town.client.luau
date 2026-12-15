--!strict
-- The town on the client (town hub note): townsfolk look at you and breathe, their prompts open a dialog
-- or Mira's shop, and the server's answers show as a short message. The client only asks; the server
-- decides every trade and every potion.
local Players = game:GetService("Players")
local ProximityPromptService = game:GetService("ProximityPromptService")
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local TownLayout = require(Shared.Logic.TownLayout)
local Shop = require(Shared.Logic.Shop)
local Remotes = ReplicatedStorage:WaitForChild("Remotes")

local player = Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui") :: PlayerGui

local function rgb(r: number, g: number, b: number): Color3
	return Color3.fromRGB(r, g, b)
end

local INK = rgb(244, 232, 206)
local GOLD = rgb(232, 190, 90)
local PANEL = rgb(30, 24, 20)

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
	l.Font = if bold then Enum.Font.GothamBold else Enum.Font.Gotham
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
	b.Font = Enum.Font.GothamBold
	b.TextColor3 = INK
	corner(b, 10)
	stroke(b, rgb(250, 220, 200), 2)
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

local function showToast(s: string, good: boolean)
	toast.Text = s
	toast.TextColor3 = if good then rgb(170, 230, 150) else rgb(255, 170, 150)
	toast.Visible = true
	toastUntil = os.clock() + 2.5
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
dText.Size = UDim2.new(1, -170, 1, -54)
local dNext = button(dialog, "Next", "Next", 120, rgb(90, 66, 40))
dNext.AnchorPoint = Vector2.new(1, 1)
dNext.Position = UDim2.new(1, -14, 1, -14)

local talking: any = nil -- { npc, line }
local nodUntil: { [string]: number } = {}

local function closeDialog()
	talking = nil
	dialog.Visible = false
end

local function showLine()
	local n = talking.npc
	dName.Text = n.name .. "  -  " .. n.title
	dText.Text = n.lines[talking.line]
	dNext.Text = if talking.line < #n.lines then "Next" else "Close"
	nodUntil[n.id] = os.clock() + 0.5
end

local function openDialog(n: any)
	local W = screen()
	dialog.Size = UDim2.fromOffset(math.min(W - 32, 620), 150)
	talking = { npc = n, line = 1 }
	dialog.Visible = true
	showLine()
end

dNext.Activated:Connect(function()
	if not talking then
		return
	end
	if talking.line < #talking.npc.lines then
		talking.line += 1
		showLine()
	else
		closeDialog()
	end
end)

---------------------------------------------------------------------------- shop

local shop = Instance.new("Frame")
shop.Name = "Shop"
shop.AnchorPoint = Vector2.new(0.5, 0.5)
shop.Position = UDim2.fromScale(0.5, 0.5)
shop.BackgroundColor3 = PANEL
shop.BackgroundTransparency = 0.05
shop.Visible = false
corner(shop, 14)
stroke(shop, GOLD, 2)
shop.Parent = gui
local sTitle = text(shop, "Title", "MIRA'S GOODS", 22, GOLD, true)
sTitle.Position = UDim2.fromOffset(18, 14)
sTitle.Size = UDim2.new(1, -110, 0, 26)
local sCoins = text(shop, "Coins", "", 18, INK, true)
sCoins.Position = UDim2.fromOffset(18, 44)
sCoins.Size = UDim2.new(1, -110, 0, 22)
local sClose = button(shop, "Close", "X", 64, rgb(110, 44, 40))
sClose.AnchorPoint = Vector2.new(1, 0)
sClose.Position = UDim2.new(1, -10, 0, 10)

local list = Instance.new("ScrollingFrame")
list.Name = "Items"
list.Position = UDim2.fromOffset(10, 84)
list.Size = UDim2.new(1, -20, 1, -94)
list.BackgroundTransparency = 1
list.BorderSizePixel = 0
list.ScrollBarThickness = 6
list.AutomaticCanvasSize = Enum.AutomaticSize.Y
list.CanvasSize = UDim2.new()
list.Parent = shop
local listLayout = Instance.new("UIListLayout")
listLayout.Padding = UDim.new(0, 8)
listLayout.SortOrder = Enum.SortOrder.LayoutOrder
listLayout.Parent = list

local rows: { [string]: any } = {}
for i, id in Shop.ORDER do
	local item = Shop.ITEMS[id]
	local row = Instance.new("Frame")
	row.Name = id
	row.LayoutOrder = i
	row.Size = UDim2.new(1, -8, 0, 80)
	row.BackgroundColor3 = rgb(52, 42, 34)
	row.BackgroundTransparency = 0.1
	corner(row, 10)
	row.Parent = list
	local name = text(row, "Name", item.name, 18, INK, true)
	name.Position = UDim2.fromOffset(12, 8)
	name.Size = UDim2.new(1, -250, 0, 22)
	local info = text(row, "Info", item.text, 14, rgb(206, 194, 170), false)
	info.Position = UDim2.fromOffset(12, 32)
	info.Size = UDim2.new(1, -250, 0, 20)
	local owned = text(row, "Owned", "", 14, GOLD, false)
	owned.Position = UDim2.fromOffset(12, 54)
	owned.Size = UDim2.new(1, -250, 0, 18)
	local buy = button(row, "Buy", "Buy " .. item.price, 110, rgb(60, 110, 60))
	buy.AnchorPoint = Vector2.new(1, 0.5)
	buy.Position = UDim2.new(1, -126, 0.5, 0)
	local sell = button(row, "Sell", "Sell +" .. item.sell, 110, rgb(110, 84, 40))
	sell.AnchorPoint = Vector2.new(1, 0.5)
	sell.Position = UDim2.new(1, -8, 0.5, 0)
	buy.Activated:Connect(function()
		Remotes:WaitForChild("ShopBuy"):FireServer(id)
	end)
	sell.Activated:Connect(function()
		Remotes:WaitForChild("ShopSell"):FireServer(id)
	end)
	rows[id] = { owned = owned, buy = buy, sell = sell }
end

local function refreshShop()
	local coins = (player:GetAttribute("Coins") :: number?) or 0
	sCoins.Text = "Coins: " .. tostring(coins)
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

local function closeShop()
	shop.Visible = false
end

local function openShop()
	closeDialog()
	local W, H = screen()
	shop.Size = UDim2.fromOffset(math.min(W - 24, 600), math.min(H - 24, 380))
	refreshShop()
	shop.Visible = true
	showToast((TownLayout.npc("Mira") :: any).lines[1], true)
end
sClose.Activated:Connect(closeShop)

Remotes:WaitForChild("ShopResult").OnClientEvent:Connect(function(ok: boolean, message: string)
	showToast(message, ok)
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
	if n.shop then
		openShop()
	else
		openDialog(n)
	end
end)

---------------------------------------------------------------------------- townsfolk posing

type Npc = { id: string, model: Model, root: BasePart, neck: Motor6D, waist: Motor6D, yaw: number, pitch: number, phase: number }
local npcs: { Npc } = {}

local function track(model: Instance)
	if not model:IsA("Model") then
		return
	end
	task.spawn(function()
		local root = model:WaitForChild("Root", 10) :: BasePart?
		local torso = model:WaitForChild("Torso", 10)
		local head = model:WaitForChild("Head", 10)
		local neck = head and head:WaitForChild("Neck", 10) :: Motor6D?
		local waist = torso and torso:WaitForChild("Waist", 10) :: Motor6D?
		if not root or not neck or not waist then
			return
		end
		table.insert(npcs, {
			id = (model:GetAttribute("NpcId") :: string?) or model.Name,
			model = model,
			root = root,
			neck = neck,
			waist = waist,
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
		if shop.Visible then
			local m = TownLayout.npc("Mira") :: any
			if (Vector3.new(p.X - m.x, 0, p.Z - m.z)).Magnitude > TownLayout.SHOP_RANGE + 2 then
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
	for i = #npcs, 1, -1 do
		local n = npcs[i]
		if n.model.Parent == nil then
			table.remove(npcs, i)
			continue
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
		n.neck.Transform = CFrame.Angles(n.pitch - nod, n.yaw, 0)
		local b = math.sin(t * 1.7 + n.phase)
		n.waist.Transform = CFrame.new(0, 0.03 * b, 0) * CFrame.Angles(math.rad(1.2) * b, 0, 0)
	end
end)
