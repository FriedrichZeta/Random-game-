--!strict
-- Coin piles (plan Task 5, look notes 5.3).
--
-- ServerStorage.DropPile (BindableEvent, created here):
--   DropPile:Fire(pos: Vector3, amount: number, look: "normal" | "rich" | "cop")
-- pos is on the ground (the pile centre). A pile is a Model in workspace.Piles with a
-- stack of Neon coins, a glow column, a PointLight and a BillboardGui with the amount.
-- Attributes on the model for Piles.client: Amount, BornAt (server time), Life.
--
-- Pick-up: no Touched. Every 0.2 s each player's HumanoidRootPart is checked against
-- every pile with Piles.claim (alive, on foot = Humanoid.SeatPart == nil, horizontal
-- distance within pickR). The checks run one after another on the server, and claim
-- marks the pile taken on the first success, so only one player ever gets a pile.
-- A pile lasts pileT s; at most pileMax live, the oldest goes first.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerStorage = game:GetService("ServerStorage")
local ServerScriptService = game:GetService("ServerScriptService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Balance = require(Shared:WaitForChild("Balance"))
local Piles = require(Shared:WaitForChild("Logic"):WaitForChild("Piles"))
local Coins = require(ServerScriptService:WaitForChild("Server"):WaitForChild("Coins"))

local C = Balance.crime
local CHECK_S = 0.2
local MAX_DY = 6 -- a root this far above or below the pile centre is not on it

local GOLD = Color3.fromRGB(242, 201, 76)
local BRIGHT = Color3.fromRGB(255, 226, 122)
local SILVER = Color3.fromRGB(223, 228, 238)
local GLOW = Color3.fromRGB(255, 192, 64)

local dropPile = ServerStorage:FindFirstChild("DropPile") :: BindableEvent?
if not dropPile then
	local ev = Instance.new("BindableEvent")
	ev.Name = "DropPile"
	ev.Parent = ServerStorage
	dropPile = ev
end
local DropPile = dropPile :: BindableEvent

local folder = Instance.new("Folder")
folder.Name = "Piles"
folder.Parent = workspace

type Pile = {
	taken: boolean,
	model: Model,
	pos: Vector3,
	amount: number,
	bornAt: number, -- os.clock()
}

local piles: { Pile } = {} -- oldest first
local rng = Random.new()

---------------------------------------------------------------------------
-- Look

type Coin = { offset: Vector3, tilt: number, color: Color3 }

local function ring(out: { Coin }, n: number, r: number, colors: { [number]: Color3 }?)
	for k = 1, n do
		local a = (k - 1) * 2 * math.pi / n
		table.insert(out, {
			offset = Vector3.new(r * math.cos(a), 0.1, r * math.sin(a)),
			tilt = 0,
			color = (colors and colors[k]) or GOLD,
		})
	end
end

local function layout(look: string): { Coin }
	local coins: { Coin } = {}
	if look == "rich" then
		ring(coins, 6, 1.3, nil)
		table.insert(coins, { offset = Vector3.new(0.4, 0.3, 0), tilt = 0, color = BRIGHT })
		table.insert(coins, { offset = Vector3.new(-0.4, 0.3, 0.25), tilt = 0, color = BRIGHT })
		table.insert(coins, { offset = Vector3.new(0, 0.5, 0), tilt = 0.25, color = BRIGHT })
	elseif look == "cop" then
		-- 5 gold + 2 silver on purpose (ring coin 2 and top coin 2), as in the web game
		ring(coins, 5, 1.05, { [2] = SILVER })
		table.insert(coins, { offset = Vector3.new(0.15, 0.3, 0), tilt = 0, color = GOLD })
		table.insert(coins, { offset = Vector3.new(-0.25, 0.3, 0.25), tilt = 0, color = SILVER })
	else
		table.insert(coins, { offset = Vector3.new(0.75, 0.1, 0), tilt = 0, color = GOLD })
		table.insert(coins, { offset = Vector3.new(-0.38, 0.1, 0.65), tilt = 0, color = GOLD })
		table.insert(coins, { offset = Vector3.new(-0.38, 0.1, -0.65), tilt = 0, color = GOLD })
		table.insert(coins, { offset = Vector3.new(0, 0.3, 0), tilt = 0, color = GOLD })
		table.insert(coins, { offset = Vector3.new(0.25, 0.5, 0.15), tilt = 0.3, color = GOLD })
	end
	return coins
end

local function decoPart(name: string, shape: Enum.PartType, size: Vector3, cf: CFrame, color: Color3): Part
	local p = Instance.new("Part")
	p.Name = name
	p.Shape = shape
	p.Size = size
	p.CFrame = cf
	p.Color = color
	p.Material = Enum.Material.Neon
	p.Anchored = true
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.CastShadow = false
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	return p
end

local function build(pos: Vector3, amount: number, look: string): Model
	local model = Instance.new("Model")
	model.Name = "CoinPile"
	model.ModelStreamingMode = Enum.ModelStreamingMode.Atomic

	for i, coin in layout(look) do
		local yaw = rng:NextNumber(0, 2 * math.pi)
		local tilt = coin.tilt + rng:NextNumber(-0.08, 0.08)
		local cf = CFrame.new(pos + coin.offset)
			* CFrame.Angles(0, yaw, 0)
			* CFrame.Angles(tilt, 0, 0)
			* CFrame.Angles(0, 0, math.rad(90))
		local p = decoPart("Coin" .. i, Enum.PartType.Cylinder, Vector3.new(0.2, 1.2, 1.2), cf, coin.color)
		p:SetAttribute("Coin", true)
		p.Parent = model
	end

	-- glow column (upright cylinder, centre 3 up) holding the light and the label
	local column = decoPart(
		"Column",
		Enum.PartType.Cylinder,
		Vector3.new(6, 2.4, 2.4),
		CFrame.new(pos + Vector3.new(0, 3, 0)) * CFrame.Angles(0, 0, math.rad(90)),
		GLOW
	)
	column.Transparency = 0.8
	column.Parent = model

	-- parent first: WorldPosition on an unparented Attachment is taken as local
	local centre = Instance.new("Attachment")
	centre.Name = "Centre"
	centre.Parent = column
	centre.WorldPosition = pos + Vector3.new(0, 0.5, 0)
	local light = Instance.new("PointLight")
	light.Color = GLOW
	light.Range = 10
	light.Brightness = 1.2
	light.Shadows = false
	light.Parent = centre

	local gui = Instance.new("BillboardGui")
	gui.Name = "Amount"
	gui.Size = UDim2.fromOffset(140, 44)
	gui.StudsOffsetWorldSpace = Vector3.new(0, 3.6, 0) -- above the column top
	gui.MaxDistance = 140
	gui.LightInfluence = 0
	gui.AlwaysOnTop = false
	gui.ResetOnSpawn = false
	local label = Instance.new("TextLabel")
	label.Size = UDim2.fromScale(1, 1)
	label.BackgroundTransparency = 1
	label.Font = Enum.Font.GothamBlack
	label.TextScaled = true
	label.Text = tostring(amount)
	label.TextColor3 = if look == "rich" then BRIGHT else GOLD
	label.TextStrokeColor3 = Color3.fromRGB(40, 26, 6)
	label.TextStrokeTransparency = 0.2
	label.Parent = gui
	gui.Parent = column

	model.PrimaryPart = column
	model:SetAttribute("Amount", amount)
	model:SetAttribute("BornAt", workspace:GetServerTimeNow())
	model:SetAttribute("Life", C.pileT)
	return model
end

---------------------------------------------------------------------------
-- Life cycle

local function remove(i: number)
	local pile = table.remove(piles, i)
	if pile then
		pile.taken = true
		pile.model:Destroy()
	end
end

DropPile.Event:Connect(function(pos: Vector3, amount: number, look: string)
	if typeof(pos) ~= "Vector3" or type(amount) ~= "number" or amount <= 0 then
		return
	end
	while #piles >= C.pileMax do
		remove(1) -- the oldest goes first
	end
	local model = build(pos, amount, look)
	model.Parent = folder
	table.insert(piles, { taken = false, model = model, pos = pos, amount = amount, bornAt = os.clock() })
end)

local function check()
	local now = os.clock()
	for i = #piles, 1, -1 do
		if Piles.expired(piles[i].bornAt, now, C.pileT) then
			remove(i)
		end
	end
	if #piles == 0 then
		return
	end

	for _, player in Players:GetPlayers() do
		local char = player.Character
		local hum = char and char:FindFirstChildOfClass("Humanoid")
		local root = char and char:FindFirstChild("HumanoidRootPart")
		if not hum or not root or not root:IsA("BasePart") then
			continue
		end
		local alive = hum.Health > 0
		local onFoot = hum.SeatPart == nil
		local rp = root.Position
		for i = #piles, 1, -1 do
			local pile = piles[i]
			local dy = math.abs(rp.Y - pile.pos.Y)
			local dist = if dy > MAX_DY
				then math.huge
				else Vector3.new(rp.X - pile.pos.X, 0, rp.Z - pile.pos.Z).Magnitude
			if Piles.claim(pile, alive, onFoot, dist, Balance.studs.pickR) then
				Coins.add(player, pile.amount, "loot")
				remove(i)
			end
		end
	end
end

task.spawn(function()
	while true do
		task.wait(CHECK_S)
		local ok, err = pcall(check)
		if not ok then
			warn("[Piles] " .. tostring(err))
		end
	end
end)
