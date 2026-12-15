--!strict
-- EXP curve, stats and rewards (look notes 4.3 and 4.6). Pure: no Roblox APIs.

local Progression = {}

Progression.MAX_LEVEL = 10
Progression.BASE_DAMAGE = 10
Progression.HIT_MULTIPLIER = { 1.0, 1.0, 1.6 }
Progression.SHARE = 0.2 -- dealt at least 20% of the enemy's health to earn EXP

local EXP_TO_NEXT = { 30, 50, 80, 120, 170, 230, 300, 380, 470 }

local CUMULATIVE = { 0 }
for i, need in EXP_TO_NEXT do
	CUMULATIVE[i + 1] = CUMULATIVE[i] + need
end

local REWARDS = {
	Grunt = { exp = 12, coins = 3 },
	Archer = { exp = 18, coins = 5 },
	Bandit = { exp = 24, coins = 6 },
	Hunter = { exp = 30, coins = 8 },
	Brute = { exp = 55, coins = 14 },
	Warden = { exp = 320, coins = 120 },
}

local function clampLevel(level: number): number
	return math.clamp(math.floor(level), 1, Progression.MAX_LEVEL)
end

-- EXP needed to go from `level` to the next one; nil at the top level.
function Progression.expToNext(level: number): number?
	return EXP_TO_NEXT[clampLevel(level)]
end

-- Total EXP at which `level` is reached.
function Progression.cumulativeExp(level: number): number
	return CUMULATIVE[clampLevel(level)]
end

function Progression.levelForExp(exp: number): number
	local level = 1
	for l = 2, Progression.MAX_LEVEL do
		if exp >= CUMULATIVE[l] then
			level = l
		end
	end
	return level
end

-- level, EXP into that level, EXP the level needs (nil at the top).
function Progression.progress(exp: number): (number, number, number?)
	local level = Progression.levelForExp(exp)
	if level >= Progression.MAX_LEVEL then
		return level, 0, nil
	end
	return level, math.max(0, exp - CUMULATIVE[level]), EXP_TO_NEXT[level]
end

function Progression.maxHealth(level: number): number
	return 100 + 12 * (clampLevel(level) - 1)
end

function Progression.damageMultiplier(level: number): number
	return 1 + 0.08 * (clampLevel(level) - 1)
end

-- Damage of combo hit `hit` (1..3) at `level`: round(10 x level multiplier x hit multiplier).
function Progression.damage(level: number, hit: number): number
	local hitMul = Progression.HIT_MULTIPLIER[hit] or 1
	return math.round(Progression.BASE_DAMAGE * Progression.damageMultiplier(level) * hitMul)
end

function Progression.reward(kind: string): { exp: number, coins: number }?
	return REWARDS[kind]
end

-- Keys of `damageBy` (player -> damage dealt) that earn EXP for an enemy of `maxHealth`.
function Progression.earners<K>(damageBy: { [K]: number }, maxHealth: number): { K }
	local out = {}
	local need = Progression.SHARE * maxHealth - 1e-9
	for who, dealt in damageBy do
		if dealt >= need then
			table.insert(out, who)
		end
	end
	return out
end

-- The player's saved data. `gear` keeps the slots the next slice fills.
function Progression.newProfile()
	return {
		exp = 0,
		coins = 0,
		gear = { weapon = nil :: string?, armour = nil :: string? },
		potions = 0,
		lastPotion = -math.huge,
		class = "Sword", -- picks the skill loadout (Skills.LOADOUTS)
		weapons = { Sword = true } :: { [string]: boolean }, -- owned weapons (Weapons.LIST)
		equipped = "Sword",
		quests = {} :: { [string]: { state: string, count: number } }, -- Quests.luau
	}
end

return Progression
