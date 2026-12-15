--!strict
-- Loot on the ground (world note, "Loot"): what an enemy drops lies where it fell for Loot.LIFETIME seconds,
-- glowing, and goes to the first of its earners to walk up to it. The server makes the pickups (one Model
-- each, a few parts) and decides who gets what.
local Players = game:GetService("Players")

local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Shared")
local Loot = require(Shared.Logic.Loot)
local Shop = require(Shared.Logic.Shop)
local Weapons = require(Shared.Logic.Weapons)
local Net = require(script.Parent.Net)
local Progress = require(script.Parent.Progress)

local LootService = {}

local folder = Instance.new("Folder")
folder.Name = "Loot"
folder.Parent = workspace

type Drop = { item: string, coins: number?, model: Model, pos: Vector3, owners: { [Player]: boolean }, ends: number }
local drops: { Drop } = {}

local LOOKS = {
	potion = { color = Color3.fromRGB(220, 60, 70), glow = Color3.fromRGB(255, 120, 120), label = "Potion" },
	pouch = { color = Color3.fromRGB(120, 86, 52), glow = Color3.fromRGB(255, 210, 90), label = "Coins" },
	weapon = { color = Color3.fromRGB(200, 160, 70), glow = Color3.fromRGB(255, 220, 120), label = "Warden's Hoard" },
}

local function part(model: Model, name: string, shape: Enum.PartType, size: Vector3, cf: CFrame, color: Color3, mat: Enum.Material): Part
	local p = Instance.new("Part")
	p.Name = name
	p.Shape = shape
	p.Size = size
	p.CFrame = cf
	p.Color = color
	p.Material = mat
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
	p.Parent = model
	return p
end

local function makeModel(item: string, at: Vector3): Model
	local look = LOOKS[item]
	local m = Instance.new("Model")
	m.Name = "Loot_" .. item
	local base = CFrame.new(at + Vector3.new(0, 0.9, 0))
	local body
	if item == "potion" then
		body = part(m, "Flask", Enum.PartType.Ball, Vector3.new(1.1, 1.1, 1.1), base, look.color, Enum.Material.Glass)
		body.Transparency = 0.15
		part(m, "Neck", Enum.PartType.Cylinder, Vector3.new(0.5, 0.4, 0.4), base * CFrame.new(0, 0.7, 0) * CFrame.Angles(0, 0, math.rad(90)), Color3.fromRGB(200, 200, 210), Enum.Material.Glass)
		part(m, "Cork", Enum.PartType.Block, Vector3.new(0.3, 0.25, 0.3), base * CFrame.new(0, 1.0, 0), Color3.fromRGB(140, 100, 60), Enum.Material.Wood)
	elseif item == "pouch" then
		body = part(m, "Pouch", Enum.PartType.Ball, Vector3.new(1.3, 1.1, 1.3), base, look.color, Enum.Material.Fabric)
		part(m, "Tie", Enum.PartType.Cylinder, Vector3.new(0.2, 0.7, 0.7), base * CFrame.new(0, 0.5, 0) * CFrame.Angles(0, 0, math.rad(90)), Color3.fromRGB(220, 180, 70), Enum.Material.Metal)
	else
		body = part(m, "Chest", Enum.PartType.Block, Vector3.new(2.2, 1.4, 1.5), base, Color3.fromRGB(110, 76, 46), Enum.Material.WoodPlanks)
		part(m, "Band", Enum.PartType.Block, Vector3.new(2.3, 0.25, 1.6), base * CFrame.new(0, 0.2, 0), look.color, Enum.Material.Metal)
		part(m, "Lock", Enum.PartType.Block, Vector3.new(0.35, 0.45, 0.15), base * CFrame.new(0, 0.1, -0.8), look.color, Enum.Material.Metal)
	end
	m.PrimaryPart = body
	local light = Instance.new("PointLight")
	light.Color = look.glow
	light.Range = 8
	light.Brightness = 1.2
	light.Parent = body
	local sparkle = Instance.new("ParticleEmitter")
	sparkle.Rate = 6
	sparkle.Lifetime = NumberRange.new(0.6, 1)
	sparkle.Speed = NumberRange.new(1.5, 3)
	sparkle.Size = NumberSequence.new(0.25, 0)
	sparkle.Color = ColorSequence.new(look.glow)
	sparkle.LightEmission = 1
	sparkle.EmissionDirection = Enum.NormalId.Top
	sparkle.Parent = body
	local bb = Instance.new("BillboardGui")
	bb.Size = UDim2.fromOffset(140, 26)
	bb.StudsOffset = Vector3.new(0, 1.8, 0)
	bb.AlwaysOnTop = true
	bb.MaxDistance = 50
	local l = Instance.new("TextLabel")
	l.BackgroundTransparency = 1
	l.Size = UDim2.fromScale(1, 1)
	l.Font = Enum.Font.GothamBold
	l.TextSize = 16
	l.TextColor3 = look.glow
	l.TextStrokeTransparency = 0.4
	l.Text = look.label
	l.Parent = bb
	bb.Parent = body
	return m
end

-- Drops `list` (Loot.roll) around `at`, for `earners` to pick up.
function LootService.drop(at: Vector3, list: { any }, earners: { Player })
	if #list == 0 or #earners == 0 then
		return
	end
	local owners = {}
	for _, p in earners do
		owners[p] = true
	end
	for i, d in list do
		local a = i * 2.4
		local pos = at + Vector3.new(math.cos(a) * 2.2, 0, math.sin(a) * 2.2)
		local m = makeModel(d.item, pos)
		m.Parent = folder
		table.insert(drops, { item = d.item, coins = d.coins, model = m, pos = pos, owners = owners, ends = os.clock() + Loot.LIFETIME })
	end
end

-- Gives one pickup to `player`. Returns the message to show, or nil if they can't take it now (a full potion bag).
local function give(player: Player, d: Drop): string?
	local msg: string? = nil
	Progress.change(player, function(prof)
		if d.item == "potion" then
			if (prof.potions or 0) < Shop.MAX_POTIONS then
				prof.potions = (prof.potions or 0) + 1
				msg = "Picked up a Health Potion."
			end
		elseif d.item == "pouch" then
			prof.coins += d.coins or 0
			msg = string.format("Picked up %d coins.", d.coins or 0)
		else
			local id = Loot.weaponFor(prof.weapons or {}, Weapons.ORDER)
			if id then
				prof.weapons[id] = true
				msg = "The Warden's hoard: the " .. Weapons.LIST[id].name .. "! Equip it from your weapons."
			else
				prof.coins += Loot.WEAPON_COINS
				msg = string.format("The Warden's hoard: %d coins.", Loot.WEAPON_COINS)
			end
		end
	end)
	return msg
end

local function step()
	local t = os.clock()
	for i = #drops, 1, -1 do
		local d = drops[i]
		local taken = false
		if t < d.ends then
			for player in d.owners do
				local char = player.Parent and player.Character
				local hum = char and char:FindFirstChildOfClass("Humanoid")
				local root = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
				if root and hum and hum.Health > 0 and (root.Position - d.pos).Magnitude <= Loot.RANGE then
					local msg = give(player, d)
					if msg then
						Net.ShopResult:FireClient(player, true, msg, if d.item == "potion" then "potion_drink" else "coin_pickup")
						taken = true
						break
					end
				end
			end
		end
		if taken or t >= d.ends then
			d.model:Destroy()
			table.remove(drops, i)
		end
	end
end

function LootService.init()
	task.spawn(function()
		while true do
			task.wait(0.2)
			step()
		end
	end)
	Players.PlayerRemoving:Connect(function(p)
		for _, d in drops do
			d.owners[p] = nil
		end
	end)
end

return LootService
