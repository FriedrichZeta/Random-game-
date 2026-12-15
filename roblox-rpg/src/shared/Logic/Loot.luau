--!strict
-- Loot dropped by enemies (docs/superpowers/specs/2026-12-15-rpg-world-and-content.md, "Loot"). Pure: the
-- server rolls with its own random numbers and spawns the pickups. A drop is { item = "potion" | "pouch" |
-- "weapon", coins = n? }.
local Loot = {}

Loot.LIFETIME = 45 -- seconds a pickup stays on the ground
Loot.RANGE = 5 -- studs to walk within to take it
Loot.WEAPON_COINS = 150 -- the boss's weapon drop when you own every weapon

-- per kind: the chance of a potion, of a coin pouch and the pouch's coins; the boss always drops more
Loot.TABLE = {
	Grunt = { potion = 0.06, pouch = 0.15, coins = { 3, 6 } },
	Archer = { potion = 0.08, pouch = 0.15, coins = { 3, 6 } },
	Bandit = { potion = 0.12, pouch = 0.35, coins = { 5, 12 } },
	Hunter = { potion = 0.15, pouch = 0.35, coins = { 6, 14 } },
	Brute = { potion = 0.30, pouch = 0.65, coins = { 12, 26 } },
	Warden = { potion = 1, potions = 2, pouch = 1, coins = { 80, 120 }, weapon = true },
}

-- The drops for one kill of `kind`. `rand()` gives numbers in [0, 1).
function Loot.roll(kind: string, rand: () -> number): { any }
	local t = Loot.TABLE[kind]
	local out = {}
	if not t then
		return out
	end
	if rand() < t.potion then
		for _ = 1, t.potions or 1 do
			table.insert(out, { item = "potion" })
		end
	end
	if rand() < t.pouch then
		local lo, hi = t.coins[1], t.coins[2]
		table.insert(out, { item = "pouch", coins = lo + math.floor(rand() * (hi - lo + 1)) })
	end
	if t.weapon then
		table.insert(out, { item = "weapon" })
	end
	return out
end

-- The weapon the boss gives you: the first in shop order you don't own yet, or nil (you get coins instead).
function Loot.weaponFor(owned: { [string]: boolean }, order: { string }): string?
	for _, id in order do
		if not owned[id] then
			return id
		end
	end
	return nil
end

return Loot
