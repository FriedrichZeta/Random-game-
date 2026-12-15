--!strict
-- EXP, levels and coins (design spec 3; look notes 4.6). SaveService loads each player's profile and hands it
-- over with Progress.setProfile; until then the player has no profile, so nothing they do is counted or traded.
local Players = game:GetService("Players")

local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Shared")
local Progression = require(Shared.Logic.Progression)
local Shop = require(Shared.Logic.Shop)
local Skills = require(Shared.Logic.Skills)
local Weapons = require(Shared.Logic.Weapons)
local Quests = require(Shared.Logic.Quests)
local Net = require(script.Parent.Net)

local Progress = {}

local profiles: { [Player]: any } = {}

local function publish(player: Player)
	local prof = profiles[player] or Progression.newProfile() -- the defaults while the save loads
	local level, into, need = Progression.progress(prof.exp)
	player:SetAttribute("Level", level)
	player:SetAttribute("Exp", prof.exp)
	player:SetAttribute("ExpInto", into)
	player:SetAttribute("ExpNeed", need or 0)
	player:SetAttribute("Coins", prof.coins)
	player:SetAttribute("Potions", prof.potions)
	player:SetAttribute("Weapon", prof.gear.weapon or "")
	player:SetAttribute("Armour", prof.gear.armour or "")
	player:SetAttribute("EquippedWeapon", Weapons.equipped(prof))
	player:SetAttribute("OwnedWeapons", Weapons.encode(prof))
	player:SetAttribute("Quests", Quests.encode(prof))
	local stats = player:FindFirstChild("leaderstats")
	if stats then
		(stats:FindFirstChild("Level") :: IntValue).Value = level;
		(stats:FindFirstChild("Coins") :: IntValue).Value = prof.coins
	end
end

-- The loaded profile, from SaveService: shown, healed to the new max health.
function Progress.setProfile(player: Player, prof: any)
	profiles[player] = prof
	publish(player)
	Progress.applyHealth(player, true)
end

-- Drops a player's profile (SaveService, once their last save is written).
function Progress.forget(player: Player)
	profiles[player] = nil
end

-- The live profile (the shop changes it, then calls publish). Nil until the save has loaded.
function Progress.profile(player: Player): any?
	return profiles[player]
end

function Progress.publish(player: Player)
	publish(player)
end

-- Damage of combo hit `hit` for this player: the equipped weapon's hit, the level and the Honed Blade.
function Progress.damage(player: Player, hit: number): number
	local prof = profiles[player]
	local mul = Progression.damageMultiplier(Progress.level(player))
	if not prof then
		return Weapons.damage(Weapons.DEFAULT, hit, mul)
	end
	return Weapons.damage(Weapons.equipped(prof), hit, mul, Shop.damageBonus(prof))
end

-- The equipped weapon's id (the sword before the profile exists).
function Progress.weapon(player: Player): string
	local prof = profiles[player]
	return if prof then Weapons.equipped(prof) else Weapons.DEFAULT
end

-- Damage of a skill for this player: the level's base hit, the skill's multiplier and the Honed Blade.
function Progress.skillDamage(player: Player, skill: Skills.Skill): number
	local prof = profiles[player]
	return Skills.damage(skill, Progression.damage(Progress.level(player), 1), if prof then Shop.damageBonus(prof) else 1)
end

function Progress.class(player: Player): string
	local prof = profiles[player]
	return if prof and prof.class then prof.class else Skills.DEFAULT_CLASS
end

function Progress.level(player: Player): number
	local prof = profiles[player]
	return if prof then Progression.levelForExp(prof.exp) else 1
end

-- Max health from the level, written on the character's Humanoid. heal: fill it up.
function Progress.applyHealth(player: Player, heal: boolean)
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	if not hum then
		return
	end
	local prof = profiles[player]
	local max = Progression.maxHealth(Progress.level(player)) + (if prof then Shop.healthBonus(prof) else 0)
	local gain = max - hum.MaxHealth
	hum.MaxHealth = max
	if heal or hum.Health > max then
		hum.Health = max -- a fresh life, or the armour was just sold
	elseif gain > 0 and hum.Health > 0 then
		hum.Health = math.min(max, hum.Health + gain)
	end
end

-- Shows the profile after a change that may have added EXP since `before` (the level then): a level up heals
-- the gain and is announced.
local function afterGain(player: Player, prof: any, before: number, position: Vector3)
	local after = Progression.levelForExp(prof.exp)
	publish(player)
	if after > before then
		Progress.applyHealth(player, false)
		local char = player.Character
		local root = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
		Net.LevelUp:FireAllClients(player.UserId, after, if root then root.Position else position)
	end
end

-- Adds coins, EXP and potions (a quest's reward or a pickup), changed by `apply(prof)`. Returns false with no profile.
function Progress.change(player: Player, apply: (any) -> ()): boolean
	local prof = profiles[player]
	if not prof or not player.Parent then
		return false
	end
	local before = Progression.levelForExp(prof.exp)
	apply(prof)
	local char = player.Character
	local root = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
	afterGain(player, prof, before, if root then root.Position else Vector3.zero)
	return true
end

-- A kill: every earner gets the full reward (look notes 4.3; earners dealt at least 20%), and it counts for
-- their quests.
function Progress.award(earners: { Player }, kind: string, position: Vector3)
	local reward = Progression.reward(kind)
	if not reward then
		return
	end
	local ids = {}
	for _, player in earners do
		local prof = profiles[player]
		if prof and player.Parent then
			local before = Progression.levelForExp(prof.exp)
			prof.exp += reward.exp
			prof.coins += reward.coins
			local moved = Quests.onKill(prof, kind)
			afterGain(player, prof, before, position)
			table.insert(ids, player.UserId)
			for _, q in moved do
				local n = prof.quests[q.id].count
				local msg = string.format("%s: %d/%d", q.title, n, q.goal)
				if n >= q.goal then
					msg ..= ". Done! Go back to " .. q.giver .. "."
				end
				Net.ShopResult:FireClient(player, true, msg, if n >= q.goal then "shop_buy" else nil)
			end
		end
	end
	if #ids > 0 then
		Net.CoinDrop:FireAllClients(position, reward.coins, ids)
	end
end

function Progress.init()
	local function added(player: Player)
		local stats = Instance.new("Folder")
		stats.Name = "leaderstats"
		local lv = Instance.new("IntValue")
		lv.Name = "Level"
		lv.Parent = stats
		local coins = Instance.new("IntValue")
		coins.Name = "Coins"
		coins.Parent = stats
		stats.Parent = player
		publish(player)
	end
	Players.PlayerAdded:Connect(added)
	for _, p in Players:GetPlayers() do
		task.spawn(added, p)
	end
end

return Progress
