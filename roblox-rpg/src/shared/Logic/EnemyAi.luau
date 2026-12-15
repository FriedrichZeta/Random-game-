--!strict
-- Enemy decisions (look notes 4.3; Thornwood's kinds in the world-and-content note). Pure: the server feeds
-- positions in, applies the command out. Positions are flat {x, z}; the server keeps y.
-- `brain` picks the behaviour: "melee" (close in and swing, like the Grunt) or "ranged" (keep away and shoot,
-- like the Archer). `rig` is the body it wears (RigData), and the boss adds a ground slam.

local EnemyAi = {}

EnemyAi.KINDS = {
	Grunt = {
		brain = "melee",
		rig = "Grunt",
		name = "Bandit Grunt",
		health = 45,
		damage = 18,
		speed = 11,
		aggro = 28,
		leash = 55,
		windup = 0.60,
		resolve = 0.65,
		clip = 1.20,
		cooldown = 1.8,
		reach = 5.5,
		halfAngle = 55,
		startRange = 5.0,
		stopRange = 3.5,
		knockback = 3.0,
		knockTime = 0.15,
		flinch = 0.18,
		stagger = 0.50,
		trackUntil = 0.50,
		hipHeight = 2.35,
	},
	Archer = {
		brain = "ranged",
		rig = "Archer",
		name = "Bandit Archer",
		health = 30,
		damage = 12,
		speed = 9,
		backSpeed = 12,
		aggro = 45,
		leash = 70,
		windup = 1.00,
		resolve = 1.00,
		clip = 1.30,
		cooldown = 2.6,
		keepMin = 20,
		keepMax = 32,
		backAway = 12,
		arrowSpeed = 60,
		arrowRange = 70,
		knockback = 1.0,
		knockTime = 0.10,
		flinch = 0.35,
		stagger = 0.35,
		trackUntil = 0.75,
		hipHeight = 2.3,
	},
	-- Thornwood: quicker cutthroats
	Bandit = {
		brain = "melee",
		rig = "Grunt",
		name = "Thornwood Bandit",
		health = 75,
		damage = 20,
		speed = 14,
		aggro = 34,
		leash = 62,
		windup = 0.60,
		resolve = 0.65,
		clip = 1.20,
		cooldown = 1.4,
		reach = 5.5,
		halfAngle = 55,
		startRange = 5.0,
		stopRange = 3.5,
		knockback = 3.0,
		knockTime = 0.15,
		flinch = 0.18,
		stagger = 0.45,
		trackUntil = 0.50,
		hipHeight = 2.35,
	},
	-- Thornwood: big, slow and hard to stop; only a finisher staggers it
	Brute = {
		brain = "melee",
		rig = "Grunt",
		scale = 1.35,
		name = "Thornwood Brute",
		health = 190,
		damage = 32,
		speed = 9,
		aggro = 30,
		leash = 58,
		windup = 0.60,
		resolve = 0.65,
		clip = 1.40,
		cooldown = 2.4,
		reach = 7.5,
		halfAngle = 70,
		startRange = 6.5,
		stopRange = 4.6,
		knockback = 7.0,
		knockTime = 0.25,
		flinch = 0.10,
		stagger = 0.40,
		trackUntil = 0.50,
		hipHeight = 2.35 * 1.35,
	},
	-- Thornwood: archers who hit harder and keep further off
	Hunter = {
		brain = "ranged",
		rig = "Archer",
		name = "Thornwood Hunter",
		health = 55,
		damage = 17,
		speed = 10,
		backSpeed = 13,
		aggro = 52,
		leash = 78,
		windup = 1.00,
		resolve = 1.00,
		clip = 1.30,
		cooldown = 2.2,
		keepMin = 22,
		keepMax = 34,
		backAway = 12,
		arrowSpeed = 60,
		arrowRange = 70,
		knockback = 1.5,
		knockTime = 0.10,
		flinch = 0.35,
		stagger = 0.35,
		trackUntil = 0.75,
		hipHeight = 2.3,
	},
	-- The boss at Thornwatch Ruins. Never staggers; every third attack is a ground slam with a 1.45 s warning
	-- ring; below half health it gets faster.
	Warden = {
		brain = "melee",
		rig = "Grunt",
		scale = 1.9,
		boss = true,
		name = "The Warden",
		health = 900,
		damage = 36,
		speed = 11,
		aggro = 42,
		leash = 52,
		windup = 0.60,
		resolve = 0.65,
		clip = 1.40,
		cooldown = 2.0,
		reach = 10,
		halfAngle = 75,
		startRange = 8.5,
		stopRange = 6.5,
		knockback = 8.0,
		knockTime = 0.25,
		flinch = 0.08,
		stagger = 0,
		poise = true,
		trackUntil = 0.50,
		hipHeight = 2.35 * 1.9,
		slamEvery = 3,
		slamRadius = 15,
		slamDamage = 30,
		slamResolve = 1.45,
		slamClip = 2.2,
		slamKnock = 10,
		enrageAt = 0.5,
		enrageSpeed = 1.3,
		enrageCooldown = 0.65,
		respawn = 90,
	},
}

-- Seconds before a dead enemy of `kind` comes back.
function EnemyAi.respawn(kind: string): number
	return EnemyAi.KINDS[kind].respawn or EnemyAi.RESPAWN
end

EnemyAi.HEAL_TIME = 3
EnemyAi.HOME_RADIUS = 2
EnemyAi.RESPAWN = 10
EnemyAi.TICK = 0.1

-- SafeZone rectangle (ArenaLayout), grown by 2 for targets and by 6 for move goals.
EnemyAi.SAFE = { x1 = -20, x2 = 20, z1 = 52, z2 = 76 }

-- The town (TownLayout.RECT): no combat there either, so enemies treat it like the SafeZone.
EnemyAi.TOWN = { x1 = -48, x2 = 48, z1 = 80, z2 = 176 }

local function within(r, x: number, z: number, grow: number): boolean
	return x >= r.x1 - grow and x <= r.x2 + grow and z >= r.z1 - grow and z <= r.z2 + grow
end

-- True inside the SafeZone or the town, grown by `grow`.
function EnemyAi.inRect(x: number, z: number, grow: number): boolean
	return within(EnemyAi.SAFE, x, z, grow) or within(EnemyAi.TOWN, x, z, grow)
end

-- Pushes a move goal out to at least 6 studs outside the SafeZone (the town is behind the yard's wall).
function EnemyAi.clampGoal(x: number, z: number): (number, number)
	local g = 6
	if not within(EnemyAi.SAFE, x, z, g) then
		return x, z
	end
	local r = EnemyAi.SAFE
	local dl, dr = x - (r.x1 - g), (r.x2 + g) - x
	local dn, ds = z - (r.z1 - g), (r.z2 + g) - z
	local m = math.min(dl, dr, dn, ds)
	if m == dl then
		return r.x1 - g, z
	elseif m == dr then
		return r.x2 + g, z
	elseif m == dn then
		return x, r.z1 - g
	end
	return x, r.z2 + g
end

local function dist(ax: number, az: number, bx: number, bz: number): number
	local dx, dz = bx - ax, bz - az
	return math.sqrt(dx * dx + dz * dz)
end

export type State = {
	kind: string,
	mode: string, -- "idle", "chase", "attack", "return", "react"
	target: any?,
	actionStart: number,
	nextAttack: number,
	reactUntil: number,
	special: string?, -- "slam" while the boss's slam is the attack in progress
	swings: number,
	enraged: boolean,
}

function EnemyAi.new(kind: string): State
	return {
		kind = kind,
		mode = "idle",
		target = nil,
		actionStart = -math.huge,
		nextAttack = 0,
		reactUntil = -math.huge,
		special = nil,
		swings = 0,
		enraged = false,
	}
end

-- How long the attack in progress lasts, and when it lands.
local function clipOf(s: State, k: any): number
	return if s.special == "slam" then k.slamClip else k.clip
end
local function resolveOf(s: State, k: any): number
	return if s.special == "slam" then k.slamResolve else k.resolve
end

export type Target = { id: any, x: number, z: number, alive: boolean }

-- One decision. ctx: { x, z (enemy), px, pz (its home), targets: {Target}, clearShot: ((Target) -> boolean)?,
-- health: fraction left (for the boss's rage) }
-- Returns a command: { goal = {x, z}?, speed, face = {x, z}?, start = "Windup" | "Draw" | "Slam" | nil, heal = boolean }
function EnemyAi.step(s: State, now: number, ctx: any): any
	local k = EnemyAi.KINDS[s.kind]
	if k.enrageAt and not s.enraged and (ctx.health or 1) <= k.enrageAt then
		s.enraged = true
	end
	local cmd: any = { speed = if s.enraged then k.speed * k.enrageSpeed else k.speed, heal = false }
	local cooldown = if s.enraged then k.cooldown * k.enrageCooldown else k.cooldown

	if s.mode == "react" then
		if now < s.reactUntil then
			return cmd
		end
		s.mode = if s.target then "chase" else "idle"
	end

	if s.mode == "attack" then
		local e = now - s.actionStart
		if e < clipOf(s, k) then
			local t = s.target
			if t and e < k.trackUntil then
				cmd.face = { t.x, t.z }
			end
			return cmd
		end
		s.mode = if s.target then "chase" else "idle"
		s.special = nil
	end

	if s.mode == "return" then
		if dist(ctx.x, ctx.z, ctx.px, ctx.pz) <= EnemyAi.HOME_RADIUS then
			s.mode = "idle"
		else
			cmd.goal = { EnemyAi.clampGoal(ctx.px, ctx.pz) }
			cmd.heal = true
			return cmd
		end
	end

	-- drop a target that died, left, went into the safe zone or wandered past the leash
	local t = s.target
	if t then
		local stillThere = false
		for _, c in ctx.targets do
			if c.id == t.id then
				t = c
				stillThere = true
				break
			end
		end
		if
			not stillThere
			or not t.alive
			or EnemyAi.inRect(t.x, t.z, 2)
			or dist(ctx.px, ctx.pz, t.x, t.z) > k.leash
		then
			t = nil
		end
		s.target = t
	end
	if dist(ctx.x, ctx.z, ctx.px, ctx.pz) > k.leash then
		s.target = nil
		s.mode = "return"
		cmd.goal = { EnemyAi.clampGoal(ctx.px, ctx.pz) }
		cmd.heal = true
		return cmd
	end

	-- acquire: the nearest live target within aggro range of the pit, outside the safe zone
	if s.target == nil then
		local best, bestD = nil, math.huge
		for _, c in ctx.targets do
			if c.alive and not EnemyAi.inRect(c.x, c.z, 2) then
				local dp = dist(ctx.px, ctx.pz, c.x, c.z)
				local de = dist(ctx.x, ctx.z, c.x, c.z)
				if dp <= k.aggro and de < bestD then
					best, bestD = c, de
				end
			end
		end
		s.target = best
	end

	t = s.target
	if t == nil then
		if s.mode ~= "idle" then
			s.mode = "return"
			cmd.goal = { EnemyAi.clampGoal(ctx.px, ctx.pz) }
			cmd.heal = true
		end
		return cmd
	end

	s.mode = "chase"
	local d = dist(ctx.x, ctx.z, t.x, t.z)
	cmd.face = { t.x, t.z }

	if k.brain == "melee" then
		if d <= k.startRange and now >= s.nextAttack then
			s.mode = "attack"
			s.actionStart = now
			s.nextAttack = now + cooldown
			s.swings += 1
			if k.slamEvery and s.swings % k.slamEvery == 0 then
				s.special = "slam"
				s.nextAttack = now + k.slamClip + cooldown * 0.5
				cmd.start = "Slam"
			else
				s.special = nil
				cmd.start = "Windup"
			end
			return cmd
		end
		if d > k.stopRange then
			local ux, uz = (ctx.x - t.x) / d, (ctx.z - t.z) / d
			cmd.goal = { EnemyAi.clampGoal(t.x + ux * k.stopRange, t.z + uz * k.stopRange) }
		end
		return cmd
	end

	-- Archer
	local ux, uz = if d > 1e-6 then (ctx.x - t.x) / d else 1, if d > 1e-6 then (ctx.z - t.z) / d else 0
	if d < k.backAway then
		cmd.goal = { EnemyAi.clampGoal(ctx.x + ux * 6, ctx.z + uz * 6) }
		cmd.speed = k.backSpeed
		return cmd
	end
	local clear = ctx.clearShot == nil or ctx.clearShot(t)
	if d <= k.keepMax and d <= k.arrowRange and clear and now >= s.nextAttack then
		s.mode = "attack"
		s.actionStart = now
		s.nextAttack = now + cooldown
		cmd.start = "Draw"
		return cmd
	end
	if d > k.keepMax or not clear then
		local want = (k.keepMin + k.keepMax) / 2
		cmd.goal = { EnemyAi.clampGoal(t.x + ux * want, t.z + uz * want) }
	elseif d < k.keepMin then
		cmd.goal = { EnemyAi.clampGoal(ctx.x + ux * 4, ctx.z + uz * 4) }
	end
	return cmd
end

-- A hit on the enemy. finisher: the player's hit 3. Returns the reaction ("Hit" or "Stagger") and its length.
-- Melee: hits 1 and 2 only flinch (the wind-up goes on); a finisher staggers and cancels it. The boss (poise)
-- only ever flinches. Ranged: any hit staggers and cancels the draw.
function EnemyAi.onHit(s: State, now: number, finisher: boolean): (string, number)
	local k = EnemyAi.KINDS[s.kind]
	if k.brain == "melee" and (not finisher or k.poise) then
		return "Hit", k.flinch
	end
	s.mode = "react"
	s.reactUntil = now + k.stagger
	-- a cancelled attack may start again right after the stagger
	s.nextAttack = math.max(s.nextAttack - k.cooldown, now + k.stagger)
	s.special = nil
	return "Stagger", k.stagger
end

-- Whether an attack started at actionStart is still live (not cancelled) and has reached its resolve point.
function EnemyAi.resolves(s: State, now: number): boolean
	local k = EnemyAi.KINDS[s.kind]
	return s.mode == "attack" and now - s.actionStart >= resolveOf(s, k) - 1e-9
end

-- Stuck check: an enemy that is trying to walk but has not moved 1 stud for 1.5 s jumps;
-- after 4 s it gives up (chase -> return home, and the server snaps a stuck return home).
EnemyAi.STUCK = { minMove = 1.0, jumpAfter = 1.5, giveUpAfter = 4.0 }

function EnemyAi.stuck(s: any, now: number, x: number, z: number, moving: boolean): string?
	local k = EnemyAi.STUCK
	if not moving or s.anchorAt == nil or dist(x, z, s.anchorX, s.anchorZ) >= k.minMove then
		s.anchorX, s.anchorZ, s.anchorAt = x, z, now
		return nil
	end
	local e = now - s.anchorAt
	if e >= k.giveUpAfter then
		s.anchorX, s.anchorZ, s.anchorAt = x, z, now
		return "giveUp"
	elseif e >= k.jumpAfter then
		return "jump"
	end
	return nil
end

function EnemyAi.giveUp(s: any)
	s.target = nil
	s.mode = "return"
end

return EnemyAi
