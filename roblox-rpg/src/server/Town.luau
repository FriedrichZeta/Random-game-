--!strict
-- TownService (town hub note): the townsfolk, their prompts, the shop and potions. The client only asks;
-- every coin, item and heal is decided here.
local Players = game:GetService("Players")

local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Shared")
local TownLayout = require(Shared.Logic.TownLayout)
local Shop = require(Shared.Logic.Shop)
local RateLimit = require(Shared.Logic.RateLimit)
local RigBuilder = require(Shared.RigBuilder)
local Net = require(script.Parent.Net)
local Progress = require(script.Parent.Progress)

local Town = {}

local limits: { [Player]: any } = {}
local shopkeeper: Vector3? = nil

local MESSAGES = {
	unknown = "Mira doesn't sell that.",
	full = "You can't carry any more of that.",
	coins = "Not enough coins.",
	none = "You don't have one to sell.",
	far = "Walk up to Mira's stall to trade.",
	dead = "You can't do that right now.",
	cooldown = "Wait a moment before the next potion.",
}

local function now(): number
	return workspace:GetServerTimeNow()
end

local function rootOf(player: Player): (BasePart?, Humanoid?)
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	local root = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not hum or not root or hum.Health <= 0 then
		return nil, nil
	end
	return root, hum
end

local function allowed(player: Player): boolean
	local l = limits[player]
	if not l then
		l = RateLimit.new(5)
		limits[player] = l
	end
	return RateLimit.allow(l, now())
end

-- Common checks for a trade: rate, alive, in the town and near Mira.
local function canTrade(player: Player): (boolean, string?)
	local root = rootOf(player)
	if not root then
		return false, "dead"
	end
	local p = (root :: BasePart).Position
	local s = shopkeeper
	if not s or not TownLayout.contains(p.X, p.Z) or (Vector3.new(p.X, 0, p.Z) - Vector3.new(s.X, 0, s.Z)).Magnitude > TownLayout.SHOP_RANGE then
		return false, "far"
	end
	return true, nil
end

local function trade(player: Player, id: any, buying: boolean)
	if not allowed(player) then
		return
	end
	local prof = Progress.profile(player)
	if not prof then
		return
	end
	local ok, why = canTrade(player)
	if ok then
		if buying then
			ok, why = Shop.buy(prof, id)
		else
			ok, why = Shop.sell(prof, id)
		end
	end
	if ok then
		Progress.publish(player)
		Progress.applyHealth(player, false) -- the armour changes max health
		local item = Shop.ITEMS[id]
		Net.ShopResult:FireClient(player, true, (if buying then "Bought " else "Sold ") .. item.name .. ".")
	else
		Net.ShopResult:FireClient(player, false, MESSAGES[why or "unknown"] or "That didn't work.")
	end
end

local function drink(player: Player)
	if not allowed(player) then
		return
	end
	local prof = Progress.profile(player)
	local _, hum = rootOf(player)
	if not prof or not hum then
		return
	end
	local h = hum :: Humanoid
	local ok, why, heal = Shop.drink(prof, now(), h.Health, h.MaxHealth)
	if ok then
		h.Health = math.min(h.MaxHealth, h.Health + heal)
		Progress.publish(player)
		Net.ShopResult:FireClient(player, true, "+" .. tostring(math.round(heal)) .. " health")
	elseif why == "full" then
		Net.ShopResult:FireClient(player, false, "You're already at full health.")
	elseif why == "none" then
		Net.ShopResult:FireClient(player, false, "No potions left. Mira sells them in town.")
	else
		Net.ShopResult:FireClient(player, false, MESSAGES[why or "unknown"] or "That didn't work.")
	end
end

function Town.init()
	local townFolder = workspace:WaitForChild("Town")
	local npcFolder = Instance.new("Folder")
	npcFolder.Name = "Npcs"
	for _, n in TownLayout.NPCS do
		local feet = Vector3.new(n.x, 0, n.z)
		local at = CFrame.lookAt(feet, feet + Vector3.new(n.face[1], 0, n.face[2]))
		local model = RigBuilder.npc(n.id, TownLayout.npcParts(n), TownLayout.NPC_ROOT, TownLayout.WAIST_Y, TownLayout.NECK_Y, at)
		model:SetAttribute("NpcId", n.id)
		local prompt = Instance.new("ProximityPrompt")
		prompt.Name = "Prompt"
		prompt.ActionText = n.prompt
		prompt.ObjectText = n.name
		prompt.KeyboardKeyCode = Enum.KeyCode.E
		prompt.HoldDuration = 0
		prompt.MaxActivationDistance = 10
		prompt.RequiresLineOfSight = false
		prompt.Parent = model.PrimaryPart
		model.Parent = npcFolder
		if n.shop then
			shopkeeper = feet
		end
	end
	npcFolder.Parent = townFolder
	Net.ShopBuy.OnServerEvent:Connect(function(player, id)
		trade(player, id, true)
	end)
	Net.ShopSell.OnServerEvent:Connect(function(player, id)
		trade(player, id, false)
	end)
	Net.Drink.OnServerEvent:Connect(drink)
	Players.PlayerRemoving:Connect(function(p)
		limits[p] = nil
	end)
end

return Town
