--!strict
-- Weapons sold at Garrick's Forge (docs/superpowers/specs/2026-12-15-rpg-weapons.md). Config plus pure rules:
-- no Roblox APIs. To add a weapon: one entry in LIST, its id in ORDER and three clips in AnimData
-- (<clip>1..3). The sword's hits are a copy of CombatLogic.HITS (Weapons.spec keeps them equal), because
-- logic modules don't require each other.

local Weapons = {}

Weapons.DEFAULT = "Sword"
Weapons.ORDER = { "Sword", "Dagger", "Axe" }
Weapons.MAX_PARTS = 40

local Y90 = { 0, 90, 0 } -- a Cylinder's length along Z
local NONE = { 0, 0, 0 }
local STEEL = { 196, 200, 206 }
local DARK_STEEL = { 150, 154, 160 }
local GOLD = { 196, 156, 60 }
local LEATHER = { 30, 22, 16 }

local function P(name: string, shape: string, size: { number }, offset: { number }, rot: { number }?, color: { number }, material: string)
	return { name = name, shape = shape, size = size, offset = offset, rot = rot or NONE, color = color, material = material }
end

-- One hit of a three-hit chain, in CombatLogic.Hit's shape.
local function H(mult, range, halfAngle, duration, activeStart, activeEnd, cancel, window, knockback, knockTime, reaction, reactionTime, hitStop)
	return {
		mult = mult,
		range = range,
		halfAngle = halfAngle,
		duration = duration,
		activeStart = activeStart,
		activeEnd = activeEnd,
		cancel = cancel,
		window = window,
		knockback = knockback,
		knockTime = knockTime,
		reaction = reaction,
		reactionTime = reactionTime,
		hitStop = hitStop,
	}
end

export type Weapon = {
	id: string,
	name: string,
	price: number,
	sell: number,
	text: string,
	clip: string, -- the clips are clip .. 1, 2, 3
	hits: { any },
	-- the model, in the handle frame (blade along -Z); parts = nil means RigData.Kit.sword
	parts: { any }?,
	grip: { number }?,
	trailBase: { number }?,
	trailTip: { number }?,
}

Weapons.LIST = {
	Sword = {
		id = "Sword",
		name = "Iron Sword",
		price = 0,
		sell = 0,
		text = "Balanced. Your starting blade.",
		clip = "Attack",
		hits = {
			H(1.0, 7.0, 50, 0.40, 0.10, 0.20, 0.30, 0.30, 2.0, 0.15, "Flinch", 0.18, 0.06),
			H(1.0, 7.0, 50, 0.40, 0.10, 0.20, 0.30, 0.30, 2.0, 0.15, "Flinch", 0.18, 0.06),
			H(1.6, 8.0, 60, 0.60, 0.20, 0.32, nil, 0, 5.0, 0.25, "Stagger", 0.50, 0.10),
		},
	},
	Dagger = {
		id = "Dagger",
		name = "Dagger",
		price = 45,
		sell = 22,
		text = "Very fast, light hits, short reach.",
		clip = "DaggerAttack",
		hits = {
			H(0.65, 5.5, 40, 0.26, 0.06, 0.13, 0.18, 0.25, 1.0, 0.10, "Flinch", 0.14, 0.04),
			H(0.65, 5.5, 40, 0.26, 0.06, 0.13, 0.18, 0.25, 1.0, 0.10, "Flinch", 0.14, 0.04),
			H(1.1, 6.0, 45, 0.40, 0.12, 0.20, nil, 0, 3.0, 0.18, "Stagger", 0.35, 0.07),
		},
		grip = { 0, 0, 0.1 },
		parts = {
			P("Handle", "Cyl", { 0.50, 0.26, 0.26 }, { 0, 0, 0 }, Y90, { 58, 38, 26 }, "Fabric"),
			P("WrapA", "Cyl", { 0.10, 0.30, 0.30 }, { 0, 0, -0.12 }, Y90, LEATHER, "Fabric"),
			P("WrapB", "Cyl", { 0.10, 0.30, 0.30 }, { 0, 0, 0.12 }, Y90, LEATHER, "Fabric"),
			P("Pommel", "Ball", { 0.34, 0.34, 0.34 }, { 0, 0, 0.36 }, nil, DARK_STEEL, "Metal"),
			P("Guard", "Box", { 0.62, 0.14, 0.16 }, { 0, 0, -0.32 }, nil, GOLD, "Metal"),
			P("Blade", "Box", { 0.30, 0.07, 1.20 }, { 0, 0, -0.98 }, nil, STEEL, "Metal"),
			P("Fuller", "Box", { 0.06, 0.08, 0.90 }, { 0, 0, -0.92 }, nil, DARK_STEEL, "Metal"),
			P("Tip", "Box", { 0.21, 0.07, 0.21 }, { 0, 0, -1.58 }, { 0, 45, 0 }, STEEL, "Metal"),
			P("Gem", "Ball", { 0.14, 0.14, 0.14 }, { 0, 0.08, -0.32 }, nil, { 160, 40, 46 }, "Glass"),
		},
		trailBase = { 0, 0, -0.45 },
		trailTip = { 0, 0, -1.7 },
	},
	Axe = {
		id = "Axe",
		name = "War Axe",
		price = 110,
		sell = 55,
		text = "Slow, heavy hits, wide reach.",
		clip = "AxeAttack",
		hits = {
			H(1.5, 8.5, 70, 0.62, 0.22, 0.34, 0.48, 0.35, 3.5, 0.20, "Flinch", 0.24, 0.09),
			H(1.5, 8.5, 70, 0.62, 0.22, 0.34, 0.48, 0.35, 3.5, 0.20, "Flinch", 0.24, 0.09),
			H(2.5, 9.0, 80, 0.90, 0.38, 0.52, nil, 0, 7.0, 0.30, "Stagger", 0.60, 0.13),
		},
		-- a double-bit head, so it reads the same whichever way the swing turns it
		grip = { 0, 0, 1.2 },
		parts = {
			P("Handle", "Cyl", { 3.60, 0.26, 0.26 }, { 0, 0, 0 }, Y90, { 112, 76, 46 }, "Wood"),
			P("WrapA", "Cyl", { 0.14, 0.31, 0.31 }, { 0, 0, 1.0 }, Y90, LEATHER, "Fabric"),
			P("WrapB", "Cyl", { 0.14, 0.31, 0.31 }, { 0, 0, 1.4 }, Y90, LEATHER, "Fabric"),
			P("ButtCap", "Cyl", { 0.16, 0.33, 0.33 }, { 0, 0, 1.82 }, Y90, DARK_STEEL, "Metal"),
			P("Socket", "Box", { 0.36, 0.36, 0.70 }, { 0, 0, -1.45 }, nil, DARK_STEEL, "Metal"),
			P("TopCap", "Ball", { 0.30, 0.30, 0.30 }, { 0, 0, -1.84 }, nil, DARK_STEEL, "Metal"),
			P("CheekR", "Box", { 0.70, 0.14, 0.55 }, { 0.50, 0, -1.45 }, nil, DARK_STEEL, "Metal"),
			P("CheekL", "Box", { 0.70, 0.14, 0.55 }, { -0.50, 0, -1.45 }, nil, DARK_STEEL, "Metal"),
			P("EdgeR", "Box", { 0.16, 0.12, 1.30 }, { 0.90, 0, -1.45 }, nil, STEEL, "Metal"),
			P("EdgeL", "Box", { 0.16, 0.12, 1.30 }, { -0.90, 0, -1.45 }, nil, STEEL, "Metal"),
			P("Band", "Box", { 0.40, 0.40, 0.12 }, { 0, 0, -1.02 }, nil, GOLD, "Metal"),
			P("RivetR", "Ball", { 0.12, 0.12, 0.12 }, { 0.45, 0.09, -1.45 }, nil, GOLD, "Metal"),
			P("RivetL", "Ball", { 0.12, 0.12, 0.12 }, { -0.45, 0.09, -1.45 }, nil, GOLD, "Metal"),
		},
		trailBase = { 0, 0, -0.9 },
		trailTip = { 0.95, 0, -1.6 },
	},
} :: { [string]: Weapon }

---------------------------------------------------------------------------- lookups

function Weapons.get(id: any): Weapon?
	if type(id) ~= "string" then
		return nil
	end
	return Weapons.LIST[id]
end

local function getOr(id: any): Weapon
	return Weapons.get(id) or Weapons.LIST[Weapons.DEFAULT]
end

-- The three-hit table of a weapon (the sword's for an unknown id).
function Weapons.hits(id: any): { any }
	return getOr(id).hits
end

function Weapons.clip(id: any, hit: number): string
	return getOr(id).clip .. hit
end

-- "AxeAttack2" -> "Axe", 2. Not an attack -> nil.
function Weapons.fromAction(action: any): (string?, number?)
	if type(action) ~= "string" then
		return nil, nil
	end
	local prefix, n = action:match("^(%a+)(%d)$")
	if not prefix then
		return nil, nil
	end
	local hit = tonumber(n) :: number
	if hit < 1 or hit > 3 then
		return nil, nil
	end
	for _, id in Weapons.ORDER do
		if Weapons.LIST[id].clip == prefix then
			return id, hit
		end
	end
	return nil, nil
end

-- Damage of hit `hit` with weapon `id`: round(10 x level multiplier x hit multiplier x gear bonus).
function Weapons.damage(id: any, hit: number, levelMultiplier: number, bonus: number?): number
	local h = Weapons.hits(id)[hit]
	local mult = if h then h.mult else 1
	return math.round(10 * levelMultiplier * mult * (bonus or 1))
end

---------------------------------------------------------------------------- the profile
-- A profile (Progression.newProfile) has `weapons` (a set) and `equipped`.

local function ensure(p: any)
	if type(p.weapons) ~= "table" then
		p.weapons = {}
	end
	p.weapons[Weapons.DEFAULT] = true
	if not (Weapons.get(p.equipped) and p.weapons[p.equipped]) then
		p.equipped = Weapons.DEFAULT
	end
end

function Weapons.owns(p: any, id: any): boolean
	ensure(p)
	return Weapons.get(id) ~= nil and p.weapons[id] == true
end

function Weapons.equipped(p: any): string
	ensure(p)
	return p.equipped
end

-- Owned weapon ids in shop order.
function Weapons.owned(p: any): { string }
	ensure(p)
	local out = {}
	for _, id in Weapons.ORDER do
		if p.weapons[id] then
			table.insert(out, id)
		end
	end
	return out
end

-- Buys one. Returns ok and, when not ok, why: "unknown", "owned" or "coins".
function Weapons.buy(p: any, id: any): (boolean, string?)
	ensure(p)
	local w = Weapons.get(id)
	if not w then
		return false, "unknown"
	end
	if p.weapons[w.id] then
		return false, "owned"
	end
	if p.coins < w.price then
		return false, "coins"
	end
	p.coins -= w.price
	p.weapons[w.id] = true
	return true, nil
end

-- Sells one back for its sell price. Returns ok and why: "unknown", "starter" or "none". Selling the
-- equipped weapon puts the sword back in hand.
function Weapons.sell(p: any, id: any): (boolean, string?)
	ensure(p)
	local w = Weapons.get(id)
	if not w then
		return false, "unknown"
	end
	if w.id == Weapons.DEFAULT then
		return false, "starter"
	end
	if not p.weapons[w.id] then
		return false, "none"
	end
	p.weapons[w.id] = nil
	p.coins += w.sell
	if p.equipped == w.id then
		p.equipped = Weapons.DEFAULT
	end
	return true, nil
end

-- Equips an owned weapon. Returns ok and why: "unknown" or "none".
function Weapons.equip(p: any, id: any): (boolean, string?)
	ensure(p)
	local w = Weapons.get(id)
	if not w then
		return false, "unknown"
	end
	if not p.weapons[w.id] then
		return false, "none"
	end
	p.equipped = w.id
	return true, nil
end

-- The owned weapon after the equipped one, wrapping round (the HUD button and T).
function Weapons.nextOwned(p: any): string
	local list = Weapons.owned(p)
	for i, id in list do
		if id == p.equipped then
			return list[i % #list + 1]
		end
	end
	return list[1]
end

-- "Sword,Dagger" for the OwnedWeapons attribute, and back.
function Weapons.encode(p: any): string
	return table.concat(Weapons.owned(p), ",")
end

function Weapons.decode(s: any): { [string]: boolean }
	local out = { [Weapons.DEFAULT] = true }
	if type(s) == "string" then
		for id in s:gmatch("[^,]+") do
			if Weapons.LIST[id] then
				out[id] = true
			end
		end
	end
	return out
end

return Weapons
