--!strict
-- The saved record and its rules (docs/superpowers/specs/2026-12-15-rpg-save-system.md). Pure: no Roblox APIs.
-- SaveService does the DataStore calls; everything it decides goes through here so the specs can check it.
-- Modules here don't require each other, so the shop, weapon and class ids come in through `rules`
-- (SaveData.rules(Shop, Weapons, Skills, Quests)). The quest log is an optional field added without a version
-- bump: an older server drops it on load, and a save without it starts with no quests.

local SaveData = {}

SaveData.VERSION = 1
SaveData.STORE = "PlayerSave"
SaveData.STUDIO_STORE = "PlayerSave_Studio" -- Studio tests never touch live saves
SaveData.AUTOSAVE = 120 -- seconds between autosaves (they also refresh the lock)
SaveData.LOCK_STALE = 330 -- a lock older than this (more than two autosaves) is from a dead server
SaveData.ATTEMPTS = 5
SaveData.MAX_COINS = 1e9
SaveData.MAX_EXP = 1e8
SaveData.STUDIO_PREFIX = "studio-"

-- The DataStore key of a player.
function SaveData.key(userId: number): string
	return "player_" .. tostring(userId)
end

export type Rules = {
	maxPotions: number,
	gear: { [string]: { [string]: boolean } }, -- slot -> ids that may sit in it
	weapons: { [string]: boolean },
	weaponOrder: { string },
	defaultWeapon: string,
	classes: { [string]: boolean },
	defaultClass: string,
	quests: ((any) -> any)?, -- Quests.sanitize
}

export type Data = {
	exp: number,
	coins: number,
	potions: number,
	gear: { weapon: string?, armour: string? },
	weapons: { string },
	equipped: string,
	class: string,
	quests: { [string]: any },
}

export type Lock = { job: string, time: number }
export type Record = { version: number, savedAt: number, lock: Lock?, data: Data }

-- The ids the shops and skills know, from the modules themselves.
function SaveData.rules(Shop: any, Weapons: any, Skills: any, Quests: any?): Rules
	local gear = {}
	for id, item in Shop.ITEMS do
		if item.slot ~= "potions" then
			gear[item.slot] = gear[item.slot] or {}
			gear[item.slot][id] = true
		end
	end
	local weapons = {}
	for id in Weapons.LIST do
		weapons[id] = true
	end
	local classes = {}
	for id in Skills.LOADOUTS do
		classes[id] = true
	end
	return {
		maxPotions = Shop.MAX_POTIONS,
		gear = gear,
		weapons = weapons,
		weaponOrder = table.clone(Weapons.ORDER),
		defaultWeapon = Weapons.DEFAULT,
		classes = classes,
		defaultClass = Skills.DEFAULT_CLASS,
		quests = if Quests then Quests.sanitize else nil,
	}
end

function SaveData.defaults(rules: Rules): Data
	return {
		exp = 0,
		coins = 0,
		potions = 0,
		gear = {},
		weapons = { rules.defaultWeapon },
		equipped = rules.defaultWeapon,
		class = rules.defaultClass,
		quests = {},
	}
end

---------------------------------------------------------------------------- validation

-- A whole number in [lo, hi]; anything else (wrong type, NaN, infinity) becomes `default`.
local function whole(v: any, lo: number, hi: number, default: number): number
	if type(v) ~= "number" or v ~= v or v == math.huge or v == -math.huge then
		return default
	end
	return math.clamp(math.floor(v), lo, hi)
end

local function known(v: any, set: { [string]: boolean }?): string?
	if type(v) == "string" and set and set[v] then
		return v
	end
	return nil
end

-- Every value checked and clamped; the sword is always owned and the equipped weapon is an owned one.
function SaveData.sanitize(raw: any, rules: Rules): Data
	local d = if type(raw) == "table" then raw else {}
	local out = SaveData.defaults(rules)
	out.exp = whole(d.exp, 0, SaveData.MAX_EXP, 0)
	out.coins = whole(d.coins, 0, SaveData.MAX_COINS, 0)
	out.potions = whole(d.potions, 0, rules.maxPotions, 0)
	if type(d.gear) == "table" then
		out.gear = {
			weapon = known(d.gear.weapon, rules.gear.weapon),
			armour = known(d.gear.armour, rules.gear.armour),
		}
	end
	local owned = { [rules.defaultWeapon] = true }
	if type(d.weapons) == "table" then
		for _, id in d.weapons do
			if known(id, rules.weapons) then
				owned[id] = true
			end
		end
	end
	out.weapons = {}
	for _, id in rules.weaponOrder do
		if owned[id] then
			table.insert(out.weapons, id)
		end
	end
	out.equipped = if type(d.equipped) == "string" and owned[d.equipped] then d.equipped else rules.defaultWeapon
	out.class = known(d.class, rules.classes) or rules.defaultClass
	out.quests = if rules.quests then rules.quests(d.quests) else {}
	return out
end

---------------------------------------------------------------------------- versions

-- MIGRATIONS[n] turns a version-n record into version n + 1. Add one with every change to the shape.
SaveData.MIGRATIONS = {
	-- 0: the unversioned flat profile from before weapons ({ exp, coins, potions, gear }).
	[0] = function(old: any): any
		return {
			version = 1,
			savedAt = if type(old.savedAt) == "number" then old.savedAt else 0,
			lock = old.lock,
			data = {
				exp = old.exp,
				coins = old.coins,
				potions = old.potions,
				gear = old.gear,
				weapons = { "Sword" },
				equipped = "Sword",
				class = "Sword",
			},
		}
	end,
} :: { [number]: (any) -> any }

local function versionOf(raw: any): number
	if type(raw) ~= "table" then
		return SaveData.VERSION
	end
	if raw.version == nil then
		return 0
	end
	return whole(raw.version, 0, 1e6, 0)
end

-- Brings a stored value up to VERSION. Returns the record (nil for no save yet) and a status:
-- "new" (nothing stored), "ok", or "newer" (written by a newer server: read it, never write it).
function SaveData.migrate(raw: any): (any?, string)
	if type(raw) ~= "table" then
		return nil, "new"
	end
	local v = versionOf(raw)
	if v > SaveData.VERSION then
		return raw, "newer"
	end
	local rec = raw
	while v < SaveData.VERSION do
		local step = SaveData.MIGRATIONS[v]
		if not step then
			return nil, "new" -- no route from this version: treat as no save rather than guess
		end
		rec = step(rec)
		v = versionOf(rec)
	end
	return rec, "ok"
end

-- The player's data from a stored value: migrated and sanitized. Status as SaveData.migrate.
function SaveData.load(raw: any, rules: Rules): (Data, string)
	local rec, status = SaveData.migrate(raw)
	if not rec then
		return SaveData.defaults(rules), status
	end
	return SaveData.sanitize(rec.data, rules), status
end

---------------------------------------------------------------------------- the profile

-- The profile (Progression.newProfile) as saved data.
function SaveData.fromProfile(p: any, rules: Rules): Data
	local owned = {}
	if type(p.weapons) == "table" then
		for id, has in p.weapons do
			if has then
				table.insert(owned, id)
			end
		end
	end
	return SaveData.sanitize({
		exp = p.exp,
		coins = p.coins,
		potions = p.potions,
		gear = p.gear,
		weapons = owned,
		equipped = p.equipped,
		class = p.class,
		quests = p.quests,
	}, rules)
end

-- Writes saved data into a fresh profile.
function SaveData.toProfile(d: Data, p: any)
	p.exp = d.exp
	p.coins = d.coins
	p.potions = d.potions
	p.gear = { weapon = d.gear.weapon, armour = d.gear.armour }
	p.weapons = {}
	for _, id in d.weapons do
		p.weapons[id] = true
	end
	p.equipped = d.equipped
	p.class = d.class
	p.quests = {}
	for id, e in d.quests or {} do
		p.quests[id] = { state = e.state, count = e.count }
	end
end

---------------------------------------------------------------------------- the session lock
-- Both run inside UpdateAsync: returning nil leaves the stored value as it is.

local function isStudio(job: string): boolean
	return job:sub(1, #SaveData.STUDIO_PREFIX) == SaveData.STUDIO_PREFIX
end

local function lockFree(lock: any, job: string, now: number): boolean
	if type(lock) ~= "table" or type(lock.job) ~= "string" or type(lock.time) ~= "number" then
		return true
	end
	if lock.job == job then
		return true
	end
	if isStudio(job) and isStudio(lock.job) then
		return true -- a lock left by an earlier Studio test
	end
	return now - lock.time >= SaveData.LOCK_STALE or lock.time > now + SaveData.LOCK_STALE
end

-- Claims the save for server `job` on join. Returns the value to write (nil: write nothing) and a status:
-- "new", "ok" (claimed), "locked" (another live server holds it) or "newer" (left as it is, read-only).
function SaveData.claim(raw: any, job: string, now: number, rules: Rules): (Record?, string)
	local rec, status = SaveData.migrate(raw)
	if status == "newer" then
		return nil, "newer"
	end
	if rec and not lockFree(rec.lock, job, now) then
		return nil, "locked"
	end
	local data = if rec then SaveData.sanitize(rec.data, rules) else SaveData.defaults(rules)
	return { version = SaveData.VERSION, savedAt = if rec then rec.savedAt else now, lock = { job = job, time = now }, data = data }, status
end

-- A save by server `job`. Returns the value to write (nil: write nothing) and a status: "ok", "lost" (another
-- server holds the lock now) or "newer". `release` clears the lock (leaving or shutting down).
function SaveData.commit(raw: any, job: string, now: number, data: Data, release: boolean): (Record?, string)
	local rec, status = SaveData.migrate(raw)
	if status == "newer" then
		return nil, "newer"
	end
	if rec and type(rec.lock) == "table" and rec.lock.job ~= job then
		return nil, "lost"
	end
	return {
		version = SaveData.VERSION,
		savedAt = now,
		lock = if release then nil else { job = job, time = now },
		data = data,
	}, "ok"
end

---------------------------------------------------------------------------- retries

-- Seconds to wait before retry number `attempt` (1, 2, 4, 8, 8 ...).
function SaveData.backoff(attempt: number): number
	return math.min(2 ^ (math.max(1, attempt) - 1), 8)
end

-- Errors that retrying won't fix: no API access in Studio, an unpublished place, no permission.
function SaveData.fatal(err: any): boolean
	local s = string.lower(tostring(err))
	return s:find("403", 1, true) ~= nil
		or s:find("studioaccesstoapiservices", 1, true) ~= nil
		or s:find("studio access", 1, true) ~= nil
		or s:find("must publish", 1, true) ~= nil
		or s:find("not allowed", 1, true) ~= nil
end

return SaveData
