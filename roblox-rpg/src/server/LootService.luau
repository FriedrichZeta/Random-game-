--!strict
-- Loot on the ground (world note, "Loot"): what an enemy drops lies where it fell for Loot.LIFETIME seconds,
-- glowing, and goes to the first of its earners to walk up to it. The server makes the pickups (one Model
-- each, a few parts) and decides who gets what.
local Players = game:GetService("Players")

local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Shared")
local Loot = require(Shared.Logic.Loot)
local Shop = require(Shared.Logic.Shop)
local Weapons = require(Shared.Logic.Weapons)
local Palette = require(Shared.Logic.Palette)
local Net = require(script.Parent.Net)
local Progress = require(script.Parent.Progress)

local LootService = {}

local folder = Instance.new("Folder")
folder.Name = "Loot"
folder.Parent = workspace

type Drop = { item: string, coins: number?, model: Model, pos: Vector3, owners: { [Player]: boolean }, ends: number }
local drops: { Drop } = {}

local function rgb(name: string): Color3
	local c = Palette.C[name]
	return Color3.fromRGB(c[1], c[2], c[3])
end

-- low-poly pickups (style guide 2.15): palette colours, SmoothPlastic and Neon, no PointLight (the sparkle
-- and the Neon part carry the glow)
local LOOKS = {
	potion = { glow = rgb("CLOTH_RED"), label = "Potion" },
	pouch = { glow = rgb("GOLD"), label = "Coins" },
	weapon = { glow = rgb("GOLD"), label = "Warden's Hoard" },
}
local GEM = CFrame.Angles(math.rad(54.74), math.rad(45), 0) -- a cube on its corner (Shapes.GEM)

local function part(model: Model, name: string, size: Vector3, cf: CFrame, color: string, neon: boolean?): Part
	local p = Instance.new("Part")
	p.Name = name
	p.Size = size
	p.CFrame = cf
	p.Color = rgb(color)
	p.Material = if neon then Enum.Material.Neon else Enum.Material.SmoothPlastic
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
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
		body = part(m, "Flask", Vector3.new(1, 1, 1), base * GEM, "CLOTH_RED")
		part(m, "Neck", Vector3.new(0.4, 0.4, 0.4), base * CFrame.new(0, 0.85, 0), "CLOTH_CREAM")
	elseif item == "pouch" then
		body = part(m, "Pouch", Vector3.new(1.3, 1.1, 1.3), base * CFrame.Angles(math.rad(10), math.rad(30), math.rad(8)), "WOOD")
		part(m, "Tie", Vector3.new(1.0, 0.2, 1.0), base * CFrame.new(0, 0.5, 0), "GOLD", true)
	else
		body = part(m, "Chest", Vector3.new(2.2, 1.4, 1.5), base, "WOOD_LIGHT")
		part(m, "Band", Vector3.new(2.3, 0.25, 1.6), base * CFrame.new(0, 0.2, 0), "GOLD", true)
	end
	m.PrimaryPart = body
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
	l.Font = Enum.Font.FredokaOne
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
