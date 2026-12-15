--!strict
-- TownService (town hub note): the townsfolk, their prompts, the shop and potions. The client only asks;
-- every coin, item and heal is decided here.
local Players = game:GetService("Players")

local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Shared")
local TownLayout = require(Shared.Logic.TownLayout)
local Shop = require(Shared.Logic.Shop)
local Weapons = require(Shared.Logic.Weapons)
local RateLimit = require(Shared.Logic.RateLimit)
local RigBuilder = require(Shared.RigBuilder)
local NpcRig = require(Shared.Logic.NpcRig)
local Quests = require(Shared.Logic.Quests)
local Net = require(script.Parent.Net)
local Progress = require(script.Parent.Progress)
local Fighters = require(script.Parent.Fighters)

local Town = {}

local limits: { [Player]: any } = {}
local keepers: { [string]: Vector3 } = {} -- shop kind ("goods", "weapons") -> where its keeper stands

local MESSAGES = {
	unknown = "Mira doesn't sell that.",
	full = "You can't carry any more of that.",
	coins = "Not enough coins.",
	none = "You don't have one to sell.",
	far = "Walk up to Mira's stall to trade.",
	farForge = "Walk up to Garrick at the forge to trade.",
	owned = "You already own that weapon.",
	starter = "Garrick won't take your starting sword.",
	busy = "Finish your move first.",
	dead = "You can't do that right now.",
	cooldown = "Wait a moment before the next potion.",
	farQuest = "Walk up to them to talk about that.",
	locked = "They have something else for you first.",
	taken = "You're already on that one.",
	notReady = "That isn't finished yet.",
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

-- Common checks for a trade: alive, in the town and near the shopkeeper of `kind`.
local function canTrade(player: Player, kind: string): (boolean, string?)
	local root = rootOf(player)
	if not root then
		return false, "dead"
	end
	local p = (root :: BasePart).Position
	local s = keepers[kind]
	if not s or not TownLayout.contains(p.X, p.Z) or (Vector3.new(p.X, 0, p.Z) - Vector3.new(s.X, 0, s.Z)).Magnitude > TownLayout.SHOP_RANGE then
		return false, if kind == "weapons" then "farForge" else "far"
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
	local ok, why = canTrade(player, "goods")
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
		Net.ShopResult:FireClient(player, true, (if buying then "Bought " else "Sold ") .. item.name .. ".", if buying then "shop_buy" else "coin_pickup")
	else
		Net.ShopResult:FireClient(player, false, MESSAGES[why or "unknown"] or "That didn't work.")
	end
end

-- Garrick's Forge: buy or sell a weapon (weapons note). Equipping goes through Fighters.equip.
local function tradeWeapon(player: Player, id: any, buying: boolean)
	if not allowed(player) then
		return
	end
	local prof = Progress.profile(player)
	if not prof then
		return
	end
	local ok, why = canTrade(player, "weapons")
	if ok and not buying and Weapons.equipped(prof) == id then
		-- selling the weapon in hand swaps back to the sword, which needs the player idle
		ok, why = Fighters.equip(player, Weapons.DEFAULT)
	end
	if ok then
		if buying then
			ok, why = Weapons.buy(prof, id)
		else
			ok, why = Weapons.sell(prof, id)
		end
	end
	if ok then
		Progress.publish(player)
		Fighters.applyWeapon(player)
		local w = Weapons.LIST[id]
		Net.ShopResult:FireClient(
			player,
			true,
			if buying then "Bought the " .. w.name .. "." else "Sold the " .. w.name .. " for " .. w.sell .. " coins.",
			if buying then "shop_buy" else "coin_pickup"
		)
	else
		local msg = if why == "unknown" then "Garrick doesn't sell that." else MESSAGES[why or "unknown"]
		Net.ShopResult:FireClient(player, false, msg or "That didn't work.")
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
		Net.ShopResult:FireClient(player, true, "+" .. tostring(math.round(heal)) .. " health", "potion_drink")
	elseif why == "full" then
		Net.ShopResult:FireClient(player, false, "You're already at full health.")
	elseif why == "none" then
		Net.ShopResult:FireClient(player, false, "No potions left. Mira sells them in town.")
	else
		Net.ShopResult:FireClient(player, false, MESSAGES[why or "unknown"] or "That didn't work.")
	end
end

-- Takes a quest from, or hands one in to, the townsperson who gives it (world note, "Quests").
local function questAction(player: Player, action: any, id: any)
	if not allowed(player) then
		return
	end
	local q = Quests.get(id)
	local prof = Progress.profile(player)
	if not q or not prof or (action ~= "accept" and action ~= "turnIn") then
		return
	end
	local root = rootOf(player)
	local n = TownLayout.npc(q.giver)
	if not root or not n or (Vector3.new((root :: BasePart).Position.X - n.x, 0, (root :: BasePart).Position.Z - n.z)).Magnitude > 16 then
		Net.ShopResult:FireClient(player, false, MESSAGES.farQuest)
		return
	end
	if action == "accept" then
		local ok, why = Quests.accept(prof, q.id)
		if ok then
			Progress.publish(player)
			Net.ShopResult:FireClient(player, true, "New quest: " .. q.title .. ".", "ui_click")
		else
			Net.ShopResult:FireClient(player, false, MESSAGES[why or "unknown"] or "That didn't work.")
		end
		return
	end
	local ok, why, reward = false, nil :: string?, nil :: any
	Progress.change(player, function(p)
		ok, why, reward = Quests.turnIn(p, q.id, Shop.MAX_POTIONS)
	end)
	if ok and reward then
		local parts = { string.format("+%d coins", reward.coins), string.format("+%d EXP", reward.exp) }
		if reward.potions then
			table.insert(parts, string.format("+%d potions", reward.potions))
		end
		Net.ShopResult:FireClient(player, true, q.title .. " done! " .. table.concat(parts, ", "), "shop_buy")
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
		local model = RigBuilder.npc(n.id, n.name, n.title, NpcRig.build(n.look), at, n.look.build)
		model:SetAttribute("Idle", n.idle)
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
			keepers[n.shop] = feet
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
	Net.WeaponBuy.OnServerEvent:Connect(function(player, id)
		tradeWeapon(player, id, true)
	end)
	Net.WeaponSell.OnServerEvent:Connect(function(player, id)
		tradeWeapon(player, id, false)
	end)
	Net.QuestAction.OnServerEvent:Connect(questAction)
	Players.PlayerRemoving:Connect(function(p)
		limits[p] = nil
	end)
end

return Town
