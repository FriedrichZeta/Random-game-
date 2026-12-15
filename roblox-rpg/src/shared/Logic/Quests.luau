--!strict
-- Quests from the townsfolk (docs/superpowers/specs/2026-12-15-rpg-world-and-content.md, "Quests").
-- Pure: the server calls it with a player's profile. Each quest is "beat N of one kind of enemy", given and
-- handed in at one townsperson. A profile keeps { [questId] = { state = "active" | "done", count } }.
local Quests = {}

export type Reward = { coins: number, exp: number, potions: number? }
export type Quest = {
	id: string,
	giver: string, -- a TownLayout NPC id
	title: string,
	kind: string, -- an EnemyAi kind
	goal: number,
	text: string, -- what the giver says when offering it
	done: string, -- what the giver says when you hand it in
	reward: Reward,
	after: string?, -- a quest that has to be done first
}

Quests.LIST = {
	{
		id = "YardDrill",
		giver = "Bram",
		title = "Yard Drill",
		kind = "Grunt",
		goal = 5,
		text = "Before you head anywhere rough, prove yourself in the Training Yard. Beat 5 bandit Grunts.",
		done = "Not bad at all. Drinks are on the house, and here's something for the road.",
		reward = { coins = 30, exp = 40 },
	},
	{
		id = "ClearRoad",
		giver = "Hale",
		title = "Clear the Road",
		kind = "Bandit",
		goal = 6,
		text = "Bandits have taken the Thornwood road, past the yard's north gate. Beat 6 of them.",
		done = "The road's safer for it. Good work, soldier.",
		reward = { coins = 70, exp = 90 },
	},
	{
		id = "Hunters",
		giver = "Mira",
		title = "Hunters in the Trees",
		kind = "Hunter",
		goal = 4,
		text = "Hunters in the Thornwood shoot at my carts. Stop 4 of them and I'll pay you in potions.",
		done = "My carts can roll again! Take these, and some coin.",
		reward = { coins = 50, exp = 70, potions = 2 },
	},
	{
		id = "Brutes",
		giver = "Hale",
		title = "Brute Force",
		kind = "Brute",
		goal = 3,
		text = "The bandits have Brutes now: big, slow, and they hit like a falling tree. Take down 3.",
		done = "Three Brutes! You're the talk of the barracks.",
		reward = { coins = 120, exp = 160 },
		after = "ClearRoad",
	},
	{
		id = "Forge",
		giver = "Garrick",
		title = "Iron from the Ridge",
		kind = "Brute",
		goal = 2,
		text = "Those Brutes wear good iron. Beat 2 of them and I'll have scrap enough for my next blade.",
		done = "Fine iron, this. Here's your share.",
		reward = { coins = 90, exp = 80 },
		after = "ClearRoad",
	},
	{
		id = "Warden",
		giver = "Oswin",
		title = "The Warden of Thornwatch",
		kind = "Warden",
		goal = 1,
		text = "Something leads the bandits from the ruins of Thornwatch at the end of the road. Defeat the Warden.",
		done = "The Warden has fallen? Emberford owes you more than coin can pay.",
		reward = { coins = 300, exp = 320, potions = 3 },
		after = "Brutes",
	},
} :: { Quest }

local BY_ID: { [string]: Quest } = {}
for _, q in Quests.LIST do
	BY_ID[q.id] = q
end

function Quests.get(id: any): Quest?
	return if type(id) == "string" then BY_ID[id] else nil
end

local function book(p: any): { [string]: any }
	if type(p.quests) ~= "table" then
		p.quests = {}
	end
	return p.quests
end

-- "locked" (an earlier quest isn't done), "available", "active", "ready" (the goal is met) or "done".
function Quests.status(p: any, id: string): string
	local q = BY_ID[id]
	local e = book(p)[id]
	if e and e.state == "done" then
		return "done"
	elseif e and e.state == "active" then
		return if e.count >= q.goal then "ready" else "active"
	end
	if q.after and Quests.status(p, q.after) ~= "done" then
		return "locked"
	end
	return "available"
end

-- The quest a townsperson has for you right now, and its status: one ready to hand in first, then one on
-- offer, then one in progress. Nil when they have nothing.
function Quests.forGiver(p: any, giver: string): (Quest?, string?)
	local best, bestStatus, rank = nil, nil, 0
	local RANK = { ready = 3, available = 2, active = 1 }
	for _, q in Quests.LIST do
		if q.giver == giver then
			local st = Quests.status(p, q.id)
			local r = RANK[st] or 0
			if r > rank then
				best, bestStatus, rank = q, st, r
			end
		end
	end
	return best, bestStatus
end

-- The mark over a townsperson's head: "!" (a quest on offer), "?" (one to hand in) or nil.
function Quests.marker(p: any, giver: string): string?
	local _, st = Quests.forGiver(p, giver)
	return if st == "ready" then "?" elseif st == "available" then "!" else nil
end

-- Takes a quest. Returns ok and why: "unknown", "locked", "taken".
function Quests.accept(p: any, id: any): (boolean, string?)
	local q = Quests.get(id)
	if not q then
		return false, "unknown"
	end
	local st = Quests.status(p, q.id)
	if st == "locked" then
		return false, "locked"
	elseif st ~= "available" then
		return false, "taken"
	end
	book(p)[q.id] = { state = "active", count = 0 }
	return true, nil
end

-- A kill of `kind`: every active quest for that kind counts it, up to its goal. Returns the quests that moved.
function Quests.onKill(p: any, kind: string): { Quest }
	local moved = {}
	for id, e in book(p) do
		local q = BY_ID[id]
		if q and e.state == "active" and q.kind == kind and e.count < q.goal then
			e.count += 1
			table.insert(moved, q)
		end
	end
	return moved
end

-- Hands a quest in: pays its reward into the profile (potions up to `maxPotions`). Returns ok, why
-- ("unknown", "notReady") and the reward.
function Quests.turnIn(p: any, id: any, maxPotions: number): (boolean, string?, Reward?)
	local q = Quests.get(id)
	if not q then
		return false, "unknown", nil
	end
	if Quests.status(p, q.id) ~= "ready" then
		return false, "notReady", nil
	end
	book(p)[q.id] = { state = "done", count = q.goal }
	p.coins = (p.coins or 0) + q.reward.coins
	p.exp = (p.exp or 0) + q.reward.exp
	if q.reward.potions then
		p.potions = math.min(maxPotions, (p.potions or 0) + q.reward.potions)
	end
	return true, nil, q.reward
end

-- The quest log as a short string for a player attribute: "id:state:count" joined by commas.
function Quests.encode(p: any): string
	local out = {}
	for _, q in Quests.LIST do
		local e = book(p)[q.id]
		if e then
			table.insert(out, string.format("%s:%s:%d", q.id, if e.state == "done" then "d" else "a", e.count))
		end
	end
	return table.concat(out, ",")
end

-- The other way: a profile-shaped table { quests = ... } from Quests.encode's string, ignoring junk.
function Quests.decode(s: any): any
	local quests = {}
	if type(s) == "string" then
		for id, st, n in string.gmatch(s, "(%w+):([ad]):(%d+)") do
			local q = BY_ID[id]
			if q then
				quests[id] = { state = if st == "d" then "done" else "active", count = math.clamp(tonumber(n) or 0, 0, q.goal) }
			end
		end
	end
	return { quests = quests }
end

-- Saved quest data, checked: known ids only, counts within the goal. (SaveData calls this through its rules.)
function Quests.sanitize(raw: any): { [string]: { state: string, count: number } }
	local out = {}
	if type(raw) ~= "table" then
		return out
	end
	for id, e in raw do
		local q = Quests.get(id)
		if q and type(e) == "table" and (e.state == "active" or e.state == "done") then
			local n = if type(e.count) == "number" and e.count == e.count then math.clamp(math.floor(e.count), 0, q.goal) else 0
			out[q.id] = { state = e.state, count = if e.state == "done" then q.goal else n }
		end
	end
	return out
end

return Quests
