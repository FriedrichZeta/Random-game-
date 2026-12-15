--!strict
-- The town shop and potions (town hub note, "Shop"). Pure: the server calls it with a player's profile
-- (Progression.newProfile) and publishes the result.

local Shop = {}

Shop.MAX_POTIONS = 5
Shop.POTION_HEAL = 50
Shop.POTION_COOLDOWN = 8

export type Item = { name: string, price: number, sell: number, slot: string, text: string }

Shop.ITEMS = {
	Potion = { name = "Health Potion", price = 15, sell = 7, slot = "potions", text = "Heals 50. Carry up to 5." },
	HonedBlade = { name = "Honed Blade", price = 60, sell = 30, slot = "weapon", text = "+15% damage with any weapon." },
	PaddedArmour = { name = "Padded Armour", price = 80, sell = 40, slot = "armour", text = "+25 max health." },
} :: { [string]: Item }

Shop.ORDER = { "Potion", "HonedBlade", "PaddedArmour" }

local function item(id: any): Item?
	if type(id) ~= "string" then
		return nil
	end
	return Shop.ITEMS[id]
end

-- How many of `id` the profile holds (0 or 1 for gear).
function Shop.count(p: any, id: string): number
	local it = Shop.ITEMS[id]
	if not it then
		return 0
	end
	if it.slot == "potions" then
		return p.potions or 0
	end
	return if p.gear[it.slot] == id then 1 else 0
end

-- Buys one. Returns ok and, when not ok, why: "unknown", "full" or "coins".
function Shop.buy(p: any, id: any): (boolean, string?)
	local it = item(id)
	if not it then
		return false, "unknown"
	end
	if it.slot == "potions" then
		if (p.potions or 0) >= Shop.MAX_POTIONS then
			return false, "full"
		end
	elseif p.gear[it.slot] ~= nil then
		return false, "full"
	end
	if p.coins < it.price then
		return false, "coins"
	end
	p.coins -= it.price
	if it.slot == "potions" then
		p.potions = (p.potions or 0) + 1
	else
		p.gear[it.slot] = id
	end
	return true, nil
end

-- Sells one back. Returns ok and, when not ok, why: "unknown" or "none".
function Shop.sell(p: any, id: any): (boolean, string?)
	local it = item(id)
	if not it then
		return false, "unknown"
	end
	if Shop.count(p, id) <= 0 then
		return false, "none"
	end
	if it.slot == "potions" then
		p.potions -= 1
	else
		p.gear[it.slot] = nil
	end
	p.coins += it.sell
	return true, nil
end

function Shop.damageBonus(p: any): number
	return if p.gear.weapon == "HonedBlade" then 1.15 else 1
end

function Shop.healthBonus(p: any): number
	return if p.gear.armour == "PaddedArmour" then 25 else 0
end

-- Drinks a potion at time `now`. Returns ok, why ("none", "cooldown", "full", "dead") and the heal.
function Shop.drink(p: any, now: number, health: number, maxHealth: number): (boolean, string?, number)
	if (p.potions or 0) <= 0 then
		return false, "none", 0
	end
	if health <= 0 then
		return false, "dead", 0
	end
	if health >= maxHealth then
		return false, "full", 0
	end
	if now - (p.lastPotion or -math.huge) < Shop.POTION_COOLDOWN then
		return false, "cooldown", 0
	end
	p.potions -= 1
	p.lastPotion = now
	return true, nil, math.min(Shop.POTION_HEAL, maxHealth - health)
end

return Shop
