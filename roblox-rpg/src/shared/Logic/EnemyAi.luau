--!strict
-- Enemy decisions (look notes 4.3). Pure: the server feeds positions in, applies the command out.
-- Positions are flat {x, z}; the server keeps y.

local EnemyAi = {}

EnemyAi.KINDS = {
	Grunt = {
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
}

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
}

function EnemyAi.new(kind: string): State
	return { kind = kind, mode = "idle", target = nil, actionStart = -math.huge, nextAttack = 0, reactUntil = -math.huge }
end

export type Target = { id: any, x: number, z: number, alive: boolean }

-- One decision. ctx: { x, z (enemy), px, pz (its pit), targets: {Target}, clearShot: ((Target) -> boolean)? }
-- Returns a command: { goal = {x, z}?, speed, face = {x, z}?, start = "Windup" | "Draw" | nil, heal = boolean }
function EnemyAi.step(s: State, now: number, ctx: any): any
	local k = EnemyAi.KINDS[s.kind]
	local cmd: any = { speed = k.speed, heal = false }

	if s.mode == "react" then
		if now < s.reactUntil then
			return cmd
		end
		s.mode = if s.target then "chase" else "idle"
	end

	if s.mode == "attack" then
		local e = now - s.actionStart
		if e < k.clip then
			local t = s.target
			if t and e < k.trackUntil then
				cmd.face = { t.x, t.z }
			end
			return cmd
		end
		s.mode = if s.target then "chase" else "idle"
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

	if s.kind == "Grunt" then
		if d <= k.startRange and now >= s.nextAttack then
			s.mode = "attack"
			s.actionStart = now
			s.nextAttack = now + k.cooldown
			cmd.start = "Windup"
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
		s.nextAttack = now + k.cooldown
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
-- Grunt: hits 1 and 2 only flinch (the wind-up goes on); a finisher staggers and cancels it.
-- Archer: any hit staggers and cancels the draw.
function EnemyAi.onHit(s: State, now: number, finisher: boolean): (string, number)
	local k = EnemyAi.KINDS[s.kind]
	if s.kind == "Grunt" and not finisher then
		return "Hit", k.flinch
	end
	s.mode = "react"
	s.reactUntil = now + k.stagger
	-- a cancelled attack may start again right after the stagger
	s.nextAttack = math.max(s.nextAttack - k.cooldown, now + k.stagger)
	return "Stagger", k.stagger
end

-- Whether an attack started at actionStart is still live (not cancelled) and has reached its resolve point.
function EnemyAi.resolves(s: State, now: number): boolean
	local k = EnemyAi.KINDS[s.kind]
	return s.mode == "attack" and now - s.actionStart >= k.resolve - 1e-9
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
